import { useState } from 'react';
import { formatPrice } from '../utils/formatters';
import { guardarTarjetaDePrueba, leerTarjetaDePrueba, tarjetasDePrueba } from '../utils/tarjetasDePrueba';

const demoAmount = 10;

export default function PaymentSimulation({ usuario }) {
  const [result, setResult] = useState(null);
  const [aviso, actualizarAviso] = useState('');

  function configurarTarjeta(evento) {
    evento.preventDefault();
    const tarjeta = new FormData(evento.currentTarget).get('tarjeta');
    actualizarAviso(guardarTarjetaDePrueba(usuario, tarjeta)
      ? 'Preferencia de pago actualizada.'
      : 'El navegador no pudo guardar la preferencia.');
  }

  function simulate(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setResult({
      method: form.get('method'),
      approved: form.get('scenario') === 'approved',
      reference: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    });
  }

  return (
    <>
      {usuario && <form onSubmit={configurarTarjeta}>
        <fieldset className="profile-inputs">
          <label>
            Tarjeta de prueba guardada en este navegador
            <select name="tarjeta" defaultValue={leerTarjetaDePrueba(usuario)}>
              <option value="">Ninguna</option>
              {Object.entries(tarjetasDePrueba).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-outline">Guardar preferencia</button>
        </fieldset>
        {aviso && <p role="status">{aviso}</p>}
      </form>}
      <p>Prueba un pago de {formatPrice(demoAmount)}. La simulación no cobra dinero ni crea un pedido.</p>
      <form onSubmit={simulate}>
        <fieldset className="profile-inputs">
          <label>
            Método de pago de prueba
            <select name="method">
              <option>Tarjeta de prueba</option>
              <option>Bizum de prueba</option>
              <option>Transferencia de prueba</option>
            </select>
          </label>
          <label>
            Resultado que quieres probar
            <select name="scenario">
              <option value="approved">Aprobado</option>
              <option value="declined">Rechazado</option>
            </select>
          </label>
          <button type="submit" className="btn btn-primary">Simular pago</button>
        </fieldset>
      </form>
      {result && (
        <div className="profile-payment-result" role="status">
          <strong>{result.approved ? 'Pago de prueba aprobado' : 'Pago de prueba rechazado'}</strong>
          <p>{result.method} · {formatPrice(demoAmount)}</p>
          <p>Referencia {result.reference}</p>
        </div>
      )}
    </>
  );
}
