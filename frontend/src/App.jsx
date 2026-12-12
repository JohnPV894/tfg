import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import DemoNoticeToast from './components/common/DemoNoticeToast';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import ConfiguradorPage from './pages/ConfiguradorPage';
import FavoritesPage from './pages/FavoritesPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';
import AyudaPage from './pages/AyudaPage';
import LegalPage, { legalTitles } from './pages/LegalPage';
import ContactPage from './pages/ContactPage';
import { requestAuth } from './services/authService';
import { SavedProductsProvider } from './services/SavedProducts';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const [notice, setNotice] = useState(null);
  const [user, setUser] = useState();

  useEffect(() => {
    const controller = new AbortController();
    requestAuth('me', undefined, controller.signal)
      .then(setUser)
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      });
    return () => controller.abort();
  }, []);
  const timer = useRef();
  const showNotice = useCallback((title, message) => {
    clearTimeout(timer.current);
    setNotice({ title, message });
    timer.current = setTimeout(() => setNotice(null), 6500);
  }, []);
  const handleAction = useCallback((title) => {
    showNotice(String(title).replace(/\s*\(.*\)/, '').replace(/visual/gi, '').trim(),
      'Esta función todavía está en desarrollo. No se han guardado datos ni realizado ninguna compra.');
  }, [showNotice]);
  function confirmarCuentaEliminada() {
    setUser(null);
    showNotice('Cuenta eliminada', 'Tu cuenta se eliminó.');
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <BrowserRouter>
      <SavedProductsProvider onNotice={showNotice}>
      <ScrollToTop />
      <div className="app-shell">
        <Header user={user} />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/catalogo"
              element={<CatalogPage />}
            />
            <Route
              path="/producto/:id"
              element={<ProductDetailPage onDemoAction={handleAction} user={user} />}
            />
            <Route
              path="/carrito"
              element={<CartPage key={user?.id} onDemoAction={handleAction} usuario={user} alVencerSesion={() => setUser(null)} />}
            />
            <Route path="/favoritos" element={<FavoritesPage />} />
            <Route path="/configurador" element={<ConfiguradorPage />} />
            <Route path="/ayuda" element={<AyudaPage />} />
            <Route path="/contacto" element={<ContactPage />} />
            <Route path="/perfil/pedidos/:pedidoId" element={<ProfilePage key={user?.id} user={user} onSessionChange={setUser} />} />
            <Route
              path="/perfil/:section?"
              element={<ProfilePage key={user?.id} user={user} onSessionChange={setUser} alEliminarCuenta={confirmarCuentaEliminada} />}
            />
            <Route
              path="/acceso"
              element={<AuthPage user={user} onSessionChange={setUser} />}
            />
            {Object.keys(legalTitles).map(page => (
              <Route key={page} path={`/${page}`} element={<LegalPage page={page} />} />
            ))}
            <Route path="*" element={<div className="container not-found"><h1>No encontramos esta página</h1><p>Puede que el enlace haya cambiado.</p><Link to="/catalogo" className="btn btn-primary">Volver al catálogo</Link></div>} />
          </Routes>
        </main>

        <Footer />
        <DemoNoticeToast notice={notice} onClose={() => { clearTimeout(timer.current); setNotice(null); }} />
      </div>
      </SavedProductsProvider>
    </BrowserRouter>
  );
}

