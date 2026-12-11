import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Flame, HelpCircle, Sparkles } from 'lucide-react';
import { formatPrice, getDiscountPercentage } from '../../utils/formatters';
import './HeroSection.css';

export default function HeroSection({ spotlightProduct, onDemoAction }) {
  const discount = spotlightProduct
    ? getDiscountPercentage(spotlightProduct.price, spotlightProduct.oldPrice)
    : 0;

  return (
    <section className="hero-section">
      <div className="container hero-grid">
        {/* Banner principal promocional */}
        <div className="hero-main-banner">
          <img
            src="/images/hero/hero-banner.jpg"
            alt="Estación PC Gaming y Workstation CoreByte"
            className="hero-main-banner__bg"
          />
          <div className="hero-main-banner__overlay" />

          <div className="hero-main-banner__content">
            <span className="hero-eyebrow">
              <Sparkles size={14} />
              Componentes para cada idea
            </span>
            <h1>Arma tu próximo gran proyecto.</h1>
            <p>
              Explora computadoras, componentes y periféricos en un catálogo conectado a Dolibarr.
              Encuentra las piezas que encajan con lo que quieres crear.
            </p>

            <div className="hero-cta-group">
              <Link to="/catalogo" className="btn btn-accent">
                <span>Explorar catálogo</span>
                <ArrowRight size={17} />
              </Link>
              <a href="#ofertas" className="btn hero-secondary-btn">
                <Flame size={17} />
                <span>Ver productos</span>
              </a>
            </div>

            <div className="hero-metrics">
              <div className="hero-metric">
                <Cpu size={16} />
                <span>Catálogo conectado</span>
              </div>
              <div className="hero-metric">
                <HelpCircle size={16} />
                <span>Ayuda para elegir</span>
              </div>
            </div>
          </div>
        </div>

        {/* Enlaces de ayuda y producto destacado */}
        <div className="hero-side-stack">
          <div className="hero-side-card hero-side-card--config">
            <div className="hero-side-card__top">
              <span className="hero-side-pill">Estamos para ayudarte</span>
              <HelpCircle size={20} className="hero-side-card__icon" />
            </div>
            <h3>¿No sabes por dónde empezar?</h3>
            <p>
              Consulta respuestas sobre el catálogo, las cuentas y la compatibilidad de componentes.
            </p>
            <Link to="/ayuda" className="hero-side-link-btn">
              <span>Visitar centro de ayuda</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="hero-side-card hero-side-card--spotlight">
            <div className="hero-side-card__top">
              <span className="hero-side-pill hero-side-pill--amber">
              Selección del catálogo
              </span>
              {discount > 0 && (
                <span className="hero-discount-chip">-{discount}%</span>
              )}
            </div>

            {spotlightProduct ? (
              <Link
                to={`/producto/${spotlightProduct._id}`}
                className="spotlight-product-box"
              >
                <div className="spotlight-product-box__img">
                  <img
                    src={spotlightProduct.image}
                    alt={spotlightProduct.name}
                  />
                </div>
                <div className="spotlight-product-box__info">
                  <span className="spotlight-product-box__brand">
                    {spotlightProduct.brand}
                  </span>
                  <h4>{spotlightProduct.name}</h4>
                  <div className="spotlight-product-box__prices">
                    <strong>{formatPrice(spotlightProduct.price)}</strong>
                    {spotlightProduct.oldPrice && (
                      <span>{formatPrice(spotlightProduct.oldPrice)}</span>
                    )}
                  </div>
                </div>
              </Link>
            ) : (
              <div className="spotlight-placeholder">
                <h4>Productos conectados a Dolibarr</h4>
                <p>
                  Cuando la colección de productos responde desde Dolibarr, aquí se muestra
                  un elemento destacado del catálogo.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

