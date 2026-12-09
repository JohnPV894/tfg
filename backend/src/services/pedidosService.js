import { getPool } from '../config/db.js';
import { AuthError } from './authService.js';
import { isProductId, listProducts } from './dolibarrService.js';
import { validarDireccion } from './profileService.js';
import { validarFacturacion } from './facturacionService.js';

const costosEntrega = new Map([['estandar', 0], ['express', 599]]);
const metodosPago = new Set(['visa', 'mastercard', 'transferencia']);
const columnasHistorial = 'id, articulos, total_centavos, creado_en, devolucion_solicitada_en';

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
    return { id, nombre: producto.name, cantidad, precioCentavos };
  });
  const totalCentavos = lineas.reduce((total, linea) =>
    total + linea.cantidad * linea.precioCentavos, costosEntrega.get(entrega));
  if (!Number.isSafeInteger(totalCentavos)) throw new AuthError(400, 'El total del pedido supera el máximo permitido.');

  try {
    await getPool().execute(
      `INSERT INTO corebyte_pedidos
         (usuario_id, clave_confirmacion, correo, direccion_envio, direccion_facturacion, articulos,
          entrega, pago, total_centavos, creado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
      [usuarioId, clave, correo, JSON.stringify(direccionEnvio), JSON.stringify(direccionFacturacion),
        JSON.stringify(lineas), entrega, pago, totalCentavos],
    );
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error;
  }
  return buscarConfirmacion(usuarioId, clave);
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
