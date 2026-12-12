import { Link } from 'react-router-dom';
import MarcaBitUno from './MarcaBitUno';
import './Footer.css';
import { categoryUrl } from '../../utils/catalog';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="container footer-main__grid">
          <div className="footer-col footer-col--brand">
            <Link to="/" className="footer-logo">
              <MarcaBitUno className="footer-logo__image" />
            </Link>
            <p className="footer-brand-desc">Ordenadores, componentes y accesorios para montar tu equipo a tu manera.</p>
          </div>
          <div className="footer-col">
            <h4>Explora</h4>
            <ul>
              <li><Link to="/catalogo">Catálogo de productos</Link></li><li><Link to={categoryUrl("Componentes para PC")}>Componentes</Link></li><li><Link to={categoryUrl("Redes y Conectividad")}>Redes y conectividad</Link></li>
              <li><Link to="/carrito">Tu carrito</Link></li>
              <li><Link to="/favoritos">Favoritos</Link></li>
              <li><Link to="/perfil">Mi cuenta</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Información</h4>
            <ul>
              <li><Link to="/ayuda#preguntas-pedidos">Envíos y devoluciones</Link></li>
              <li><Link to="/ayuda">Preguntas frecuentes</Link></li>
              <li><Link to="/contacto">Contacto</Link></li>
              <li><Link to="/aviso-legal">Aviso legal</Link></li>
              <li><Link to="/politica-de-privacidad">Política de privacidad</Link></li>
              <li><Link to="/politica-de-cookies">Política de cookies</Link></li>
            </ul>
          </div>
          <div className="footer-col footer-col--location">
            <h4>Bituno en Vigo</h4>
            <p>Vigo, Pontevedra<br />Galicia · España</p>
            <span className="footer-demo-pill">Proyecto académico · datos de ejemplo</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom__inner">
          <span>© 2026 BitUno</span>
          <span>Proyecto académico · Tienda de demostración, sin venta real</span>
        </div>
      </div>
    </footer>
  );
}
