import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchProducts } from '../services/productService';
import { categoryUrl } from '../utils/catalog';
import CategoryShowcase from '../components/home/CategoryShowcase';
import CarruselOfertas from '../components/home/CarruselOfertas';
import BrandsStrip from '../components/home/BrandsStrip';
import ProductCard from '../components/products/ProductCard';
import {
  EmptyDatabaseState,
  ErrorState,
  LoadingState,
} from '../components/common/StatusFeedback';
import './HomePage.css';

export default function HomePage({ onDemoAction }) {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const items = await fetchProducts();
      setProducts(items);
    } catch (err) {
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (location.hash === '#ofertas') {
      const target = document.getElementById('ofertas');
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  const offerProducts = products.filter(item => item.isOffer && item.stock > 0);
  const featuredProducts = products.filter((item) => item.isFeatured);

  const offerIds = new Set(offerProducts.map(p => p._id));
  const visibleFeatured = (featuredProducts.length > 0 ? featuredProducts : products).filter(p => !offerIds.has(p._id)).slice(0, 8);

  return (
    <div className="home-page">
      <section className="home-intro" aria-labelledby="inicio-titulo">
        <div className="container home-intro__content">
          <h1 id="inicio-titulo">Ordenadores y componentes</h1>
          <p>Equipos, componentes y periféricos para trabajar, jugar o renovar tu escritorio.</p>
          <Link to="/catalogo" className="btn home-intro__link">
            Explorar catálogo <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <img
          className="home-intro__foto"
          src="/images/hero/escritorio-fox.jpg"
          alt="Ordenador de sobremesa iluminado, dos monitores y un teclado en un escritorio"
          width="1920"
          height="1280"
          fetchPriority="high"
        />
      </section>
      <section id="ofertas" className="section-block" aria-labelledby="ofertas-titulo">
        <div className="container">
          <div className="section-header">
            <div className="section-title-group">
              <h2 className="section-title" id="ofertas-titulo">Ofertas</h2>
            </div>
            <Link to="/catalogo?oferta=1&stock=1" className="section-link">
              <span>Ver todas las ofertas</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : offerProducts.length === 0 ? (
            <p className="ofertas-vacias">No hay ofertas disponibles en este momento.</p>
          ) : (
            <CarruselOfertas productos={offerProducts} onDemoAction={onDemoAction} />
          )}
        </div>
      </section>
      <CategoryShowcase />

      {/* Banner intermedio corporativo/montaje */}
      <section className="section-block">
        <div className="container">
          <div className="promo-mid-banner">
            <div className="promo-mid-banner__text">
              <span className="promo-mid-banner__eyebrow">Componentes</span>
              <h3>¿Vas a ampliar tu equipo?</h3>
              <p>
                Más memoria, un SSD o una nueva gráfica. Consulta las opciones del catálogo.
              </p>
            </div>
            <Link to={categoryUrl('Componentes para PC')} className="btn btn-outline">
              <span>Explorar componentes</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {visibleFeatured.length > 0 && <section className="section-block">
        <div className="container">
          <div className="section-header">
            <div className="section-title-group">
              <h2 className="section-title">Productos destacados</h2>
            </div>
            <Link to="/catalogo" className="section-link">
              <span>Ir al catálogo completo</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <LoadingState />
          ) : error ? (
            <ErrorState message={error} onRetry={loadProducts} />
          ) : products.length === 0 ? (
            <EmptyDatabaseState onRetry={loadProducts} />
          ) : (
            <div className="products-grid">
              {visibleFeatured.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onDemoAction={onDemoAction}
                />
              ))}
            </div>
          )}
        </div>
      </section>}

      <BrandsStrip products={products} />
    </div>
  );
}
