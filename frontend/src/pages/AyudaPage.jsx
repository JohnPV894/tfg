import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import PreguntasFrecuentes from '../components/common/PreguntasFrecuentes';

export default function AyudaPage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const cuadro = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(cuadro);
  }, [hash]);

  return <div className="container ayuda-pagina">
    <nav className="breadcrumbs" aria-label="Ruta de navegación">
      <Link to="/">Inicio</Link>
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">Ayuda</span>
    </nav>
    <header className="ayuda-encabezado">
      <h1>Preguntas frecuentes</h1>
      <p>Encuentra respuestas sobre tus pedidos, métodos de pago y cuenta.</p>
    </header>
    <PreguntasFrecuentes />
  </div>;
}
