import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import CamposFacturacion from '../components/common/CamposFacturacion';
import PrivacyNotice from '../components/common/PrivacyNotice';
import { requestAuthJson } from '../services/authService';
import { useSavedProducts } from '../services/SavedProducts';
import { camposEnvio } from '../utils/camposEnvio';
import { etiquetaDireccion, resumirEnvio, resumirFacturacion } from '../utils/direcciones';
import { formatPrice, resumirPrecios } from '../utils/formatters';
import { leerTarjetaDePrueba, tarjetasDePrueba } from '../utils/tarjetasDePrueba';
import './CompraSimulada.css';

const pasos = ['Carrito', 'Dirección de envío', 'Opciones de entrega', 'Método de pago', 'Resumen'];
const pasosCortos = ['Carrito', 'Envío', 'Entrega', 'Pago', 'Resumen'];
const entregas = {
  estandar: { nombre: 'Entrega estándar', plazo: '3 a 5 días hábiles', costo: 0 },
  express: { nombre: 'Entrega exprés', plazo: '1 a 2 días hábiles', costo: 5.99 },
};
const pagos = { ...tarjetasDePrueba, transferencia: 'Transferencia bancaria' };

export function PasosCompra({ paso }) {
  return <ol className="compra-pasos" aria-label="Pasos de compra">
    {pasos.map((nombre, indice) => (
      <li key={nombre} aria-current={indice === paso ? 'step' : undefined}>
        <span className="compra-pasos__numero" aria-hidden="true">{indice < paso ? <Check size={15} /> : indice + 1}</span>
        <span className="compra-pasos__nombre">{nombre}</span>
        <span className="compra-pasos__corto" aria-hidden="true">{pasosCortos[indice]}</span>
      </li>
    ))}
  </ol>;
}

function mostrarDireccion(direccion) {
  return etiquetaDireccion(resumirEnvio(direccion));
}

function SelectorDireccion({ etiqueta, direcciones, valor, alElegir, resumir }) {
  return <label className="compra-campo">{etiqueta}
    <select value={valor} onChange={evento => alElegir(evento.target.value)}>
      {direcciones.map(direccion => <option key={direccion.id} value={direccion.id}>
        {etiquetaDireccion(resumir(direccion))}{direccion.predeterminada ? ' (predeterminada)' : ''}
      </option>)}
      <option value="nueva">Ingresar otra dirección</option>
    </select>
  </label>;
}

export default function CompraSimulada({ usuario, articulos, volver, actualizarCatalogo, alVencerSesion }) {
  const { cart, finalizarCarrito } = useSavedProducts();
  const navegar = useNavigate();
  const [paso, cambiarPaso] = useState(1);
  const [enviosGuardados, guardarDireccionesEnvio] = useState();
  const [facturacionesGuardadas, guardarDireccionesFacturacion] = useState([]);
  const [origenFacturacion, elegirOrigenFacturacion] = useState('nueva');
  const [borradorFacturacion, guardarBorradorFacturacion] = useState(null);
  const [origen, elegirOrigen] = useState('nueva');
  const [direccion, guardarDireccion] = useState(null);
  const [borrador, guardarBorrador] = useState({});
  const [entrega, elegirEntrega] = useState('');
  const [tarjeta] = useState(() => leerTarjetaDePrueba(usuario));
  const [pago, elegirPago] = useState(tarjeta);
  const [error, mostrarError] = useState('');
  const [avisoDireccion, mostrarAvisoDireccion] = useState('');
  const [confirmacion, confirmar] = useState(null);
  const [verificando, indicarVerificacion] = useState(false);
  const titulo = useRef(null);
  const verificacion = useRef(null);
  const intentoPedido = useRef(null);
  const disponible = articulos.length > 0 && articulos.every(({ product, quantity, stock }) => product && quantity <= stock);
  const lineas = disponible ? articulos.map(({ id, quantity, product }) => ({
    id, cantidad: quantity, nombre: product.name, precioCentavos: Math.round(product.price * 100),
  })) : [];
  const { base, subtotal, ahorro } = resumirPrecios(articulos);
  const costo = entregas[entrega]?.costo ?? 0;
  const total = (subtotal + Math.round(costo * 100)) / 100;
  const facturacionElegida = facturacionesGuardadas.find(direccion => String(direccion.id) === origenFacturacion);

  useEffect(() => {
    const controlador = new AbortController();
    requestAuthJson('profile', undefined, controlador.signal).then(({ direcciones: { envio, facturacion } }) => {
      if (controlador.signal.aborted) return;
      const enviosUtilizables = envio.filter(direccion =>
        camposEnvio.every(({ name, required }) => !required || direccion[name]?.trim()));
      const facturacionesUtilizables = facturacion.filter(direccion => !direccion.requiereActualizar);
      guardarDireccionesEnvio(enviosUtilizables);
      guardarDireccionesFacturacion(facturacionesUtilizables);
      if (enviosUtilizables.length) elegirOrigen(String(enviosUtilizables[0].id));
      const preferida = facturacionesUtilizables.find(direccion => direccion.predeterminada);
      if (preferida) elegirOrigenFacturacion(String(preferida.id));
      else guardarBorradorFacturacion(facturacion.find(direccion => direccion.requiereActualizar) ?? null);
    }).catch(() => {
      if (controlador.signal.aborted) return;
      guardarDireccionesEnvio([]);
      mostrarAvisoDireccion('No pudimos recuperar tus direcciones guardadas. Puedes ingresar una dirección para este pedido.');
    });
    return () => controlador.abort();
  }, [usuario?.id]);

  useEffect(() => () => verificacion.current?.abort(), []);

  useEffect(() => {
    titulo.current?.scrollIntoView({ block: 'start' });
    titulo.current?.focus({ preventScroll: true });
  }, [paso, confirmacion, disponible]);

  function irAlPaso(siguiente) {
    mostrarError('');
    cambiarPaso(siguiente);
  }

  function completarDireccion(evento) {
    evento.preventDefault();
    const datos = Object.fromEntries([...new FormData(evento.currentTarget)].map(([campo, valor]) => [campo, valor.trim()]));
    guardarBorrador(anterior => origen === 'nueva' ? datos : { ...anterior, correo: datos.correo });
    const seleccion = origen === 'nueva' ? datos : enviosGuardados.find(direccion => String(direccion.id) === origen);
    if (!datos.correo || !seleccion || camposEnvio.some(({ name, required }) => required && !seleccion[name]?.trim())) {
      mostrarError('Completa todos los campos obligatorios.');
      return;
    }
    if (seleccion.phone && !/^[+\d][\d ().-]{5,31}$/.test(seleccion.phone)) {
      mostrarError('Ingresa un teléfono válido o deja ese campo en blanco.');
      return;
    }
    guardarDireccion({ ...seleccion, correo: datos.correo });
    irAlPaso(2);
  }

  async function finalizar(evento) {
    evento.preventDefault();
    if (verificacion.current || !disponible || !direccion || !Object.hasOwn(entregas, entrega) || !Object.hasOwn(pagos, pago)) return;
    const direccionFacturacion = facturacionElegida ?? Object.fromEntries(new FormData(evento.currentTarget));
    const controlador = new AbortController();
    verificacion.current = controlador;
    indicarVerificacion(true);
    mostrarError('');
    try {
      const datos = {
        correo: direccion.correo,
        direccionEnvio: direccion,
        direccionFacturacion,
        entrega,
        pago,
        articulos: lineas.map(({ id, cantidad, precioCentavos }) => ({ id, cantidad, precioCentavos })),
      };
      const contenido = JSON.stringify(datos);
      if (intentoPedido.current?.contenido !== contenido) {
        intentoPedido.current = { contenido, clave: crypto.randomUUID() };
      }
      const { pedido } = await requestAuthJson('pedidos', { ...datos, clave: intentoPedido.current.clave }, controlador.signal);
      if (controlador.signal.aborted) return;
      confirmar({ ...pedido, carritoCambio: !finalizarCarrito(cart) });
    } catch (error) {
      if (controlador.signal.aborted) return;
      if (error.status === 401) {
        alVencerSesion();
        navegar('/acceso', { state: { volverAlCarrito: true }, replace: true });
      } else if (error.status === 409) {
        actualizarCatalogo();
        volver();
      } else {
        mostrarError(error.status === 400 ? error.message : 'No pudimos confirmar el pedido. Intenta de nuevo.');
      }
    } finally {
      if (!controlador.signal.aborted) indicarVerificacion(false);
      verificacion.current = null;
    }
  }

  if (confirmacion) return <section className="compra-panel compra-confirmacion" aria-labelledby="compra-titulo">
    <ShieldCheck size={32} aria-hidden="true" />
    <h1 id="compra-titulo" ref={titulo} tabIndex={-1}>Pedido registrado</h1>
    <p>Referencia <strong>{confirmacion.referencia}</strong></p>
    <p>Total del pedido <strong>{formatPrice(confirmacion.total)}</strong></p>
    <p>Ya puedes consultar el pedido en tu perfil. No se realizará ningún cargo ni envío.</p>
    {confirmacion.carritoCambio && <p>Tu carrito cambió durante la confirmación y conserva sus productos actuales.</p>}
    <div className="compra-enlaces">
      <Link className="btn btn-primary" to="/perfil/pedidos">Ver mis pedidos</Link>
      <Link className="btn btn-outline" to="/catalogo">Volver al catálogo</Link>
    </div>
  </section>;

  if (!disponible) return <section className="compra-panel">
    <h1 ref={titulo} tabIndex={-1}>Revisa tu carrito</h1>
    <p>El carrito está vacío o las cantidades superan las existencias disponibles.</p>
    <button className="btn btn-outline" type="button" onClick={volver}>Volver al carrito</button>
  </section>;

  return <>
    <PasosCompra paso={paso} />
    <div className="cart-layout">
      <section className="compra-panel" aria-labelledby="compra-titulo">
        <h1 id="compra-titulo" ref={titulo} tabIndex={-1}>{pasos[paso]}</h1>
        {paso === 1 && (enviosGuardados === undefined ? <p role="status">Consultando tus direcciones guardadas…</p> :
          <form onSubmit={completarDireccion} className="compra-formulario">
            {avisoDireccion && <p role="status">{avisoDireccion}</p>}
            <label className="compra-campo">Correo de contacto
              <input name="correo" type="email" autoComplete="email" maxLength={254} required
                defaultValue={direccion?.correo ?? borrador.correo ?? usuario?.email ?? ''} />
            </label>
            {enviosGuardados.length > 0 && <SelectorDireccion etiqueta="Dirección para este pedido"
              direcciones={enviosGuardados} valor={origen} alElegir={elegirOrigen} resumir={resumirEnvio} />}
            {origen === 'nueva' && <div className="compra-campos">
              {camposEnvio.map(({ name, label, ...atributos }) => <label key={name} className="compra-campo">{label}
                <input name={name} defaultValue={borrador[name] ?? (name === 'recipient' ? usuario?.name : '') ?? ''} {...atributos} />
              </label>)}
            </div>}
            <button type="submit" className="btn btn-primary">Continuar a entrega <ArrowRight size={17} aria-hidden="true" /></button>
          </form>)}
        {paso === 2 && <form className="compra-formulario" onSubmit={evento => { evento.preventDefault(); irAlPaso(3); }}>
          <fieldset className="compra-opciones">
            <legend>Elige una opción de entrega</legend>
            {Object.entries(entregas).map(([id, opcion]) => <label key={id}>
              <input type="radio" name="entrega" required checked={entrega === id} onChange={() => elegirEntrega(id)} />
              <span><strong>{opcion.nombre}</strong><small>{opcion.plazo} · {opcion.costo ? formatPrice(opcion.costo) : 'Gratis'}</small></span>
            </label>)}
          </fieldset>
          <button type="submit" className="btn btn-primary">Continuar al pago <ArrowRight size={17} aria-hidden="true" /></button>
        </form>}
        {paso === 3 && <form className="compra-formulario" onSubmit={evento => { evento.preventDefault(); irAlPaso(4); }}>
          <p>No se solicitarán datos bancarios ni se realizará ningún cargo.</p>
          <fieldset className="compra-opciones">
            <legend>Métodos de pago</legend>
            {Object.entries(pagos).map(([id, nombre]) => <label key={id}>
              <input type="radio" name="pago" required checked={pago === id} onChange={() => elegirPago(id)} />
              <span>{nombre}{id === tarjeta && <small>Guardada en este navegador</small>}</span>
            </label>)}
          </fieldset>
          <button type="submit" className="btn btn-primary">Revisar pedido <ArrowRight size={17} aria-hidden="true" /></button>
        </form>}
        {paso === 4 && <form className="compra-formulario" onSubmit={finalizar}>
          <dl className="compra-resumen">
            <dt>Contacto</dt><dd>{direccion.correo}</dd>
            <dt>Dirección de envío</dt><dd>{mostrarDireccion(direccion)}{direccion.phone && <><br />{direccion.phone}</>}</dd>
            <dt>Entrega</dt><dd>{entregas[entrega].nombre} · {entregas[entrega].plazo}</dd>
            <dt>Pago</dt><dd>{pagos[pago]}</dd>
          </dl>
          <fieldset className="compra-facturacion" disabled={verificando}>
            <legend>Dirección de facturación</legend>
            {facturacionesGuardadas.length > 0 && <SelectorDireccion etiqueta="Datos de facturación para este pedido"
              direcciones={facturacionesGuardadas} valor={origenFacturacion} alElegir={elegirOrigenFacturacion} resumir={resumirFacturacion} />}
            {!facturacionElegida && <CamposFacturacion inicial={borradorFacturacion ?? {
              movil: direccion.phone, direccion: direccion.addressLine1,
              codigoPostal: direccion.postalCode, poblacion: direccion.city,
              provincia: direccion.region, pais: direccion.country,
            }} alCambiar={guardarBorradorFacturacion} />}
          </fieldset>
          <PrivacyNotice>Guardamos el correo, las direcciones y los datos de facturación como parte del pedido.</PrivacyNotice>
          <button type="submit" className="btn btn-primary" disabled={verificando}>
            {verificando ? 'Verificando pedido…' : 'Confirmar pedido'}
          </button>
        </form>}
        {error && <p className="compra-error" role="alert">{error}</p>}
        <button type="button" className="btn btn-outline compra-volver" disabled={verificando}
          onClick={paso === 1 ? volver : () => irAlPaso(paso - 1)}><ArrowLeft size={17} aria-hidden="true" />{paso === 1 ? 'Volver al carrito' : 'Volver al paso anterior'}</button>
      </section>
      <aside className="cart-summary-card">
        <h2>Resumen de compra</h2>
        <ul className="compra-articulos">
          {lineas.map(({ id, nombre, cantidad, precioCentavos }) => <li key={id} className="summary-line">
            <span>{cantidad} × {nombre}</span><span>{formatPrice(cantidad * precioCentavos / 100)}</span>
          </li>)}
        </ul>
        <div className="summary-lines">
          <div className="summary-line"><span>Subtotal productos</span><span>{formatPrice(base / 100)}</span></div>
          {ahorro > 0 && <div className="summary-line summary-line--discount">
            <span>Descuentos aplicados</span><span>-{formatPrice(ahorro / 100)}</span>
          </div>}
          <div className="summary-line"><span>Envío</span><span>{entrega ? formatPrice(costo) : 'Por elegir'}</span></div>
        </div>
        <div className="summary-total-row"><strong>Total con IVA</strong><strong className="summary-total-amount">{formatPrice(total)}</strong></div>
        <p className="summary-security-note"><ShieldCheck size={18} aria-hidden="true" />Este pedido no genera cargos ni envíos.</p>
      </aside>
    </div>
  </>;
}
