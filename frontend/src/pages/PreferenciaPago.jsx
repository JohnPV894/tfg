import { useState } from 'react';
import { guardarTarjetaDePrueba, leerTarjetaDePrueba, tarjetasDePrueba } from '../utils/tarjetasDePrueba';

export default function PreferenciaPago({ usuario }) {
  const [aviso, actualizarAviso] = useState('');

  function guardar(evento) {
    evento.preventDefault();
    const tarjeta = new FormData(evento.currentTarget).get('tarjeta');
    actualizarAviso(guardarTarjetaDePrueba(usuario, tarjeta)
      ? 'Preferencia de pago actualizada.'
      : 'El navegador no pudo guardar la preferencia.');
  }

  return <>
    <p>Selecciona la tarjeta que prefieres ver al completar un pedido. La preferencia se guarda en este navegador.</p>
    <form onSubmit={guardar}>
      <fieldset className="profile-inputs">
        <label>Tarjeta preferida
          <select name="tarjeta" defaultValue={leerTarjetaDePrueba(usuario)}>
            <option value="">Ninguna</option>
            {Object.entries(tarjetasDePrueba).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-primary">Guardar preferencia</button>
      </fieldset>
    </form>
    {aviso && <p role="status">{aviso}</p>}
  </>;
}
