import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  Info,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { formatPrice } from '../utils/formatters';
import { ErrorState, LoadingState } from '../components/common/StatusFeedback';
import { availableUnits, useSavedCatalog, useSavedProducts } from '../services/SavedProducts';
import CompraSimulada, { PasosCompra } from './CompraSimulada';
import './CartPage.css';

export default function CartPage({ onDemoAction, usuario, alVencerSesion }) {
  const [procesandoCompra, iniciarCompra] = useState(false);
  const [avisoCompra, mostrarAvisoCompra] = useState('');
  const { cart, cartCount, setCartQuantity } = useSavedProducts();
  const { products, error, retry } = useSavedCatalog(cartCount > 0);
  const items = Object.entries(cart).map(([id, quantity]) => {
    const product = products?.get(id);
    const stock = availableUnits(product);
    return { id, quantity, product, stock, availableQuantity: Math.min(quantity, stock) };
  });
  const subtotal = items.reduce((total, { product, availableQuantity }) =>
    total + Math.round((product?.price ?? 0) * 100) * availableQuantity, 0) / 100;
  const originalSubtotal = items.reduce((total, { product, availableQuantity }) =>
    total + Math.round((product?.oldPrice ?? product?.price ?? 0) * 100) * availableQuantity, 0) / 100;
  const totalDiscount = originalSubtotal - subtotal;
  const hasStockChange = items.some(item => item.quantity > item.stock);

  return (
    <div className="cart-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">Carrito de compra</span>
        </nav>

        {procesandoCompra ? (
          <CompraSimulada usuario={usuario} articulos={items} alVencerSesion={alVencerSesion}
            volver={() => iniciarCompra(false)} actualizarCatalogo={() => {
              mostrarAvisoCompra('Cambiaron los precios o las existencias. Revisa el carrito antes de continuar.');
              retry();
            }} />
        ) : !items.length ? (
          <div className="status-card">
            <div>
              <h1>Tu carrito está vacío</h1>
              <Link to="/catalogo" className="btn btn-primary">Explorar catálogo</Link>
            </div>
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : !products ? (
          <LoadingState message="Consultando precios y existencias del carrito…" />
        ) : (
        <>
        <PasosCompra paso={0} />
        {avisoCompra && <p className="cart-visual-banner" role="status">{avisoCompra}</p>}
        <div className="cart-layout">
          <div className="cart-items-panel">
            <div className="cart-items-panel__header">
              <h1>Tu carrito ({cartCount} {cartCount === 1 ? 'unidad' : 'unidades'})</h1>
              <Link to="/catalogo" className="section-link">
                <ArrowLeft size={16} />
                <span>Seguir viendo catálogo</span>
              </Link>
            </div>

            <div className="cart-items-list">
              {items.map(({ id, product, quantity, stock, availableQuantity }) => (
                <article key={id} className="cart-item-row">
                  <div className="cart-item-row__img">
                    <img src={product?.image ?? '/images/products/unavailable.svg'} alt="" />
                  </div>

                  <div className="cart-item-row__info">
                    {product && <span className="cart-item-row__brand">{product.brand} · {product.sku}</span>}
                    <h3>{product ? <Link to={`/producto/${id}`}>{product.name}</Link> : 'Producto retirado del catálogo'}</h3>
                    <span className="cart-item-row__stock">
                      {!stock ? 'No disponible' : quantity > stock ? `Solo quedan ${stock} ud.` : 'En stock'}
                    </span>
                  </div>

                  <div className="cart-item-row__qty">
                    <button
                      type="button"
                      aria-label={`Reducir cantidad de ${product?.name ?? 'producto retirado'}`}
                      disabled={quantity <= 1}
                      onClick={() => setCartQuantity(id, quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      aria-label={`Aumentar cantidad de ${product?.name ?? 'producto retirado'}`}
                      disabled={quantity >= stock}
                      onClick={() => setCartQuantity(id, quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="cart-item-row__price">
                    <strong>{availableQuantity ? formatPrice(Math.round(product.price * 100) * availableQuantity / 100) : '—'}</strong>
                    {availableQuantity > 0 && product.oldPrice && (
                      <span>{formatPrice(Math.round(product.oldPrice * 100) * availableQuantity / 100)}</span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cart-item-row__remove"
                    aria-label={`Quitar del carrito: ${product?.name ?? 'producto retirado'}`}
                    onClick={() => setCartQuantity(id, 0)}
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            </div>
          </div>

          <aside className="cart-summary-card">
            <h2>Resumen de compra</h2>

            <div className="summary-lines">
              <div className="summary-line">
                <span>Subtotal productos</span>
                <span>{formatPrice(originalSubtotal)}</span>
              </div>
              <div className="summary-line summary-line--discount">
                <span>Descuentos aplicados</span>
                <span>-{formatPrice(totalDiscount)}</span>
              </div>
              <div className="summary-line">
                <span>Envío</span>
                <strong className="summary-free">Sin configurar</strong>
              </div>
            </div>

            <div className="summary-promo-box">
              <input
                type="text"
                placeholder="Código promocional"
                aria-label="Código promocional"
              />
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onDemoAction?.('Cupón promocional')}
              >
                Aplicar
              </button>
            </div>
            {hasStockChange && <p className="cart-visual-banner"><Info size={17} />Ajusta o quita los productos sin existencias suficientes para continuar.</p>}

            <div className="summary-total-row">
              <div>
                <strong>Total</strong>
                <span>IVA incluido</span>
              </div>
              <strong className="summary-total-amount">{formatPrice(subtotal)}</strong>
            </div>

            {usuario === null && !hasStockChange ? (
              <Link className="btn btn-accent summary-checkout-btn" to="/acceso" state={{ volverAlCarrito: true }}>
                Iniciar sesión para continuar
              </Link>
            ) : <button
              type="button"
              className="btn btn-accent summary-checkout-btn"
              disabled={hasStockChange || usuario === undefined}
              onClick={() => { mostrarAvisoCompra(''); iniciarCompra(true); }}
            >
              Continuar con el pedido
            </button>}

            <div className="summary-security-note">
              <ShieldCheck size={16} />
              <span>Entorno de demostración · Sin pasarela de pago real</span>
            </div>

            <div className="summary-payment-pills">
              <span>
                <CreditCard size={14} /> Tarjeta de prueba
              </span>
              <span>Transferencia de prueba</span>
            </div>
          </aside>
        </div>
        </>
        )}
      </div>
    </div>
  );
}

