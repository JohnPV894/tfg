export function resumirEnvio(direccion) {
  const { recipient, addressLine1, addressLine2, city, region, postalCode, country, phone } = direccion;
  return {
    titular: recipient,
    lineas: [addressLine1, addressLine2, [city, region, postalCode].filter(Boolean).join(', '), country].filter(Boolean),
    telefono: phone,
  };
}

export function resumirFacturacion(direccion) {
  const { nombreEmpresa, nombre, apellidos, poblacion, provincia, codigoPostal, pais, movil } = direccion;
  return {
    titular: nombreEmpresa ?? [nombre, apellidos].filter(Boolean).join(' '),
    lineas: [direccion.direccion, [poblacion, provincia, codigoPostal].filter(Boolean).join(', '), pais].filter(Boolean),
    telefono: movil,
  };
}

export function etiquetaDireccion({ titular, lineas }) {
  return [titular, ...lineas].filter(Boolean).join(' · ');
}
