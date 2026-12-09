export const tarjetasDePrueba = {
  visa: 'Visa de prueba ···· 4242',
  mastercard: 'Mastercard de prueba ···· 4444',
};

function claveDeTarjeta(usuario) {
  return `corebyte:tarjeta-de-prueba:${usuario.id}`;
}

export function leerTarjetaDePrueba(usuario) {
  if (!usuario) return '';
  try {
    const tarjeta = localStorage.getItem(claveDeTarjeta(usuario));
    return Object.hasOwn(tarjetasDePrueba, tarjeta) ? tarjeta : '';
  } catch {
    return '';
  }
}

export function guardarTarjetaDePrueba(usuario, tarjeta) {
  try {
    if (tarjeta) localStorage.setItem(claveDeTarjeta(usuario), tarjeta);
    else localStorage.removeItem(claveDeTarjeta(usuario));
    return true;
  } catch {
    return false;
  }
}
