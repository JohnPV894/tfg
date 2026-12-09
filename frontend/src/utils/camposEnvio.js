export const camposEnvio = [
  { name: 'recipient', label: 'Nombre del destinatario', autoComplete: 'shipping name', maxLength: 120, required: true },
  { name: 'phone', label: 'Teléfono (opcional)', autoComplete: 'shipping tel', type: 'tel', maxLength: 32 },
  { name: 'addressLine1', label: 'Calle y número', autoComplete: 'shipping address-line1', maxLength: 160, required: true },
  { name: 'addressLine2', label: 'Piso, puerta u otros datos (opcional)', autoComplete: 'shipping address-line2', maxLength: 160 },
  { name: 'postalCode', label: 'Código postal', autoComplete: 'shipping postal-code', maxLength: 20, required: true },
  { name: 'city', label: 'Localidad', autoComplete: 'shipping address-level2', maxLength: 100, required: true },
  { name: 'region', label: 'Provincia o región (opcional)', autoComplete: 'shipping address-level1', maxLength: 100 },
  { name: 'country', label: 'País', autoComplete: 'shipping country-name', maxLength: 80, required: true },
];
