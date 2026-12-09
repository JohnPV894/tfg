import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import { ErrorState, LoadingState } from '../components/common/StatusFeedback';
import { useSavedCatalog, useSavedProducts } from '../services/SavedProducts';
import './CatalogPage.css';

export default function FavoritesPage({ onDemoAction }) {
  const { favorites, toggleFavorite } = useSavedProducts();
  const { products, error, retry } = useSavedCatalog(favorites.length > 0);

  return (
    <div className="catalog-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Favoritos</span>
        </nav>
        <div className="catalog-heading"><h1>Favoritos</h1></div>
        {!favorites.length ? (
          <div className="status-card">
            <div>
              <p>Aún no has guardado ningún producto.</p>
              <Link to="/catalogo" className="btn btn-primary">Explorar catálogo</Link>
            </div>
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : !products ? (
          <LoadingState message="Cargando favoritos…" />
        ) : (
          <div className="catalog-products-grid">
            {favorites.map(id => {
              const product = products.get(id);
              if (product) return <ProductCard key={id} product={product} onDemoAction={onDemoAction} />;
              return (
                <article key={id} className="status-card">
                  <div>
                    <p>Este producto ya no está en el catálogo.</p>
                    <button type="button" className="btn btn-outline"
                      onClick={() => toggleFavorite({ id, name: 'Producto no disponible' })}>
                      Quitar de favoritos
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
