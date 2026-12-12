import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CreditCard, Package, RotateCcw, Search, ShoppingBag, Truck } from 'lucide-react';
import { requestAuthJson } from '../services/authService';
import { normalize } from '../utils/catalog';
import { formatPrice } from '../utils/formatters';
import './PedidosPerfil.css';

const historial = '/perfil/pedidos';
const fecha = new Intl.DateTimeFormat('es', { dateStyle: 'long' });
const pagos = { visa: 'Tarjeta Visa', mastercard: 'Tarjeta Mastercard', transferencia: 'Transferencia bancaria' };
const entregas = { estandar: 'Entrega estándar', express: 'Entrega exprés' };
const imagenNoDisponible = '/images/products/unavailable.svg';

function FotoArticulo({ articulo }) {
  const [fallo, marcarFallo] = useState(false);
  return <img className="pedido-foto" alt="" loading="lazy" width="64" height="64"
    src={fallo ? imagenNoDisponible : `/api/products/${encodeURIComponent(articulo.id)}/image`}
    onError={fallo ? undefined : () => marcarFallo(true)} />;
}

function EstadoPedido({ pedido }) {
  const devuelto = Boolean(pedido.devolucionSolicitadaEn);
  const Icono = devuelto ? RotateCcw : Package;
  return <span className={`pedido-estado${devuelto ? ' pedido-estado-devolucion' : ''}`}>
    <Icono size={15} aria-hidden="true" />{devuelto ? 'Devolución solicitada' : 'Pedido registrado'}
  </span>;
}

function HistorialPedidos({ pedidos, parametros, cambiarParametros, sufijo }) {
  const consulta = parametros.get('buscarPedido') ?? '';
  const periodo = parametros.get('periodo') ?? '';
  const filtro = parametros.get('estado') ?? '';
  const inicio = new Date();
  if (periodo === '30' || periodo === '90') inicio.setDate(inicio.getDate() - Number(periodo));
  const visibles = pedidos.filter(pedido => {
    const texto = normalize([pedido.referencia, ...pedido.articulos.map(articulo => articulo.nombre)].join(' '));
    return normalize(consulta).split(' ').every(palabra => texto.includes(palabra)) &&
      (!(periodo === '30' || periodo === '90') || new Date(pedido.creadoEn) >= inicio) &&
      (filtro !== 'devoluciones' || pedido.devolucionSolicitadaEn);
  });
  function aplicar(evento) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    cambiarParametros(Object.fromEntries([...datos].map(([clave, valor]) => [clave, valor.trim()]).filter(([, valor]) => valor)));
  }
  if (!pedidos.length) return <div className="profile-empty">
    <span className="profile-empty-icon"><ShoppingBag size={30} aria-hidden="true" /></span>
    <h3>Aún no tienes pedidos</h3><p>Aquí podrás consultar tus compras y solicitar devoluciones.</p>
    <Link to="/carrito" className="btn btn-primary">Ver mi carrito <ArrowRight size={17} aria-hidden="true" /></Link>
  </div>;
  return <div className="pedidos-historial">
    <form className="pedidos-filtros" onSubmit={aplicar} key={sufijo}>
      <label>Producto o referencia<input type="search" name="buscarPedido" defaultValue={consulta} placeholder="Ej. DEMO-1" /></label>
      <label><span id="pedidos-periodo">Periodo</span><select name="periodo" aria-labelledby="pedidos-periodo" defaultValue={periodo}>
        <option value="">Todo el historial</option><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option>
      </select></label>
      <label><span id="pedidos-estado">Estado</span><select name="estado" aria-labelledby="pedidos-estado" defaultValue={filtro}>
        <option value="">Todos</option><option value="devoluciones">Devoluciones solicitadas</option>
      </select></label>
      <button className="btn btn-primary" type="submit"><Search size={17} aria-hidden="true" /> Buscar</button>
    </form>
    <div className="pedidos-resultados">
      <p role="status">{visibles.length} {visibles.length === 1 ? 'pedido' : 'pedidos'}</p>
      {sufijo && <button className="btn btn-outline" type="button" onClick={() => cambiarParametros({})}>Limpiar filtros</button>}
    </div>
    {!visibles.length && <p className="pedidos-sin-resultados">No hay pedidos que coincidan con los filtros.</p>}
    <ul className="pedidos-lista">
      {visibles.map(pedido => <li className="pedido-tarjeta" key={pedido.id}>
        <div><EstadoPedido pedido={pedido} /><h3>Pedido {pedido.referencia}</h3>
          <time dateTime={pedido.creadoEn}>{fecha.format(new Date(pedido.creadoEn))}</time></div>
        <ul className="pedido-miniaturas" aria-label="Artículos del pedido">
          {pedido.articulos.slice(0, 3).map(articulo => <li key={articulo.id} title={articulo.nombre}>
            <FotoArticulo articulo={articulo} /><span className="pedido-solo-lector">{articulo.nombre}</span>
          </li>)}
          {pedido.articulos.length > 3 && <li className="pedido-mas" aria-label={`${pedido.articulos.length - 3} productos más`}>+{pedido.articulos.length - 3}</li>}
        </ul>
        <div className="pedido-tarjeta-total"><strong>{formatPrice(pedido.total)}</strong>
          <Link className="btn btn-outline" to={`${historial}/${pedido.id}${sufijo}`} aria-label={`Ver detalle del pedido ${pedido.referencia}`}>
            Ver detalle <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </li>)}
    </ul>
  </div>;
}

function DetallePedido({ pedido, sufijo, solicitar, ocupado, error }) {
  const direccion = pedido.direccionEnvio;
  const subtotal = pedido.articulos.reduce((total, articulo) => total + articulo.precioCentavos * articulo.cantidad, 0);
  const ahorro = pedido.articulos.reduce((total, articulo) => total +
    Math.max(0, (articulo.precioAnteriorCentavos ?? articulo.precioCentavos) - articulo.precioCentavos) * articulo.cantidad, 0);
  const envio = Math.round(pedido.total * 100) - subtotal;
  return <div className="pedido-detalle">
    <Link className="pedido-volver section-link" to={historial + sufijo}><ArrowLeft size={17} aria-hidden="true" /> Volver al historial</Link>
    <header className="pedido-detalle-cabecera">
      <div><EstadoPedido pedido={pedido} /><h2>Pedido {pedido.referencia}</h2>
        <time dateTime={pedido.creadoEn}>{fecha.format(new Date(pedido.creadoEn))}</time></div>
      {pedido.devolucionSolicitadaEn ? (
        <p role="status">Solicitud registrada el {fecha.format(new Date(pedido.devolucionSolicitadaEn))}.</p>
      ) : <button className="btn btn-outline" type="button" onClick={solicitar} disabled={ocupado}>
        <RotateCcw size={17} aria-hidden="true" />{ocupado ? 'Enviando solicitud…' : 'Solicitar devolución'}
      </button>}
      {error && <p role="alert">{error}</p>}
    </header>
    <div className="pedido-detalle-columnas">
      <section className="pedido-bloque pedido-bloque-articulos">
        <h3>Artículos del pedido</h3>
        <ul className="pedido-lineas">{pedido.articulos.map(articulo => <li key={articulo.id}>
          <FotoArticulo articulo={articulo} />
          <div><Link className="section-link" to={`/producto/${articulo.id}`}>{articulo.nombre}</Link>
            <p>{articulo.cantidad} × {formatPrice(articulo.precioCentavos / 100)}</p></div>
          <strong>{formatPrice(articulo.precioCentavos * articulo.cantidad / 100)}</strong>
        </li>)}</ul>
      </section>
      <section className="pedido-bloque pedido-resumen">
        <h3>Resumen del pedido</h3>
        <dl><div><dt>Subtotal productos</dt><dd>{formatPrice((subtotal + ahorro) / 100)}</dd></div>
          {ahorro > 0 && <div><dt>Descuentos aplicados</dt><dd>−{formatPrice(ahorro / 100)}</dd></div>}
          <div><dt>Envío</dt><dd>{formatPrice(envio / 100)}</dd></div>
          <div className="pedido-resumen-total"><dt>Total con impuestos</dt><dd>{formatPrice(pedido.total)}</dd></div></dl>
      </section>
      <section className="pedido-bloque pedido-datos">
        <h3><Truck size={19} aria-hidden="true" /> Envío</h3>
        <p>{entregas[pedido.entrega] ?? 'Modalidad no disponible'}</p>
        {direccion && <address><strong>{direccion.recipient}</strong><br />{direccion.addressLine1}
          {direccion.addressLine2 && <><br />{direccion.addressLine2}</>}<br />
          {[direccion.postalCode, direccion.city, direccion.region, direccion.country].filter(Boolean).join(' · ')}</address>}
      </section>
      <section className="pedido-bloque pedido-datos">
        <h3><CreditCard size={19} aria-hidden="true" /> Pago</h3>
        <p>{pagos[pedido.pago] ?? 'Método no disponible'}</p><p>Este pedido no generó ningún cargo.</p>
      </section>
    </div>
  </div>;
}

export default function PedidosPerfil({ pedidoId, onSessionChange }) {
  const [parametros, cambiarParametros] = useSearchParams();
  const [datos, actualizar] = useState();
  const [error, marcarError] = useState(null);
  const [errorDevolucion, marcarErrorDevolucion] = useState('');
  const [ocupado, marcarOcupado] = useState(false);
  const [intento, aumentarIntento] = useState(0);
  const consulta = parametros.toString();
  const sufijo = consulta ? `?${consulta}` : '';
  useEffect(() => {
    const controlador = new AbortController();
    marcarError(null);
    requestAuthJson(pedidoId ? `pedidos/${pedidoId}` : 'pedidos', undefined, controlador.signal).then(actualizar).catch(fallo => {
      if (controlador.signal.aborted) return;
      if (fallo.status === 401) onSessionChange(null);
      else marcarError(fallo);
    });
    return () => controlador.abort();
  }, [pedidoId, onSessionChange, intento]);

  async function solicitar() {
    marcarOcupado(true);
    marcarErrorDevolucion('');
    try {
      const { pedido } = await requestAuthJson(`pedidos/${pedidoId}/devolucion`, {});
      actualizar(anterior => ({ pedido: { ...anterior.pedido, ...pedido } }));
    } catch (fallo) {
      if (fallo.status === 401) onSessionChange(null);
      else marcarErrorDevolucion(fallo.message);
    } finally { marcarOcupado(false); }
  }

  if (error) return <div><p role="alert">{error.message}</p>
    {error.status !== 404 && <button className="btn btn-outline" type="button" onClick={() => aumentarIntento(intento + 1)}>Reintentar</button>}
    {pedidoId && <Link className="pedido-volver section-link" to={historial + sufijo}>Volver al historial</Link>}</div>;
  if (!datos) return <p role="status">{pedidoId ? 'Cargando pedido…' : 'Cargando pedidos…'}</p>;
  return pedidoId ? <DetallePedido pedido={datos.pedido} sufijo={sufijo} solicitar={solicitar} ocupado={ocupado} error={errorDevolucion} /> :
    <HistorialPedidos pedidos={datos.pedidos} parametros={parametros} cambiarParametros={cambiarParametros} sufijo={sufijo} />;
}
