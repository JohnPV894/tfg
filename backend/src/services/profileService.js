import { AuthError } from './authService.js';

const camposDireccion = [
  ['recipient', 120, true],
  ['phone', 32, false],
  ['addressLine1', 160, true],
  ['addressLine2', 160, false],
  ['postalCode', 20, true],
  ['city', 100, true],
  ['region', 100, false],
  ['country', 80, true],
];

export function validarDireccion(datos) {
  const direccion = {};
  for (const [campo, longitudMaxima, obligatorio] of camposDireccion) {
    const entrada = datos?.[campo] ?? '';
    const valor = typeof entrada === 'string' ? entrada.trim() : null;
    if (valor === null || (obligatorio && !valor) || [...valor].length > longitudMaxima) {
      throw new AuthError(400, 'Revisa los campos obligatorios y la longitud de los datos de la dirección.');
    }
    direccion[campo] = valor;
  }
  if (direccion.phone && !/^[+\d][\d ().-]{5,31}$/.test(direccion.phone)) {
    throw new AuthError(400, 'Ingresa un teléfono válido o deja ese campo en blanco.');
  }
  return direccion;
}

