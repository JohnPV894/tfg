import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Check, ChevronRight, CircuitBoard, Cpu, HardDrive, Info, MemoryStick, PcCase, Plus, ShoppingCart, Trash2, Zap } from 'lucide-react';
import { ErrorState, LoadingState } from '../components/common/StatusFeedback';
import { availableUnits, useSavedCatalog, useSavedProducts } from '../services/SavedProducts';
import { agruparPiezas, conflictoPC, detalleComponente, piezasPC, piezasPropias } from '../utils/configuradorPC';
import { formatPrice } from '../utils/formatters';
import './ConfiguradorPage.css';

const iconos = {
  procesador: Cpu, placa: CircuitBoard, memoria: MemoryStick, grafica: CircuitBoard,
  disco: HardDrive, fuente: Zap, caja: PcCase,
};

function precioOferta(producto) {
  return producto.oldPrice > producto.price ? 'config-precio--oferta' : undefined;
}

function Miniatura({ producto }) {
  return <img className="config-miniatura" src={producto.image} alt="" loading="lazy"
    onError={event => {
      const imagen = event.currentTarget;
      if (!imagen.src.endsWith('/images/products/unavailable.svg')) imagen.src = '/images/products/unavailable.svg';
    }} />;
}

export default function ConfiguradorPage() {
  const { products, error, retry } = useSavedCatalog(true);
  const grupos = useMemo(() => agruparPiezas(products?.values() ?? []), [products]);
  const { cart, agregarConfiguracion } = useSavedProducts();
  const [indice, cambiarPaso] = useState(0);
  const [seleccion, actualizarSeleccion] = useState({});
  const [estado, actualizarEstado] = useState(null);
  const encabezado = useRef(null);

  const paso = piezasPC[indice];
  const elegida = seleccion[paso.clave];
  const seleccionadas = Object.values(seleccion).filter(Boolean);
  const comprables = seleccionadas.map(pieza => pieza.producto).filter(Boolean);
  const total = comprables.reduce((suma, p) => suma + Math.round(p.price * 100), 0) / 100;
  const sinStock = comprables.find(p => (cart[p.id] ?? 0) >= availableUnits(p));
  const Icono = iconos[paso.clave];
  const opciones = grupos[paso.clave].map(pieza => {
    const conflicto = conflictoPC({ ...seleccion, [paso.clave]: pieza });
    const stock = availableUnits(pieza.producto);
    const motivo = conflicto || (!stock ? 'Agotado' :
      (cart[pieza.producto.id] ?? 0) >= stock ? 'Todas las unidades disponibles están en tu carrito' : '');
    return { pieza, motivo };
  });

  function elegir(clave, pieza) {
    actualizarSeleccion(actual => ({ ...actual, [clave]: pieza }));
    actualizarEstado(null);
  }

  function editarPaso(nuevoIndice) {
    cambiarPaso(nuevoIndice);
    encabezado.current?.focus();
  }

  function enviarAlCarrito() {
    const productoSinStock = agregarConfiguracion(comprables);
    actualizarEstado(productoSinStock
      ? { error: `Revisa el stock de ${productoSinStock}.` }
      : { cantidad: comprables.length });
  }

  return (
    <div className="config-pc container">
      <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link to="/">Inicio</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">Configurador de PC</span>
      </nav>

      <header className="config-intro">
        <div>
          <h1>Configura tu PC</h1>
          <p>Elige tus componentes, revisa la compatibilidad básica y añade las piezas que necesitas al carrito.</p>
        </div>
        <a href="#config-resumen" className="config-ver-resumen">Ver resumen <ArrowDown size={16} aria-hidden="true" /></a>
      </header>

      {error ? <ErrorState message={error} onRetry={retry} /> : !products ? <LoadingState /> : (
        <div className="config-layout">
          <div className="config-editor">
            <nav className="config-pasos" aria-label="Componentes del PC">
              <ol>
                {piezasPC.map(({ clave, nombre }, i) => {
                  const IconoPaso = seleccion[clave] ? Check : iconos[clave];
                  return (
                    <li key={clave}>
                      <button type="button" aria-current={i === indice ? 'step' : undefined} onClick={() => cambiarPaso(i)}>
                        <IconoPaso size={18} aria-hidden="true" />
                        {nombre}
                        {seleccion[clave] && <span className="sr-only">, seleccionado</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <section className="config-panel" aria-labelledby="config-pieza-titulo">
              <div className="config-panel__titulo">
                <span className="config-panel__icono"><Icono size={22} aria-hidden="true" /></span>
                <div>
                  <h2 id="config-pieza-titulo" ref={encabezado} tabIndex={-1}>{paso.nombre}</h2>
                  <p>{opciones.length} {opciones.length === 1 ? 'opción en el catálogo' : 'opciones en el catálogo'}</p>
                </div>
              </div>

              {!opciones.some(({ motivo }) => !motivo) && (
                <p className="config-aviso">
                  {opciones.length ? 'Ninguna de las opciones listadas se puede añadir con la selección actual.' : 'Todavía no hay opciones en el catálogo para esta pieza.'}
                  {paso.propia && ' Si ya tienes esta pieza, puedes indicarlo abajo.'}
                </p>
              )}

              {!!opciones.length && (
                <ul className="config-opciones">
                  {opciones.map(({ pieza, motivo }) => {
                    const { producto, nombre } = pieza;
                    const marcada = elegida?.producto?.id === producto.id;
                    return (
                      <li key={producto.id}>
                        <button type="button" className="config-opcion" aria-pressed={marcada} disabled={Boolean(motivo)}
                          onClick={() => elegir(paso.clave, marcada ? undefined : pieza)}>
                          <Miniatura producto={producto} />
                          <span className="config-opcion__nombre">
                            <strong>{nombre}</strong>
                            <small>{motivo || detalleComponente(pieza) || producto.brand}</small>
                          </span>
                          <strong className={precioOferta(producto)}>{formatPrice(producto.price)}</strong>
                          <span className="config-opcion__accion" aria-hidden="true">{marcada ? <Check size={17} /> : <Plus size={17} />}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {paso.propia && (
                <div className="config-propia">
                  <label htmlFor="config-pieza-propia">Ya tengo {paso.clave === 'placa' ? 'esta pieza' : 'este componente'}</label>
                  <select id="config-pieza-propia" value={elegida?.propia ?? ''}
                    onChange={event => {
                      const valor = event.target.value;
                      const pieza = piezasPropias[paso.clave][valor];
                      if (pieza) elegir(paso.clave, { ...pieza, propia: valor });
                      else if (elegida?.propia !== undefined) elegir(paso.clave, undefined);
                    }}>
                    <option value="">Elegir características</option>
                    {piezasPropias[paso.clave].map((pieza, i) => {
                      const motivo = conflictoPC({ ...seleccion, [paso.clave]: pieza });
                      return <option key={pieza.nombre} value={i} disabled={Boolean(motivo)}>
                        {pieza.nombre}{motivo ? ' (incompatible)' : ''}
                      </option>;
                    })}
                  </select>
                </div>
              )}

              <div className="config-panel__pie">
                <span aria-live="polite">{elegida ? 'Pieza seleccionada' : 'Puedes continuar sin elegir esta pieza.'}</span>
                {indice < piezasPC.length - 1
                  ? <button type="button" className="btn btn-outline" onClick={() => editarPaso(indice + 1)}>
                    Siguiente pieza <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  : <a className="btn btn-outline" href="#config-resumen">Revisar resumen <ArrowDown size={16} aria-hidden="true" /></a>}
              </div>
            </section>
          </div>

          <aside className="config-resumen" id="config-resumen" aria-labelledby="config-resumen-titulo">
            <div className="config-resumen__encabezado">
              <h2 id="config-resumen-titulo">Tu configuración</h2>
              <p>{seleccionadas.length} de {piezasPC.length} tipos de componentes seleccionados</p>
              <progress max={piezasPC.length} value={seleccionadas.length} aria-label="Componentes seleccionados" />
            </div>

            <ul className="config-seleccion">
              {piezasPC.map(({ clave, nombre }, i) => {
                const pieza = seleccion[clave];
                return (
                  <li key={clave}>
                    <button className="config-seleccion__editar" type="button" onClick={() => editarPaso(i)}>
                      <span>{nombre}</span>
                      <small>{pieza?.nombre ?? 'Elegir componente'}</small>
                    </button>
                    {pieza && <button className="config-seleccion__quitar" type="button" aria-label={`Quitar ${nombre.toLowerCase()}`}
                      onClick={() => elegir(clave, undefined)}><Trash2 size={16} /></button>}
                  </li>
                );
              })}
            </ul>

            <div className="config-total">
              <span>Total de las piezas de la tienda</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            {sinStock && !estado?.cantidad && <p className="config-error" role="status">No quedan unidades adicionales de {sinStock.name}.</p>}
            {estado?.error && <p className="config-error" role="alert">{estado.error}</p>}
            {estado?.cantidad ? (
              <>
                <p className="config-confirmacion" role="status"><Check size={17} /> Selección añadida al carrito</p>
                <Link to="/carrito" className="btn btn-primary config-carrito">Ver carrito <ArrowRight size={17} aria-hidden="true" /></Link>
              </>
            ) : (
              <button type="button" className="btn btn-primary config-carrito" disabled={!comprables.length || Boolean(sinStock)}
                onClick={enviarAlCarrito}>
                <ShoppingCart size={18} aria-hidden="true" /> Añadir selección al carrito
              </button>
            )}
            <p className="config-compatibilidad">
              <Info size={17} aria-hidden="true" />
              <span>Comprobamos socket, tipo de RAM, formato y potencia cuando hay datos. Antes de montar, revisa refrigeración, BIOS, conectores y espacio con las fichas del fabricante.</span>
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
