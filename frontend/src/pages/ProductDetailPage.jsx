import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  GitCompareArrows,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-react';
import { fetchProductById } from '../services/productService';
import { categoryUrl } from '../utils/catalog';
import { availableUnits, useSavedProducts } from '../services/SavedProducts';
import RatingStars from '../components/common/RatingStars';
import ProductReviews from '../components/products/ProductReviews';
import { ErrorState, LoadingState } from '../components/common/StatusFeedback';
import {
  formatPrice,
  getDiscountPercentage,
  getStockBadgeInfo,
} from '../utils/formatters';
import './ProductDetailPage.css';

export default function ProductDetailPage({ onDemoAction, user }) {
  const { id } = useParams();
  const { favorites, cart, toggleFavorite, addToCart } = useSavedProducts();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('specs');
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const updateRating = useCallback((productId, { rating, reviewsCount }) => {
    setProduct(current => current?.id === productId ? { ...current, rating, reviewsCount } : current);
  }, []);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const item = await fetchProductById(id);
      setProduct(item);
    } catch (err) {
      setError(err.message);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setSelectedQuantity(1);
    setActiveTab('specs');
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="detail-page">
        <div className="container">
          <LoadingState message="Consultando ficha del producto en Dolibarr..." />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="detail-page">
        <div className="container">
          <ErrorState
            message={error || 'No se pudo cargar el producto desde Dolibarr.'}
            onRetry={loadProduct}
          />
          <div style={{ marginTop: 18 }}>
            <Link to="/catalogo" className="btn btn-outline">
              <ArrowLeft size={16} />
              Volver al catálogo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const description = product.description.replace('Precio sin IVA y stock de ejemplo.', '').trim();
  const discount = getDiscountPercentage(product.price, product.oldPrice);
  const stockInfo = getStockBadgeInfo(product.stock);
  const isFavorite = favorites.includes(product.id);
  const stock = availableUnits(product);
  const remaining = Math.max(0, stock - (cart[product.id] ?? 0));
  const quantity = Math.min(selectedQuantity, remaining);

  return (
    <div className="detail-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/catalogo">Catálogo</Link>
          {product.category && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to={categoryUrl(product.category)}>{product.category}</Link>
            </>
          )}
          {product.subcategory && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to={categoryUrl(product.category, product.subcategory)}>{product.subcategory}</Link>
            </>
          )}
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>

        <header className="detail-heading">
          <div className="detail-info__top">
            {product.category && <Link to={categoryUrl(product.category)} className="detail-category-chip">{product.category}</Link>}
            <RatingStars rating={product.rating} reviewsCount={product.reviewsCount} />
          </div>
          <h1>{product.name}</h1>
        </header>

        <div className="detail-main-card">
          {/* Galería / imagen principal */}
          <div className="detail-gallery">
            <div className="detail-gallery__badges">
              {discount > 0 && (
                <span className="badge badge--discount">-{discount}% DTO</span>
              )}
              {product.badge && (
                <span className="badge badge--tag">{product.badge}</span>
              )}
            </div>

            <div className="detail-gallery__stage" key={product.id}>
              <img
                className="detail-gallery__fondo"
                src={product.image}
                alt=""
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
              <img
                className="detail-gallery__foto"
                src={product.image}
                alt={product.name}
                onError={(event) => {
                  const imagen = event.currentTarget;
                  if (!imagen.src.endsWith('/images/products/unavailable.svg')) {
                    imagen.src = '/images/products/unavailable.svg';
                  }
                }}
              />
            </div>

            <div className="detail-gallery__meta-strip">
              {product.imagenOrientativa && <span>Imagen orientativa</span>}
              <span>Marca: <strong>{product.brand}</strong></span>
              {product.sku && <span>Ref.: <code>{product.sku}</code></span>}
            </div>
          </div>

          {/* Información de compra y especificaciones clave */}
          <div className="detail-info">
            <p className="detail-short-desc">{description}</p>

            {Array.isArray(product.highlights) && product.highlights.length > 0 && (
              <ul className="detail-highlights">
                {product.highlights.map((item) => (
                  <li key={item}>
                    <Check size={15} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="detail-buy-box">
              <div className="detail-buy-box__price-row">
                <div>
                  <strong className="detail-price">{formatPrice(product.price)}</strong>
                  {product.oldPrice && (
                    <span className="detail-old-price">
                      {formatPrice(product.oldPrice)}
                    </span>
                  )}
                  <span className="detail-vat-note">IVA incluido</span>
                </div>
                <span className={`stock-pill stock-pill--${stockInfo.variant}`}>
                  {stockInfo.label}
                </span>
              </div>

              <div className="detail-buy-box__actions">
                <div className="qty-visual-control" role="group" aria-label="Cantidad">
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label="Reducir cantidad"
                  >
                    <Minus size={15} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedQuantity(quantity + 1)}
                    disabled={quantity >= remaining}
                    aria-label="Aumentar cantidad"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary detail-buy-btn"
                  disabled={!remaining}
                  onClick={() => {
                    addToCart(product, quantity);
                    setSelectedQuantity(1);
                  }}
                >
                  <ShoppingCart size={18} />
                  <span>{!stock ? 'Agotado' : !remaining ? 'Límite de stock en carrito' : 'Añadir al carrito'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() =>
                    onDemoAction?.(
                      'Compra rápida (visual)',
                      'La pasarela de pago y pedidos no están implementados en esta demo visual.'
                    )
                  }
                >
                  Consultar compra
                </button>
              </div>

              <div className="detail-secondary-actions">
                <button
                  type="button"
                  aria-pressed={isFavorite}
                  aria-label={`${isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}: ${product.name}`}
                  onClick={() => toggleFavorite(product)}
                >
                  <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
                  <span>{isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onDemoAction?.('Comparar (visual)', 'Acción puramente estética.')
                  }
                >
                  <GitCompareArrows size={15} />
                  <span>Añadir a comparar</span>
                </button>
              </div>
            </div>

            <p className="detail-demo-note">Catálogo de demostración. La compra y los envíos todavía no están disponibles.</p>
          </div>
        </div>

        {/* Pestañas de descripción y ficha técnica */}
        <div className="detail-tabs-card">
          <div className="detail-tabs-nav" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'specs'}
              className={`detail-tab-btn ${activeTab === 'specs' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('specs')}
            >
              Características técnicas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'desc'}
              className={`detail-tab-btn ${activeTab === 'desc' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('desc')}
            >
              Descripción general
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'warranty'}
              className={`detail-tab-btn ${activeTab === 'warranty' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('warranty')}
            >
              Envío y Garantía
            </button>
          </div>

          <div className="detail-tabs-panel">
            {activeTab === 'specs' && (
              <div className="specs-table-wrap">
                {Array.isArray(product.specs) && product.specs.length > 0 ? (
                  <table className="specs-table">
                    <tbody>
                      {product.specs.map((row) => (
                        <tr key={row.label}>
                          <th>{row.label}</th>
                          <td>{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="detail-panel-text">
                    Este producto no incluye especificaciones técnicas adicionales.
                  </p>
                )}
              </div>
            )}

            {activeTab === 'desc' && (
              <div className="detail-panel-text">
                <h3>{product.name}</h3>
                <p>{description}</p>
              </div>
            )}

            {activeTab === 'warranty' && (
              <div className="detail-panel-text">
                <h3>Condiciones de envío y garantía (vista informativa)</h3>
                <p>
                  Esta tienda es un proyecto académico. Las condiciones de envío, devolución y garantía comercial todavía no están configuradas.
                </p>
              </div>
            )}
          </div>
        </div>
        <ProductReviews key={product.id} id={product.id} user={user} onSummary={updateRating} />
      </div>
    </div>
  );
}

