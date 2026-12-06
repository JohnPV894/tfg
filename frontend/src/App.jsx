import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import DemoNoticeToast from './components/common/DemoNoticeToast';
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import AuthPage from './pages/AuthPage';
import { requestAuth } from './services/authService';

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
  const handleAction = useCallback((title) => {
    clearTimeout(timer.current);
    setNotice({ title: String(title).replace(/\s*\(.*\)/, '').replace(/visual/gi, '').trim(), message: 'Esta función todavía está en desarrollo. No se han guardado datos ni realizado ninguna compra.' });
    timer.current = setTimeout(() => setNotice(null), 6500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <div className="app-shell">
        <Header onDemoAction={handleAction} user={user} />

        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage onDemoAction={handleAction} />} />
            <Route
              path="/catalogo"
              element={<CatalogPage onDemoAction={handleAction} />}
            />
            <Route
              path="/producto/:id"
              element={<ProductDetailPage onDemoAction={handleAction} />}
            />
            <Route
              path="/carrito"
              element={<CartPage onDemoAction={handleAction} />}
            />
            <Route
              path="/acceso"
              element={<AuthPage user={user} onSessionChange={setUser} />}
            />
            <Route path="*" element={<div className="container not-found"><h1>No encontramos esta página</h1><p>Puede que el enlace haya cambiado.</p><Link to="/catalogo" className="btn btn-primary">Volver al catálogo</Link></div>} />
          </Routes>
        </main>

        <Footer onDemoAction={handleAction} />
        <DemoNoticeToast notice={notice} onClose={() => { clearTimeout(timer.current); setNotice(null); }} />
      </div>
    </BrowserRouter>
  );
}

