import { Link } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import './Footer.css';
import { categoryUrl } from '../../utils/catalog';

export default function Footer({ onDemoAction }) {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="container footer-main__grid">
          <div className="footer-col footer-col--brand">
            <Link to="/" className="footer-logo">
              <span className="footer-logo__mark"><Cpu size={22} /></span>
              <span className="footer-logo__name">Core<span>Byte</span></span>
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
              <li><Link to="/ayuda">Ayuda y preguntas frecuentes</Link></li>
              <li><Link to="/contacto">Contacto</Link></li>
              <li><button type="button" className="footer-btn-link" onClick={() => onDemoAction?.('Envíos y devoluciones', 'La tienda es una demostración académica: no se realizan envíos ni devoluciones reales.')}>Envíos y devoluciones</button></li>
              <li><Link to="/aviso-legal">Aviso legal</Link></li>
              <li><Link to="/politica-de-privacidad">Política de privacidad</Link></li>
              <li><Link to="/politica-de-cookies">Política de cookies</Link></li>
            </ul>
          </div>
          <div className="footer-col footer-col--location">
            <h4>CoreByte en Vigo</h4>
            <p>Vigo, Pontevedra<br />Galicia · España</p>
            <span className="footer-demo-pill">Proyecto académico · datos de ejemplo</span>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom__inner">
          <span>© 2026 CoreByte</span>
          <span>Proyecto académico · catálogo y pedidos de demostración</span>
        </div>
      </div>
    </footer>
  );
}
