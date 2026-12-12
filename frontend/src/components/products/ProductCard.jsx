import { Link } from 'react-router-dom';
import { GitCompareArrows, Heart, ShoppingCart } from 'lucide-react';
import RatingStars from '../common/RatingStars';
import { availableUnits, useSavedProducts } from '../../services/SavedProducts';
import {
  formatPrice,
  getDiscountPercentage,
  getStockBadgeInfo,
} from '../../utils/formatters';
import './ProductCard.css';

export default function ProductCard({ product, onDemoAction }) {
  const { favorites, cart, toggleFavorite, addToCart } = useSavedProducts();
  const isFavorite = favorites.includes(product.id);
  const stock = availableUnits(product);
  const atCartLimit = (cart[product.id] ?? 0) >= stock;
  const discount = getDiscountPercentage(product.price, product.oldPrice);
  const stockInfo = getStockBadgeInfo(product.stock);
  const savings =
    product.oldPrice && product.oldPrice > product.price
      ? product.oldPrice - product.price
      : 0;

  return (
    <article className="product-card">
      <div className="product-card__media">
        <Link to={`/producto/${product._id}`} className="product-card__image-box">
          <img
            src={product.image}
            alt={product.imagenOrientativa ? `Imagen orientativa de ${product.name}` : product.name}
            loading="lazy"
            onError={(event) => {
              const imagen = event.currentTarget;
              if (!imagen.src.endsWith('/images/products/unavailable.svg')) {
                imagen.src = '/images/products/unavailable.svg';
              }
            }}
          />
        </Link>
        <div className="product-card__top-bar">
          <div className="product-card__badges">
            {discount > 0 && (
              <span className="badge badge--discount">-{discount}%</span>
            )}
            {product.badge && (
              <span className="badge badge--tag">{product.badge}</span>
            )}
          </div>

          <div className="product-card__quick-icons">
            <button
              type="button"
              className="card-icon-btn"
              aria-label={`Favorito: ${product.name}`}
              aria-pressed={isFavorite}
              onClick={() => toggleFavorite(product)}
            >
              <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="card-icon-btn"
              aria-label="Comparar producto (visual)"
              onClick={() =>
                onDemoAction?.(
                  'Comparador (visual)',
                  `"${product.name}" añadido visualmente al comparador.`
                )
              }
            >
              <GitCompareArrows size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Metadatos y título */}
      <div className="product-card__body">
        <div className="product-card__meta">
          <span className="product-card__brand">{product.brand}</span>
          {product.sku && <span className="product-card__sku">{product.sku}</span>}
        </div>

        <Link to={`/producto/${product._id}`} className="product-card__title">
          {product.name}
        </Link>

        {Array.isArray(product.highlights) && product.highlights.length > 0 && (
          <ul className="product-card__highlights">
            {product.highlights.slice(0, 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}

        <div className="product-card__status-row">
          <RatingStars
            rating={product.rating}
            reviewsCount={product.reviewsCount}
          />
          <span className={`stock-pill stock-pill--${stockInfo.variant}`}>
            {stockInfo.label}
          </span>
        </div>
      </div>

      {/* Pie con precios y acción de carrito */}
      <div className="product-card__footer">
        <div className="product-card__pricing">
          <div className="product-card__price-line">
            <strong className="product-card__price">
              {formatPrice(product.price)}
            </strong>
            {product.oldPrice && (
              <span className="product-card__old-price">
                {formatPrice(product.oldPrice)}
              </span>
            )}
          </div>
          {savings > 0 && (
            <span className="product-card__savings">
              Ahorras {formatPrice(savings)}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary product-card__cta"
          onClick={() => addToCart(product)}
          disabled={atCartLimit}
        >
          <ShoppingCart size={16} />
          <span>{!stock ? 'Agotado' : atCartLimit ? 'Límite de stock en carrito' : 'Añadir al carrito'}</span>
        </button>
      </div>
    </article>
  );
}

