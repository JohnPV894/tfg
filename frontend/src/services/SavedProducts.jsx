import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { fetchProducts } from './productService';

const storageKey = 'corebyte:saved-products';
const SavedProductsContext = createContext(null);
const empty = { favorites: [], cart: {} };
const validId = id => typeof id === 'string' && /^[1-9]\d{0,14}$/.test(id);
export const availableUnits = product => Math.max(0, Math.floor(Number(product?.stock) || 0));

function readSavedProducts(raw) {
  try {
    const data = JSON.parse(raw);
    if (!data) return empty;
    return {
      favorites: [...new Set((Array.isArray(data.favorites) ? data.favorites : []).filter(validId))],
      cart: Object.fromEntries(Object.entries(data.cart ?? {}).filter(
        ([id, quantity]) => validId(id) && Number.isSafeInteger(quantity) && quantity > 0,
      )),
    };
  } catch {
    return empty;
  }
}

export function SavedProductsProvider({ children, onNotice }) {
  const [saved, setSaved] = useState(() => {
    try {
      return readSavedProducts(localStorage.getItem(storageKey));
    } catch {
      return empty;
    }
  });
  const latest = useRef(saved);

  useEffect(() => {
    function sync(event) {
      if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;
      latest.current = readSavedProducts(event.newValue);
      setSaved(latest.current);
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function commit(next) {
    latest.current = next;
    setSaved(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      onNotice('Guardado en esta pestaña', 'El navegador no pudo guardar los cambios para la próxima visita.');
      return false;
    }
    return true;
  }

  function toggleFavorite(product) {
    const { favorites } = latest.current;
    const wasSaved = favorites.includes(product.id);
    const next = wasSaved ? favorites.filter(id => id !== product.id) : [...favorites, product.id];
    if (commit({ ...latest.current, favorites: next })) {
      onNotice(wasSaved ? 'Quitado de favoritos' : 'Guardado en favoritos', product.name);
    }
  }

  function setCartQuantity(id, quantity) {
    const cart = { ...latest.current.cart };
    if (quantity > 0) cart[id] = quantity;
    else delete cart[id];
    return commit({ ...latest.current, cart });
  }

  function addToCart(product, units = 1) {
    const currentQuantity = latest.current.cart[product.id] ?? 0;
    const maximum = availableUnits(product);
    if (currentQuantity >= maximum) {
      onNotice('Stock disponible', maximum ? 'Ya tienes todas las unidades disponibles en el carrito.' : 'Este producto está agotado.');
      return;
    }
    const added = Math.min(units, maximum - currentQuantity);
    if (setCartQuantity(product.id, currentQuantity + added)) {
      onNotice('Añadido al carrito', `${added} ud. de ${product.name}`);
    }
  }

  function agregarConfiguracion(productos) {
    const cart = { ...latest.current.cart };
    for (const producto of productos) {
      const cantidad = (cart[producto.id] ?? 0) + 1;
      if (cantidad > availableUnits(producto)) return producto.name;
      cart[producto.id] = cantidad;
    }
    commit({ ...latest.current, cart });
    return '';
  }

  function finalizarCarrito(carritoRevisado) {
    const carritoActual = latest.current.cart;
    const productosRevisados = Object.entries(carritoRevisado);
    if (Object.keys(carritoActual).length !== productosRevisados.length ||
        productosRevisados.some(([id, cantidad]) => carritoActual[id] !== cantidad)) return false;
    commit({ ...latest.current, cart: {} });
    return true;
  }

  return (
    <SavedProductsContext.Provider value={{
      ...saved, toggleFavorite, addToCart, setCartQuantity, finalizarCarrito, agregarConfiguracion,
      cartCount: Object.values(saved.cart).reduce((total, quantity) => total + quantity, 0),
    }}>
      {children}
    </SavedProductsContext.Provider>
  );
}

export function useSavedProducts() {
  return useContext(SavedProductsContext);
}

export function useSavedCatalog(needsProducts) {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!needsProducts) return;
    const controller = new AbortController();
    setError('');
    fetchProducts(controller.signal).then(result => {
      if (!controller.signal.aborted) setProducts(new Map(result.map(product => [product.id, product])));
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [needsProducts, attempt]);

  return { products, error, retry: () => setAttempt(value => value + 1) };
}
