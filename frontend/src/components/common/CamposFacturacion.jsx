import { useState } from 'react';
import './CamposFacturacion.css';

const tipos = [
  ['particular', 'Particular'],
  ['autonomo', 'Autónomo'],
  ['empresa', 'Empresa'],
];
const nombres = [
  ['nombre', 'Nombre', 120, 'billing given-name'],
  ['apellidos', 'Apellidos', 120, 'billing family-name'],
];
const identificacion = {
  particular: nombres,
  autonomo: [...nombres, ['dniNie', 'DNI/NIE', 20, 'off']],
  empresa: [
    ['nombreEmpresa', 'Nombre de la empresa', 120, 'billing organization'],
    ['cifNif', 'CIF/NIF', 20, 'off'],
  ],
};
const direccion = [
  ['movil', 'Móvil', 32, 'billing tel', 'tel'],
  ['direccion', 'Dirección y número', 160, 'billing address-line1'],
  ['codigoPostal', 'Código postal', 20, 'billing postal-code'],
  ['poblacion', 'Población', 100, 'billing address-level2'],
  ['provincia', 'Provincia', 100, 'billing address-level1'],
  ['pais', 'País', 80, 'billing country-name'],
];

export default function CamposFacturacion({ inicial, alCambiar, permitirPredeterminada = false }) {
  const [datos, actualizar] = useState(() => ({ tipo: 'particular', pais: 'España', ...inicial }));

  function cambiar(campo, valor) {
    const siguientes = { ...datos, [campo]: valor };
    actualizar(siguientes);
    alCambiar?.(siguientes);
  }

  return <div className="facturacion-campos">
    <fieldset className="facturacion-tipos">
      <legend>Tipo de cliente</legend>
      {tipos.map(([tipo, etiqueta]) => <label key={tipo}>
        <input type="radio" name="tipo" value={tipo} checked={datos.tipo === tipo}
          onChange={() => cambiar('tipo', tipo)} />
        {etiqueta}
      </label>)}
    </fieldset>
    {[...identificacion[datos.tipo], ...direccion].map(([campo, etiqueta, maximo, autocompletar, tipo]) => (
      <label className={campo === 'movil' || campo === 'direccion' ? 'facturacion-campo-ancho' : undefined} key={campo}>
        {etiqueta}
        <input name={campo} type={tipo ?? 'text'} autoComplete={autocompletar} required maxLength={maximo}
          value={datos[campo] ?? ''} onChange={evento => cambiar(campo, evento.target.value)} />
      </label>
    ))}
    {permitirPredeterminada && <label className="facturacion-opcion">
      <input type="checkbox" name="predeterminada" value="true" checked={Boolean(datos.predeterminada)}
        onChange={evento => cambiar('predeterminada', evento.target.checked)} />
      Usar de forma predeterminada en futuras compras
    </label>}
  </div>;
}
