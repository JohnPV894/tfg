import { getPool } from '../config/db.js';
import { AuthError } from './authService.js';
import { validarFacturacion } from './facturacionService.js';
import { validarDireccion } from './profileService.js';

const tablas = { envio: 'customer_shipping', facturacion: 'corebyte_direcciones_facturacion' };

function mostrarEnvio(fila) {
  const { id, recipient, phone, address_line1, address_line2, postal_code, city, region, country, predeterminada } = fila;
  return {
    id, recipient, phone, addressLine1: address_line1, addressLine2: address_line2, postalCode: postal_code,
    city, region, country, predeterminada: Boolean(predeterminada),
  };
}

function mostrarFacturacion(fila) {
  const { id, recipient, phone, address_line1, address_line2, postal_code, city, region, country, datos_fiscales, predeterminada } = fila;
  const direccion = {
    id, movil: phone, direccion: address_line1, codigoPostal: postal_code,
    poblacion: city, provincia: region, pais: country,
  };
  if (!datos_fiscales) {
    return {
      ...direccion, direccion: [address_line1, address_line2].filter(Boolean).join(', '),
      tipo: 'particular', nombre: recipient, predeterminada: Boolean(predeterminada), requiereActualizar: true,
    };
  }
  return { ...direccion, ...datos_fiscales, predeterminada: Boolean(predeterminada) };
}

export async function listarDirecciones(usuarioId, tipo, conexion = getPool()) {
  const columnas = tipo === 'envio' ? '' : ', datos_fiscales';
  const [filas] = await conexion.execute(
    `SELECT id, recipient, phone, address_line1, address_line2, postal_code, city, region, country, predeterminada${columnas}
     FROM ${tablas[tipo]} WHERE user_id = ? ORDER BY predeterminada DESC, id`,
    [usuarioId],
  );
  return filas.map(tipo === 'envio' ? mostrarEnvio : mostrarFacturacion);
}

function prepararDireccion(tipo, datos) {
  if (tipo === 'envio') {
    const { recipient, phone, addressLine1, addressLine2, postalCode, city, region, country } = validarDireccion(datos);
    return { recipient, phone, address_line1: addressLine1, address_line2: addressLine2, postal_code: postalCode, city, region, country };
  }
  const { movil, direccion, codigoPostal, poblacion, provincia, pais, ...identificacion } = validarFacturacion(datos);
  return {
    recipient: identificacion.nombreEmpresa ?? identificacion.nombre,
    phone: movil, address_line1: direccion, address_line2: '', postal_code: codigoPostal,
    city: poblacion, region: provincia, country: pais, datos_fiscales: JSON.stringify(identificacion),
  };
}

function validarId(id) {
  if (typeof id !== 'string' || !/^[1-9]\d{0,9}$/.test(id) || Number(id) > 4294967295) {
    throw new AuthError(404, 'Dirección no encontrada.');
  }
}

async function modificarDirecciones(usuarioId, tipo, operacion) {
  const conexion = await getPool().getConnection();
  try {
    await conexion.beginTransaction();
    const [[usuario]] = await conexion.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [usuarioId]);
    if (!usuario) throw new AuthError(401, 'Inicia sesión para administrar tus direcciones.');
    await operacion(conexion, tablas[tipo]);
    const direcciones = await listarDirecciones(usuarioId, tipo, conexion);
    await conexion.commit();
    return direcciones;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

export async function guardarDireccion(usuarioId, tipo, datos, id) {
  if (id !== undefined) validarId(id);
  const predeterminada = datos?.predeterminada === true || datos?.predeterminada === 'true';
  const campos = { ...prepararDireccion(tipo, datos), predeterminada: Number(predeterminada) };
  const columnas = Object.keys(campos);
  const valores = Object.values(campos);

  return modificarDirecciones(usuarioId, tipo, async (conexion, tabla) => {
    if (predeterminada) {
      await conexion.execute(`UPDATE ${tabla} SET predeterminada = 0 WHERE usuario_predeterminado = ?`, [usuarioId]);
    }
    if (id === undefined) {
      await conexion.execute(
        `INSERT INTO ${tabla} (user_id, ${columnas.join(', ')}) VALUES (?, ${columnas.map(() => '?').join(', ')})`,
        [usuarioId, ...valores],
      );
      return;
    }
    const [resultado] = await conexion.execute(
      `UPDATE ${tabla} SET ${columnas.map(campo => `${campo} = ?`).join(', ')} WHERE user_id = ? AND id = ?`,
      [...valores, usuarioId, id],
    );
    if (!resultado.affectedRows) throw new AuthError(404, 'Dirección no encontrada.');
  });
}

export async function eliminarDireccion(usuarioId, tipo, id) {
  validarId(id);
  return modificarDirecciones(usuarioId, tipo, async (conexion, tabla) => {
    const [resultado] = await conexion.execute(`DELETE FROM ${tabla} WHERE user_id = ? AND id = ?`, [usuarioId, id]);
    if (!resultado.affectedRows) throw new AuthError(404, 'Dirección no encontrada.');
  });
}
