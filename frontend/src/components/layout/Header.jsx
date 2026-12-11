import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Cpu,
  GitCompareArrows,
  Heart,
  LayoutGrid,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { categoryUrl } from '../../utils/catalog';
import { useSavedProducts } from '../../services/SavedProducts';
import MegaMenu from './MegaMenu';
import './Header.css';

const QUICK_CATEGORIES = [{ label: 'Todos los productos', to: '/catalogo' },
  { label: 'Ordenadores', to: categoryUrl('Ordenadores y Portátiles') },
  { label: 'Componentes', to: categoryUrl('Componentes para PC') },
  { label: 'Almacenamiento', to: categoryUrl('Almacenamiento SSD y HDD') },
  { label: 'Monitores', to: categoryUrl('Monitores y Pantallas') },
  { label: 'Periféricos', to: categoryUrl('Periféricos y Oficina') },
  { label: 'Redes', to: categoryUrl('Redes y Conectividad') },
];

export default function Header({ onDemoAction, user }) {
  const { favorites, cartCount } = useSavedProducts();
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    setSearchTerm(new URLSearchParams(location.search).get('q') || '');
    setMegaMenuOpen(false); setMobileNavOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    const close = e => { if(e.key === 'Escape') {setMegaMenuOpen(false);setMobileNavOpen(false);} };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);
  function handleVisualSearch(event) {
    event.preventDefault();
    navigate(searchTerm.trim() ? '/catalogo?' + new URLSearchParams({q:searchTerm.trim()}) : '/catalogo');
  }

  function handleVisualAction(title, message) {
    onDemoAction?.(title, message);
  }

  return (
    <header className="site-header">
      {/* Cabecera principal */}
      <div className="main-header">
        <div className="container main-header__inner">
          <div className="main-header__brand-group">
            <button
              type="button"
              className="mobile-menu-toggle"
              aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              {mobileNavOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <Link to="/" className="brand-logo" onClick={() => setMegaMenuOpen(false)}>
              <span className="brand-logo__mark">
                <Cpu size={24} />
              </span>
              <span className="brand-logo__text">
                <span className="brand-logo__name">
                  Core<span>Byte</span>
                </span>
                <span className="brand-logo__tagline">Tecnología para avanzar</span>
              </span>
            </Link>

            <div className="catalog-trigger-wrap">
              <button
                type="button"
                className={`catalog-trigger-btn ${megaMenuOpen ? 'is-active' : ''}`}
                onClick={() => setMegaMenuOpen((prev) => !prev)}
                aria-expanded={megaMenuOpen}
              >
                <LayoutGrid size={18} />
                <span>Catálogo</span>
                <ChevronDown size={16} className="catalog-trigger-btn__chevron" />
              </button>
            </div>
          </div>

          {/* Buscador prominente (exclusivamente visual) */}
          <form className="header-search" onSubmit={handleVisualSearch} role="search">
            <input
              type="search"
              className="header-search__input"
              placeholder="Buscar por producto, marca o referencia"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar productos"
            />
            <button type="submit" className="header-search__btn">
              <Search size={18} />
              <span>Buscar</span>
            </button>
          </form>

          {/* Acciones de usuario a la derecha */}
          <div className="header-actions">
            <NavLink to="/favoritos" className="header-action-item" aria-label={`Favoritos: ${favorites.length} productos`}>
              <span className="header-action-item__icon">
                <Heart size={20} />
                {favorites.length > 0 && <span className="action-badge action-badge--cyan" aria-hidden="true">{favorites.length}</span>}
              </span>
              <span className="header-action-item__label">Favoritos</span>
            </NavLink>

            <button
              type="button"
              className="header-action-item header-action-item--hide-sm"
              onClick={() =>
                handleVisualAction(
                  'Comparador (visual)',
                  'Herramienta visual de comparación de especificaciones técnicas.'
                )
              }
            >
              <span className="header-action-item__icon">
                <GitCompareArrows size={20} />
              </span>
              <span className="header-action-item__label">Comparar</span>
            </button>

            <NavLink to={user ? '/perfil' : '/acceso'} className="header-action-item">
              <span className="header-action-item__icon">
                <User size={20} />
              </span>
              <span className="header-action-item__label">{user ? 'Mi cuenta' : 'Acceder'}</span>
            </NavLink>

            <NavLink to="/carrito" className="header-action-item header-action-item--cart" aria-label={`Carrito: ${cartCount} unidades`}>
              <span className="header-action-item__icon">
                <ShoppingCart size={20} />
                {cartCount > 0 && <span className="action-badge action-badge--amber" aria-hidden="true">{cartCount}</span>}
              </span>
              <span className="header-action-item__label">Carrito</span>
            </NavLink>
          </div>
        </div>

        {/* Mega-menú desplegable */}
        {megaMenuOpen && (
          <MegaMenu
            onClose={() => setMegaMenuOpen(false)}
            onDemoAction={onDemoAction}
          />
        )}
      </div>

      {/* Barra secundaria de categorías */}
      <nav
        className={`category-nav-strip ${mobileNavOpen ? 'is-open' : ''}`}
        aria-label="Categorías principales"
      >
        <div className="container category-nav-strip__inner">
          <div className="category-nav-strip__links">
            {QUICK_CATEGORIES.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="category-nav-pill"
                onClick={() => setMobileNavOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link to="/ayuda" className="category-nav-pill category-nav-pill--service">Ayuda</Link>
            <Link to="/contacto" className="category-nav-pill category-nav-pill--service">Contacto</Link>
          </div>

        </div>
      </nav>
    </header>
  );
}

