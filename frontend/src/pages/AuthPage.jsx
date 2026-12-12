import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { requestAuth } from '../services/authService';
import PasswordRecoveryForm from './PasswordRecoveryForm';
import PrivacyNotice from '../components/common/PrivacyNotice';
import MarcaBitUno from '../components/layout/MarcaBitUno';
import './AuthPage.css';

export default function AuthPage({ user, onSessionChange }) {
  const { hash, state: estado } = useLocation();
  const destino = estado?.volverAlCarrito ? '/carrito' : '/perfil';
  const navigate = useNavigate();
  const token = new URLSearchParams(hash.slice(1)).get('token');
  const recovering = hash === '#recuperar';
  const [mode, setMode] = useState('login');
  const [notice, setNotice] = useState('');

  function finishReset() {
    onSessionChange(null);
    selectMode('login');
    setNotice('Contraseña actualizada. Ya puedes iniciar sesión.');
    navigate('/acceso', { replace: true });
  }

  function leaveRecovery() {
    if (recovering && user) {
      navigate(destino, { replace: true });
      return;
    }
    selectMode(token ? 'forgot' : 'login');
    if (token || recovering) navigate('/acceso', { replace: true });
  }
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function selectMode(nextMode) {
    setMode(nextMode);
    setNotice('');
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = values.get('password');
    if (mode === 'register' && password !== values.get('passwordConfirmation')) {
      setFormError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const account = await requestAuth(mode, {
        name: values.get('name'),
        email: values.get('email'),
        password,
        remember: values.get('remember') === 'on',
      });
      form.reset();
      onSessionChange(account);
      navigate(destino, { replace: true });
    } catch (error) {
      setFormError(error.message || 'No se pudo iniciar la sesión.');
    } finally {
      setSubmitting(false);
    }
  }

  if (user && !token && !recovering && mode !== 'forgot') return <Navigate to={destino} replace />;

  return (
    <div className="auth-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Acceso de clientes</span>
        </nav>

        <div className="auth-shell">
          <aside className="auth-info-panel" aria-label="Tu cuenta en BitUno">
            <ul className="auth-benefits">
              <li>
                <User size={48} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <h2>Un acceso para tu cuenta</h2>
                  <p>Regístrate con tu correo y vuelve a entrar cuando lo necesites.</p>
                </div>
              </li>
              <li>
                <ShieldCheck size={48} strokeWidth={1.5} aria-hidden="true" />
                <div>
                  <h2>Tu sesión, a tu medida</h2>
                  <p>Puedes mantenerla abierta en tu equipo o cerrarla desde tu cuenta.</p>
                </div>
              </li>
            </ul>
          </aside>

          <div className="auth-form-card">
            <MarcaBitUno className="auth-logo" />
            {token || recovering || mode === 'forgot' ? (
              <PasswordRecoveryForm key={token || 'forgot'} token={token} onBack={leaveRecovery} onReset={finishReset} />
            ) : user === undefined ? (
              <p role="status">Comprobando sesión…</p>
            ) : (
              <>
                <div className="auth-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`}
                    disabled={submitting} onClick={() => selectMode('login')}
                  >
                    <User size={16} />
                    <span>Iniciar sesión</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`}
                    disabled={submitting} onClick={() => selectMode('register')}
                  >
                    <UserPlus size={16} />
                    <span>Crear cuenta</span>
                  </button>
                </div>

                <form className="auth-form" key={mode} onSubmit={handleSubmit}>
                  {mode === 'register' && (
                    <label className="auth-field">
                      <span>Nombre completo</span>
                      <div className="auth-input-wrap">
                        <User size={17} />
                        <input name="name" type="text" placeholder="Tu nombre" required minLength={2} maxLength={120} autoComplete="name" />
                      </div>
                    </label>
                  )}

                  <label className="auth-field">
                    <span>Correo electrónico</span>
                    <div className="auth-input-wrap">
                      <Mail size={17} />
                      <input name="email" type="email" placeholder="nombre@correo.es" required maxLength={254} autoComplete="email" />
                    </div>
                  </label>

                  <label className="auth-field">
                    <span>Contraseña</span>
                    <div className="auth-input-wrap">
                      <Lock size={17} />
                      <input name="password" type="password" placeholder="••••••••" required minLength={8} maxLength={64} autoComplete={mode === "login" ? "current-password" : "new-password"} />
                    </div>
                  </label>

                  {mode === 'register' && (
                    <label className="auth-field">
                      <span>Repetir contraseña</span>
                      <div className="auth-input-wrap">
                        <Lock size={17} />
                        <input name="passwordConfirmation" type="password" placeholder="••••••••" required minLength={8} maxLength={64} autoComplete="new-password" />
                      </div>
                    </label>
                  )}

                  <div className="auth-options-row">
                    {mode === 'login' && (
                    <label className="auth-check">
                      <input type="checkbox" name="remember" />
                      <span>Recordar sesión en este equipo durante 30 días</span>
                    </label>
                    )}
                    {mode === 'login' && (
                      <button
                        type="button"
                        className="auth-forgot-btn"
                        onClick={() => selectMode('forgot')} disabled={submitting}
                      >
                        ¿Olvidaste la clave?
                      </button>
                    )}
                  </div>

                  <PrivacyNotice>
                    {mode === 'register' ? 'Usamos estos datos para crear tu cuenta y enviarte correos de servicio.' : 'Usamos tus datos para verificar el acceso y mantener tu sesión.'}
                  </PrivacyNotice>
                  {notice && <p role="status">{notice}</p>}
                  {formError && <p role="alert" className="filter-error">{formError}</p>}
                  <button type="submit" className="btn btn-primary auth-submit-btn" disabled={submitting}>
                    {submitting ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Registrarme'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

