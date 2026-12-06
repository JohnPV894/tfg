import { AlertTriangle, Database, Loader2, RefreshCw } from 'lucide-react';
import './StatusFeedback.css';

export function LoadingState({ message = 'Estamos cargando los productos.' }) {
  return (
    <div className="status-card status-card--loading" role="status">
      <Loader2 size={32} className="status-spinner" />
      <div>
        <h3 className="status-card__title">Cargando catálogo</h3>
        <p className="status-card__text">{message}</p>
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="status-card status-card--error" role="alert">
      <div className="status-card__icon-wrap">
        <AlertTriangle size={28} />
      </div>
      <div className="status-card__body">
        <h3 className="status-card__title">No hemos podido cargar los productos</h3>
        <p className="status-card__text">Vuelve a intentarlo en unos instantes.</p>
        {message && <details className="status-card__hint"><summary>Detalles del error</summary><p>{message}</p></details>}
        {onRetry && (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RefreshCw size={16} />
            Reintentar conexión
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyDatabaseState({ onRetry }) {
  return (
    <div className="status-card status-card--empty">
      <div className="status-card__icon-wrap">
        <Database size={28} />
      </div>
      <div className="status-card__body">
        <h3 className="status-card__title">Todavía no hay productos disponibles</h3>
        <p className="status-card__text">
          La conexión con Dolibarr está activa, pero no hay productos publicados para la venta.
        </p>
        <p className="status-card__hint">
          Comprueba en Dolibarr que los productos estén marcados como disponibles para la venta.
        </p>
        {onRetry && (
          <button type="button" className="btn btn-outline" onClick={onRetry}>
            <RefreshCw size={16} />
            Volver a consultar
          </button>
        )}
      </div>
    </div>
  );
}

