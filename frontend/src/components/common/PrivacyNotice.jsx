import { Link } from 'react-router-dom';

export default function PrivacyNotice({ children }) {
  const operator = import.meta.env.VITE_LEGAL_OPERATOR?.trim();
  return (
    <p className="privacy-notice">
      {operator && <><strong>Responsable:</strong> {operator}. </>}
      {children}{' '}
      Consulta tus derechos y el uso de tus datos en la <Link to="/politica-de-privacidad">política de privacidad</Link>.
    </p>
  );
}
