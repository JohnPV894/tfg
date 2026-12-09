import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { ChevronRight, CircleHelp, CreditCard, Eye, EyeOff, LogOut, Package, Truck, User } from 'lucide-react';
import { requestAuthJson } from '../services/authService';
import PaymentSimulation from './PaymentSimulation';
import PrivacyNotice from '../components/common/PrivacyNotice';
import DireccionesPerfil from './DireccionesPerfil';
import { formatPrice } from '../utils/formatters';
import './ProfilePage.css';

const sections = [
  ['pedidos', 'Pedidos y devoluciones', Package],
  ['mi-cuenta', 'Mi cuenta', User],
  ['pago', 'Pago', CreditCard],
  ['envio', 'Envío', Truck],
  ['ayuda', '¿Necesitas ayuda?', CircleHelp],
];

const formatoFecha = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });

function CampoContrasena({ nombre, etiqueta, actual = false }) {
  const [visible, cambiarVisibilidad] = useState(false);
  const ayuda = actual ? undefined : `${nombre}-ayuda`;
  const Icono = visible ? EyeOff : Eye;

  return (
    <div className="cuenta-campo">
      <label htmlFor={nombre}>{etiqueta}</label>
      <div className="cuenta-contrasena">
        <input id={nombre} name={nombre} type={visible ? 'text' : 'password'}
          autoComplete={actual ? 'current-password' : 'new-password'}
          spellCheck={false} autoCapitalize="none" aria-describedby={ayuda} />
        <button type="button" onClick={() => cambiarVisibilidad(!visible)}
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${etiqueta.toLowerCase()}`}>
          <Icono size={18} aria-hidden="true" />
        </button>
      </div>
      {ayuda && <small id={ayuda}>Entre 8 y 64 caracteres.</small>}
    </div>
  );
}

export default function ProfilePage({ user, onSessionChange }) {
  const { section } = useParams();
  const activeSection = sections.find(([id]) => id === section);
  const [direcciones, actualizarDirecciones] = useState();
  const [pedidos, actualizarPedidos] = useState();
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState({});
  const [versionCuenta, actualizarVersionCuenta] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId || (section !== 'envio' && section !== 'pedidos')) return;
    const controller = new AbortController();
    setLoadError('');
    requestAuthJson(section === 'envio' ? 'profile' : 'pedidos', undefined, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      if (section === 'envio') actualizarDirecciones(result.direcciones);
      else actualizarPedidos(result.pedidos);
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (error.status === 401) onSessionChange(null);
      else setLoadError(error.message);
    });
    return () => controller.abort();
  }, [userId, onSessionChange, attempt, section]);

  function submit(section, endpoint, message, apply) {
    return async event => {
      event?.preventDefault();
      const body = event ? Object.fromEntries(new FormData(event.currentTarget)) : {};
      setBusy(section);
      setFeedback(previous => ({ ...previous, [section]: null }));
      try {
        const result = await requestAuthJson(endpoint, body);
        apply(result);
        setFeedback(previous => ({ ...previous, [section]: { message } }));
      } catch (error) {
        if (error.status === 401) onSessionChange(null);
        else setFeedback(previous => ({ ...previous, [section]: { error: true, message: error.message } }));
      } finally {
        setBusy('');
      }
    };
  }

  function messageFor(section) {
    const status = feedback[section];
    return status?.message && <p role={status.error ? 'alert' : 'status'}>{status.message}</p>;
  }

  function cambiarDireccion(campo, direccion) {
    actualizarDirecciones(anteriores => ({ ...anteriores, [campo]: direccion }));
  }

  function errorDeCarga() {
    return <div role="alert">
      <p>{loadError}</p>
      <button type="button" className="btn btn-outline" onClick={() => setAttempt(valor => valor + 1)}>Reintentar</button>
    </div>;
  }

  if (user === null) return <Navigate to="/acceso" replace />;
  if (user === undefined) return <p className="container profile-page" role="status">Comprobando sesión…</p>;
  if (section && !activeSection) return <Navigate to="/perfil" replace />;

  return (
    <div className="container profile-page">
      <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link to="/">Inicio</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {activeSection ? (
          <>
            <Link to="/perfil">Mi perfil</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{activeSection[1]}</span>
          </>
        ) : <span aria-current="page">Mi perfil</span>}
      </nav>
      <header className="profile-header">
        <div><h1>Mi perfil</h1><p>Hola, {user.name}</p></div>
        <button type="button" className="btn btn-outline" disabled={Boolean(busy)}
          onClick={() => submit('logout', 'logout', '', () => onSessionChange(null))()}>
          <LogOut size={17} aria-hidden="true" />{busy === 'logout' ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      </header>
      {messageFor('logout')}
      <div className="profile-layout">
        <nav className="profile-nav" aria-label="Secciones del perfil">
          {sections.map(([id, title, Icon]) => (
            <NavLink key={id} to={`/perfil/${id}`}>
              <Icon size={18} aria-hidden="true" />{title}
            </NavLink>
          ))}
        </nav>
        {activeSection && <div className="profile-sections">
          {section === 'pedidos' && <section id="pedidos" className="profile-card">
            <h2>Pedidos y devoluciones</h2>
            {loadError ? errorDeCarga() : pedidos === undefined ? (
              <p role="status">Cargando pedidos…</p>
            ) : pedidos.length === 0 ? (
              <>
                <p>Aún no tienes pedidos.</p>
                <Link to="/carrito" className="section-link">Ver mi carrito</Link>
              </>
            ) : (
              <ul className="perfil-pedidos">
                {pedidos.map(pedido => {
                  const clave = `devolucion-${pedido.id}`;
                  return <li key={pedido.id} className="perfil-pedido">
                    <h3>Pedido simulado {pedido.referencia}</h3>
                    <p><time dateTime={pedido.creadoEn}>{formatoFecha.format(new Date(pedido.creadoEn))}</time>
                      {' · '}Total {formatPrice(pedido.total)}</p>
                    <ul>
                      {pedido.articulos.map(({ id, cantidad, nombre }) => <li key={id}>{cantidad} × {nombre}</li>)}
                    </ul>
                    {pedido.devolucionSolicitadaEn ? (
                      <p role="status">Devolución simulada solicitada el {formatoFecha.format(new Date(pedido.devolucionSolicitadaEn))}.</p>
                    ) : (
                      <button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={() =>
                        submit(clave, `pedidos/${pedido.id}/devolucion`, '', resultado => {
                          actualizarPedidos(anteriores => anteriores.map(anterior =>
                            anterior.id === pedido.id ? resultado.pedido : anterior));
                        })()
                      }>{busy === clave ? 'Enviando solicitud…' : 'Solicitar devolución'}</button>
                    )}
                    {messageFor(clave)}
                  </li>;
                })}
              </ul>
            )}
          </section>}
          {section === 'mi-cuenta' && <section id="mi-cuenta" className="profile-card">
            <h2>Datos de mi cuenta</h2>
            <form key={versionCuenta} onSubmit={submit('account', 'profile/account', 'Cambios guardados.', resultado => {
              onSessionChange(resultado.user);
              actualizarVersionCuenta(version => version + 1);
            })}>
              <fieldset disabled={Boolean(busy)} className="profile-inputs cuenta-datos" aria-label="Datos de mi cuenta">
                <label>Nombre de usuario
                  <input name="name" autoComplete="name" defaultValue={user.name} required minLength={2} maxLength={120} />
                </label>
                <label>Correo de acceso
                  <input name="email" type="email" autoComplete="username" value={user.email} readOnly />
                </label>
                <div className="cuenta-campo">
                  <label htmlFor="cuenta-nacimiento">Fecha de nacimiento</label>
                  <small id="cuenta-nacimiento-ayuda">Agregar tu fecha de nacimiento es opcional.</small>
                  <input id="cuenta-nacimiento" name="fechaNacimiento" type="date" autoComplete="bday"
                    defaultValue={user.fechaNacimiento ?? ''} max={new Date().toISOString().slice(0, 10)}
                    aria-describedby="cuenta-nacimiento-ayuda" />
                </div>
                <PrivacyNotice>Usamos tu nombre para identificar tu cuenta. Tu fecha de nacimiento es privada.</PrivacyNotice>
              </fieldset>
              <fieldset disabled={Boolean(busy)} className="profile-inputs cuenta-contrasenas">
                <legend>Contraseña</legend>
                <CampoContrasena nombre="contrasenaActual" etiqueta="Contraseña actual" actual />
                <CampoContrasena nombre="contrasenaNueva" etiqueta="Nueva contraseña" />
                <CampoContrasena nombre="confirmarContrasena" etiqueta="Repetir contraseña" />
              </fieldset>
              <button type="submit" className="btn btn-primary cuenta-guardar" disabled={Boolean(busy)}>
                {busy === 'account' ? 'Guardando…' : 'Guardar'}
              </button>
            </form>
            {messageFor('account')}
          </section>}
          {section === 'pago' && <section id="pago" className="profile-card">
            <h2>Pago</h2>
            <PaymentSimulation usuario={user} />
          </section>}
          {section === 'envio' && <section id="envio" className="profile-card">
            <h2>Envío</h2>
            {loadError ? errorDeCarga() : direcciones === undefined ? (
              <p role="status">Cargando direcciones…</p>
            ) : <DireccionesPerfil direcciones={direcciones} alActualizar={cambiarDireccion}
              alVencerSesion={() => onSessionChange(null)} />}
          </section>}
          {section === 'ayuda' && <section id="ayuda" className="profile-card">
            <h2>¿Necesitas ayuda?</h2>
            <details>
              <summary>¿Cómo cambio mi contraseña?</summary>
              <p>Puedes cambiarla desde <Link to="/perfil/mi-cuenta" className="section-link">Mi cuenta</Link>.
                Si la olvidaste, solicita un enlace de recuperación.</p>
              <Link to="/acceso#recuperar" className="section-link">Recuperar contraseña</Link>
            </details>
            <details>
              <summary>¿Dónde están mis favoritos y mi carrito?</summary>
              <p>Se guardan en el navegador en el que los añadiste.</p>
              <div className="profile-actions"><Link to="/favoritos" className="section-link">Ver favoritos</Link><Link to="/carrito" className="section-link">Ver carrito</Link></div>
            </details>
          </section>}
        </div>}
      </div>
    </div>
  );
}
