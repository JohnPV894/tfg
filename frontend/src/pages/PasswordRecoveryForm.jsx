import { useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { requestAuth } from '../services/authService';
import PrivacyNotice from '../components/common/PrivacyNotice';

export default function PasswordRecoveryForm({ token, onBack, onReset }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const password = values.get('password');
    setError('');
    if (token && password !== values.get('passwordConfirmation')) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      if (token) {
        await requestAuth('reset-password', { token, password });
        onReset();
      } else {
        await requestAuth('forgot-password', { email: values.get('email') });
        setSent(true);
      }
    } catch (error) {
      setError(error.message || 'No se pudo completar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <h1>{token ? 'Cambia tu contraseña' : 'Recupera tu contraseña'}</h1>
      {sent ? (
        <p role="status">Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña.</p>
      ) : token ? (
        <>
          <label className="auth-field">
            <span>Nueva contraseña</span>
            <div className="auth-input-wrap">
              <Lock size={17} />
              <input name="password" type="password" placeholder="••••••••" minLength={8} maxLength={64} autoComplete="new-password" required />
            </div>
          </label>
          <label className="auth-field">
            <span>Repetir contraseña</span>
            <div className="auth-input-wrap">
              <Lock size={17} />
              <input name="passwordConfirmation" type="password" placeholder="••••••••" minLength={8} maxLength={64} autoComplete="new-password" required />
            </div>
          </label>
        </>
      ) : (
        <label className="auth-field">
          <span>Correo electrónico</span>
          <div className="auth-input-wrap">
            <Mail size={17} />
            <input name="email" type="email" placeholder="nombre@correo.es" maxLength={254} autoComplete="email" required />
          </div>
        </label>
      )}
      {error && <p className="filter-error" role="alert">{error}</p>}
      {!sent && (
        <>
          <PrivacyNotice>Usamos estos datos para gestionar la recuperación de tu cuenta.</PrivacyNotice>
          <button type="submit" className="btn btn-primary auth-submit-btn" disabled={submitting}>
            {submitting ? 'Un momento…' : token ? 'Guardar contraseña' : 'Enviar enlace'}
          </button>
        </>
      )}
      <div className="auth-options-row">
        <button type="button" className="auth-forgot-btn" onClick={onBack} disabled={submitting}>
          {token ? 'Solicitar un enlace nuevo' : 'Volver a iniciar sesión'}
        </button>
      </div>
    </form>
  );
}
