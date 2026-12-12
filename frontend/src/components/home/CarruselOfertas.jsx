import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '../products/ProductCard';

export default function CarruselOfertas({ productos, onDemoAction }) {
  const lista = useRef(null);
  const [{ anterior, siguiente }, actualizarBotones] = useState({ anterior: false, siguiente: false });

  function revisarPosicion() {
    const { scrollLeft, scrollWidth, clientWidth } = lista.current;
    actualizarBotones({
      anterior: scrollLeft > 2,
      siguiente: scrollLeft + clientWidth < scrollWidth - 2,
    });
  }

  useEffect(() => {
    const observador = new ResizeObserver(revisarPosicion);
    observador.observe(lista.current);
    revisarPosicion();
    return () => observador.disconnect();
  }, [productos.length]);

  function mover(sentido) {
    const [primero, segundo] = lista.current.children;
    if (!segundo) return;
    const paso = segundo.offsetLeft - primero.offsetLeft;
    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lista.current.scrollBy({ left: paso * sentido, behavior: reducirMovimiento ? 'instant' : 'smooth' });
  }

  return <div className="ofertas-carrusel">
    <div className="ofertas-controles" role="group" aria-label="Controles de ofertas">
      <button className="btn btn-outline" type="button" aria-label="Oferta anterior"
        aria-controls="lista-ofertas" disabled={!anterior} onClick={() => mover(-1)}>
        <ChevronLeft size={21} aria-hidden="true" />
      </button>
      <button className="btn btn-outline" type="button" aria-label="Oferta siguiente"
        aria-controls="lista-ofertas" disabled={!siguiente} onClick={() => mover(1)}>
        <ChevronRight size={21} aria-hidden="true" />
      </button>
    </div>
    <ul className="ofertas-lista" id="lista-ofertas" ref={lista} onScroll={revisarPosicion} aria-label="Productos en oferta">
      {productos.map(producto => <li key={producto.id}>
        <ProductCard product={producto} onDemoAction={onDemoAction} />
      </li>)}
    </ul>
  </div>;
}
