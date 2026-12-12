import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { getPool } from '../config/db.js';
import { AuthError } from './authService.js';
import { isProductId, listProducts } from './dolibarrService.js';
import { validarDireccion } from './profileService.js';
import { validarFacturacion } from './facturacionService.js';

const costosEntrega = new Map([['estandar', 0], ['express', 599]]);
const metodosPago = new Set(['visa', 'mastercard', 'transferencia']);
const columnasHistorial = 'id, articulos, total_centavos, creado_en, devolucion_solicitada_en';
const puentePedidos = fileURLToPath(new URL('../../scripts/registrar-pedido.php', import.meta.url));

function registrarEnDolibarr(pedido) {
  return new Promise((resolve, reject) => {
    const proceso = execFile(process.env.PHP_EXECUTABLE || 'php', [puentePedidos], {
      timeout: 20000,
      windowsHide: true,
    }, (error, _salida, diagnostico) => {
      if (!error) return resolve();
      console.error('CoreByte: error al registrar el pedido en Dolibarr.', diagnostico.trim() || error.code);
      reject(new AuthError(503, 'No pudimos registrar el pedido en Dolibarr. Intenta de nuevo.'));
    });
    proceso.stdin.on('error', () => {});
    proceso.stdin.end(JSON.stringify(pedido));
  });
}

function presentarPedido(fila) {
  return {
    id: fila.id,
    referencia: `DEMO-${fila.id}`,
    articulos: fila.articulos,
    total: Number(fila.total_centavos) / 100,
    creadoEn: fila.creado_en,
    devolucionSolicitadaEn: fila.devolucion_solicitada_en,
  };
}

async function buscarConfirmacion(usuarioId, clave) {
  const [[fila]] = await getPool().execute(
    `SELECT ${columnasHistorial} FROM corebyte_pedidos WHERE usuario_id = ? AND clave_confirmacion = ?`,
    [usuarioId, clave],
  );
  return fila ? presentarPedido(fila) : null;
}

export async function listarPedidos(usuarioId) {
  const [filas] = await getPool().execute(
    `SELECT ${columnasHistorial} FROM corebyte_pedidos WHERE usuario_id = ? ORDER BY id DESC`,
    [usuarioId],
  );
  return filas.map(presentarPedido);
}

export async function consultarPedido(usuarioId, pedidoId) {
  if (!/^[1-9]\d{0,9}$/.test(pedidoId)) throw new AuthError(404, 'Pedido no encontrado.');
  const [[fila]] = await getPool().execute(
    `SELECT ${columnasHistorial}, entrega, pago, direccion_envio FROM corebyte_pedidos WHERE usuario_id = ? AND id = ?`,
    [usuarioId, pedidoId],
  );
  if (!fila) throw new AuthError(404, 'Pedido no encontrado.');
  return { ...presentarPedido(fila), entrega: fila.entrega, pago: fila.pago, direccionEnvio: fila.direccion_envio };
}

export async function confirmarPedido(usuarioId, datos) {
  const { clave, articulos, entrega, pago } = datos ?? {};
  const correo = typeof datos?.correo === 'string' ? datos.correo.trim() : '';
  if (typeof clave !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(clave)) {
    throw new AuthError(400, 'La confirmación del pedido no es válida.');
  }
  const previo = await buscarConfirmacion(usuarioId, clave);
  if (previo) return previo;

  if (correo.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(correo) || !costosEntrega.has(entrega) || !metodosPago.has(pago)) {
    throw new AuthError(400, 'Revisa el correo, la opción de entrega y el método de pago.');
  }
  if (!Array.isArray(articulos) || !articulos.length || !articulos.every(articulo =>
    typeof articulo?.id === 'string' && isProductId(articulo.id) &&
    Number.isSafeInteger(articulo.cantidad) && articulo.cantidad > 0 &&
    Number.isSafeInteger(articulo.precioCentavos) && articulo.precioCentavos >= 0
  ) || new Set(articulos.map(({ id }) => id)).size !== articulos.length) {
    throw new AuthError(400, 'Revisa los productos y las cantidades del carrito.');
  }
  const direccionEnvio = validarDireccion(datos.direccionEnvio);
  const direccionFacturacion = validarFacturacion(datos.direccionFacturacion);

  const catalogo = new Map((await listProducts()).map(producto => [producto.id, producto]));
  const lineas = articulos.map(({ id, cantidad, precioCentavos }) => {
    const producto = catalogo.get(id);
    if (!producto || producto.stock < cantidad || Math.round(producto.price * 100) !== precioCentavos) {
      throw new AuthError(409, 'Cambiaron los precios o las existencias. Revisa el carrito antes de continuar.');
    }
    const precioAnteriorCentavos = Math.round(producto.oldPrice * 100);
    return {
      id, nombre: producto.name, cantidad, precioCentavos,
      ...(precioAnteriorCentavos > precioCentavos && { precioAnteriorCentavos }),
    };
  });
  const totalCentavos = lineas.reduce((total, linea) =>
    total + linea.cantidad * linea.precioCentavos, costosEntrega.get(entrega));
  if (!Number.isSafeInteger(totalCentavos)) throw new AuthError(400, 'El total del pedido supera el máximo permitido.');

  await registrarEnDolibarr({
    usuarioId, clave, correo, direccionEnvio, direccionFacturacion, lineas,
    entrega, pago, totalCentavos, envioCentavos: costosEntrega.get(entrega),
  });
  const confirmado = await buscarConfirmacion(usuarioId, clave);
  if (!confirmado) throw new AuthError(503, 'No pudimos registrar el pedido en Dolibarr. Intenta de nuevo.');
  return confirmado;
}

export async function solicitarDevolucion(usuarioId, pedidoId) {
  if (!/^[1-9]\d{0,9}$/.test(pedidoId)) throw new AuthError(404, 'Pedido no encontrado.');
  await getPool().execute(
    `UPDATE corebyte_pedidos SET devolucion_solicitada_en = COALESCE(devolucion_solicitada_en, UTC_TIMESTAMP())
     WHERE usuario_id = ? AND id = ?`,
    [usuarioId, pedidoId],
  );
  const [[fila]] = await getPool().execute(
    `SELECT ${columnasHistorial} FROM corebyte_pedidos WHERE usuario_id = ? AND id = ?`,
    [usuarioId, pedidoId],
  );
  if (!fila) throw new AuthError(404, 'Pedido no encontrado.');
  return presentarPedido(fila);
}
