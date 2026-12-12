import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useParams } from 'react-router-dom';
import { ChevronRight, CircleHelp, CreditCard, Eye, EyeOff, LogOut, Package, Truck, User } from 'lucide-react';
import { requestAuthJson } from '../services/authService';
import PreferenciaPago from './PreferenciaPago';
import PrivacyNotice from '../components/common/PrivacyNotice';
import PreguntasFrecuentes from '../components/common/PreguntasFrecuentes';
import { guardarTarjetaDePrueba } from '../utils/tarjetasDePrueba';
import DireccionesPerfil from './DireccionesPerfil';
import PedidosPerfil from './PedidosPerfil';
import './ProfilePage.css';

const sections = [
  ['pedidos', 'Pedidos', Package, 'Pedidos y devoluciones'],
  ['mi-cuenta', 'Mi cuenta', User, 'Datos de mi cuenta'],
  ['pago', 'Pago', CreditCard, 'Métodos de pago'],
  ['envio', 'Envío', Truck],
  ['ayuda', 'Ayuda', CircleHelp, 'Preguntas frecuentes'],
];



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

export default function ProfilePage({ user, onSessionChange, alEliminarCuenta }) {
  const { section: segmento, pedidoId } = useParams();
  const dialogoEliminar = useRef(null);
  const section = pedidoId ? 'pedidos' : segmento;
  const activeSection = sections.find(([id]) => id === section);
  const [direcciones, actualizarDirecciones] = useState();

  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const [feedback, setFeedback] = useState({});
  const [versionCuenta, actualizarVersionCuenta] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    if (!userId || section !== 'envio') return;
    const controller = new AbortController();
    setLoadError('');
    requestAuthJson('profile', undefined, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      actualizarDirecciones(result.direcciones);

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
  if (!activeSection) return <Navigate to="/perfil/pedidos" replace />;

  const [, titulo, IconoSeccion, encabezado = titulo] = activeSection;

  return (
    <div className="container profile-page">
      <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link to="/">Inicio</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to="/perfil">Mi perfil</Link>
        <ChevronRight size={14} aria-hidden="true" />
        {pedidoId ? <>
          <Link to="/perfil/pedidos">{titulo}</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Detalle del pedido</span>
        </> : <span aria-current="page">{titulo}</span>}
      </nav>
      <header className="profile-header">
        <div className="profile-identity">
          <span className="profile-avatar"><User size={29} aria-hidden="true" /></span>
          <div><h1>Mi perfil</h1><p>Hola, {user.name}</p></div>
        </div>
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
              <span className="profile-nav-icon"><Icon size={18} aria-hidden="true" /></span>
              <span>{title}</span>
              <ChevronRight className="profile-nav-arrow" size={15} aria-hidden="true" />
            </NavLink>
          ))}
        </nav>
        <section className="profile-card" aria-label={pedidoId ? 'Detalle del pedido' : undefined}
          aria-labelledby={pedidoId ? undefined : 'perfil-seccion-titulo'}>
          {!pedidoId && <header className="profile-card-header">
            <span className="profile-section-icon"><IconoSeccion size={23} aria-hidden="true" /></span>
            <h2 id="perfil-seccion-titulo">{encabezado}</h2>
          </header>}
          {section === 'pedidos' && <PedidosPerfil key={pedidoId ?? 'historial'} pedidoId={pedidoId} onSessionChange={onSessionChange} />}
          {section === 'mi-cuenta' && <div id="mi-cuenta">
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
            <section className="cuenta-eliminar" aria-labelledby="cuenta-eliminar-titulo">
              <h3 id="cuenta-eliminar-titulo">Eliminar cuenta</h3>
              <p>Perderás el acceso y se eliminarán tus datos de cuenta, las direcciones guardadas y las reseñas.</p>
              <button type="button" className="btn btn-outline cuenta-eliminar-accion" disabled={Boolean(busy)}
                onClick={() => dialogoEliminar.current.showModal()}>Eliminar mi cuenta</button>
              <dialog ref={dialogoEliminar} className="cuenta-dialogo" aria-labelledby="cuenta-confirmar-titulo"
                aria-describedby="cuenta-confirmar-aviso"
                onCancel={evento => { if (busy === 'eliminar') evento.preventDefault(); }}
                onClose={evento => {
                  evento.currentTarget.querySelector('form').reset();
                  setFeedback(previous => ({ ...previous, eliminar: null }));
                }}>
                <h3 id="cuenta-confirmar-titulo">¿Quieres eliminar tu cuenta?</h3>
                <p id="cuenta-confirmar-aviso">Esta acción es definitiva. Los datos de los pedidos ya registrados se conservan en el historial de gestión.</p>
                <form onSubmit={submit('eliminar', 'profile/account/eliminar', '', () => {
                  guardarTarjetaDePrueba(user, '');
                  alEliminarCuenta();
                })}>
                  <label className="cuenta-campo">Contraseña actual
                    <input type="password" name="contrasenaActual" autoComplete="current-password"
                      required minLength={8} maxLength={64} disabled={busy === 'eliminar'} />
                  </label>
                  {messageFor('eliminar')}
                  <div className="cuenta-dialogo-acciones">
                    <button type="button" className="btn btn-outline" disabled={busy === 'eliminar'}
                      onClick={() => dialogoEliminar.current.close()}>Cancelar</button>
                    <button type="submit" className="btn cuenta-eliminar-confirmar" disabled={busy === 'eliminar'}>
                      {busy === 'eliminar' ? 'Eliminando…' : 'Confirmar eliminación'}
                    </button>
                  </div>
                </form>
              </dialog>
            </section>
          </div>}
          {section === 'pago' && <div id="pago">
            <PreferenciaPago usuario={user} />
          </div>}
          {section === 'envio' && <div id="envio">
            {loadError ? errorDeCarga() : direcciones === undefined ? (
              <p role="status">Cargando direcciones…</p>
            ) : <DireccionesPerfil direcciones={direcciones} alActualizar={cambiarDireccion}
              alVencerSesion={() => onSessionChange(null)} />}
          </div>}
          {section === 'ayuda' && <PreguntasFrecuentes subsecciones />}
        </section>
      </div>
    </div>
  );
}
