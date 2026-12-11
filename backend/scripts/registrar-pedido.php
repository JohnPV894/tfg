<?php

if (PHP_SAPI !== 'cli') {
	http_response_code(404);
	exit(1);
}

$raiz = getenv('DOLIBARR_ROOT');
$cuenta = getenv('DOLIBARR_ORDER_USER');
if (!$raiz || !is_file($raiz.'/master.inc.php') || !$cuenta) {
	fwrite(STDERR, "Configura DOLIBARR_ROOT y DOLIBARR_ORDER_USER.\n");
	exit(1);
}

require $raiz.'/master.inc.php';
require_once DOL_DOCUMENT_ROOT.'/commande/class/commande.class.php';
require_once DOL_DOCUMENT_ROOT.'/product/class/product.class.php';
require_once DOL_DOCUMENT_ROOT.'/societe/class/societe.class.php';

function guardarPedidoCoreByte($db, $user, array $datos)
{
	$usuarioId = (int) $datos['usuarioId'];
	$clave = $db->escape($datos['clave']);
	$citar = static function ($valor) use ($db) {
		return "'".$db->escape($valor)."'";
	};
	$codificar = static function ($valor) {
		return json_encode($valor, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
	};

	// La cuenta serializa las confirmaciones y la creación del tercero asociado.
	$clienteActivo = $db->query('SELECT id FROM users WHERE id = '.$usuarioId.' AND is_active = 1 FOR UPDATE');
	if (!$clienteActivo || !$db->fetch_object($clienteActivo)) {
		throw new RuntimeException('La cuenta de la tienda no está activa.');
	}
	$existente = $db->query("SELECT id FROM corebyte_pedidos WHERE usuario_id = ".$usuarioId." AND clave_confirmacion = '".$clave."'");
	if (!$existente) {
		throw new RuntimeException('No se pudo verificar la confirmación.');
	}
	if ($db->fetch_object($existente)) {
		return;
	}

	$envio = $datos['direccionEnvio'];
	$facturacion = $datos['direccionFacturacion'];
	$lineas = $datos['lineas'];
	$campos = array($usuarioId, $citar($datos['clave']), $citar($datos['correo']), $citar($codificar($envio)),
		$citar($codificar($facturacion)), $citar($codificar($lineas)), $citar($datos['entrega']), $citar($datos['pago']),
		(int) $datos['totalCentavos'], 'UTC_TIMESTAMP()');
	if (!$db->query('INSERT INTO corebyte_pedidos (usuario_id, clave_confirmacion, correo, direccion_envio, direccion_facturacion,'
		.' articulos, entrega, pago, total_centavos, creado_en) VALUES ('.implode(', ', $campos).')')) {
		throw new RuntimeException('No se pudo guardar el pedido en la tienda.');
	}
	$pedidoId = $db->last_insert_id('corebyte_pedidos');
	$referenciaCliente = 'corebyte-cliente-'.$usuarioId;
	$nombreFiscal = $facturacion['nombreEmpresa'] ?? ($facturacion['nombre'].' '.$facturacion['apellidos']);
	$cliente = new Societe($db);
	$encontrado = $cliente->fetch(0, '', $referenciaCliente);
	if ($encontrado < 0) {
		throw new RuntimeException('No se pudo buscar el tercero en Dolibarr.');
	}
	if (!$encontrado) {
		$cliente->ref_ext = $referenciaCliente;
		$cliente->name = dol_substr($nombreFiscal, 0, 128);
		$cliente->client = 1;
		$cliente->code_client = '-1';
		$cliente->email = $datos['correo'];
		$cliente->address = $facturacion['direccion'];
		$cliente->zip = $facturacion['codigoPostal'];
		$cliente->town = dol_substr($facturacion['poblacion'], 0, 50);
		$cliente->phone = dol_substr($facturacion['movil'], 0, 30);
		if ($cliente->create($user, 1) <= 0) {
			throw new RuntimeException('No se pudo crear el tercero en Dolibarr.');
		}
	}

	$pedido = new Commande($db);
	$pedido->socid = $cliente->id;
	$pedido->date = dol_now();
	$pedido->ref_ext = 'corebyte-pedido-'.$pedidoId;
	$pedido->ref_client = 'DEMO-'.$pedidoId;
	$nota = array(
		'Pedido simulado de CoreByte. Entrega: '.$datos['entrega'].'. Método simulado: '.$datos['pago'].'.',
		'Correo de contacto: '.$datos['correo'],
		'Envío: '.implode(', ', array_filter($envio)),
		'Facturación: '.$nombreFiscal.', '.$facturacion['direccion'].', '.$facturacion['codigoPostal'].' '
			.$facturacion['poblacion'].', '.$facturacion['provincia'].', '.$facturacion['pais'].', '.$facturacion['movil'],
	);
	$documento = $facturacion['dniNie'] ?? $facturacion['cifNif'] ?? '';
	if ($documento !== '') {
		$nota[] = 'Identificación fiscal: '.$documento;
	}
	$pedido->note_private = dol_htmlentitiesbr(implode("\n", $nota));
	if ($pedido->create($user, 1) <= 0) {
		throw new RuntimeException('No se pudo crear el pedido en Dolibarr.');
	}
	foreach ($lineas as $linea) {
		$producto = new Product($db);
		if ($producto->fetch((int) $linea['id']) <= 0 || $pedido->addline('', 0, (int) $linea['cantidad'], (float) $producto->tva_tx,
			fk_product: $producto->id, price_base_type: 'TTC', pu_ttc: $linea['precioCentavos'] / 100) <= 0) {
			throw new RuntimeException('No se pudo copiar una línea del pedido a Dolibarr.');
		}
	}
	if ($datos['envioCentavos'] > 0 && $pedido->addline('Envío simulado', $datos['envioCentavos'] / 100, 1, 0, type: 1) <= 0) {
		throw new RuntimeException('No se pudo copiar el costo de envío a Dolibarr.');
	}
	if ($pedido->fetch($pedido->id) <= 0 || (int) round($pedido->total_ttc * 100) !== (int) $datos['totalCentavos']) {
		throw new RuntimeException('El total de Dolibarr no coincide con el de la tienda.');
	}
}

$user = new User($db);
if ($user->fetch(0, $cuenta) <= 0 || !$user->statut || $user->socid || !isModEnabled('order')) {
	fwrite(STDERR, "La cuenta de integración o el módulo de pedidos de Dolibarr no están disponibles.\n");
	exit(1);
}
$user->getrights();
if (!$user->hasRight('commande', 'creer') || !$user->hasRight('societe', 'creer') || !$db->begin()) {
	fwrite(STDERR, "La integración necesita permisos de escritura en pedidos y terceros.\n");
	exit(1);
}

try {
	$datos = json_decode(stream_get_contents(STDIN), true, flags: JSON_THROW_ON_ERROR);
	guardarPedidoCoreByte($db, $user, $datos);
	if ($db->transaction_opened !== 1 || !$db->commit()) {
		throw new RuntimeException('No se pudo confirmar la transacción del pedido.');
	}
} catch (Throwable $error) {
	while ($db->transaction_opened > 0) {
		$db->rollback();
	}
	$mensaje = get_class($error) === RuntimeException::class ? $error->getMessage() : 'Error interno al registrar el pedido.';
	fwrite(STDERR, $mensaje."\n");
	exit(1);
}
