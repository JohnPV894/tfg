import { AuthError } from './authService.js';

const camposComunes = [
  ['movil', 32], ['direccion', 160], ['codigoPostal', 20],
  ['poblacion', 100], ['provincia', 100], ['pais', 80],
];
const camposPorTipo = {
  particular: [['nombre', 120], ['apellidos', 120]],
  autonomo: [['nombre', 120], ['apellidos', 120], ['dniNie', 20]],
  empresa: [['nombreEmpresa', 120], ['cifNif', 20]],
};

function leerCampos(datos, campos) {
  return Object.fromEntries(campos.map(([campo, maximo]) => {
    const valor = typeof datos[campo] === 'string' ? datos[campo].trim() : '';
    if (!valor || [...valor].length > maximo) {
      throw new AuthError(400, 'Revisa los campos obligatorios de facturación y su longitud.');
    }
    return [campo, valor];
  }));
}

export function validarFacturacion(datos) {
  const tipo = datos?.tipo;
  if (typeof tipo !== 'string' || !Object.hasOwn(camposPorTipo, tipo)) {
    throw new AuthError(400, 'Selecciona un tipo de cliente para la facturación.');
  }
  const direccion = leerCampos(datos, camposComunes);
  const identificacion = leerCampos(datos, camposPorTipo[tipo]);
  if (!/^\+?[\d ().-]+$/.test(direccion.movil) || direccion.movil.replace(/\D/g, '').length < 6) {
    throw new AuthError(400, 'Ingresa un número de móvil válido para la facturación.');
  }
  const documento = identificacion.dniNie ?? identificacion.cifNif;
  if (documento && (!/^[a-z0-9][a-z0-9 .-]*$/i.test(documento) || !/\d/.test(documento))) {
    throw new AuthError(400, tipo === 'empresa' ? 'Revisa el CIF/NIF.' : 'Revisa el DNI/NIE.');
  }
  return { tipo, ...identificacion, ...direccion };
}

