import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './CategoryShowcase.css';

const categorias = [
  ['Portátiles gaming', 'laptop-pro.jpg', 'portátil gaming'],
  ['Tarjetas gráficas', 'gpu-rtx4070.jpg', 'tarjeta gráfica'],
  ['Procesadores', 'category-processor.jpg', 'procesador'],
  ['Ordenadores de sobremesa', 'pc-workstation.jpg', 'workstation'],
  ['Placas base', 'mobo-z790.jpg', 'placa base'],
  ['Memoria RAM', 'ram-ddr5.jpg', 'memoria RAM'],
  ['SSD NVMe', 'category-ssd.png', 'SSD NVMe'],
  ['Monitores', 'monitor-27.jpg', 'monitor'],
];

export default function CategoryShowcase() {
  return (
    <section className="section-block category-showcase" aria-labelledby="categorias-inicio">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title" id="categorias-inicio">Compra por categoría</h2>
          <Link to="/catalogo" className="section-link">Ver todo <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <div className="category-showcase-grid">
          {categorias.map(([nombre, imagen, consulta]) => (
            <Link key={nombre} to={'/catalogo?' + new URLSearchParams({ q: consulta })} className="category-tile">
              <img src={`/images/products/${imagen}`} alt="" width="72" height="72" loading="lazy" />
              <strong>{nombre}</strong>
              <ArrowRight className="category-tile__arrow" size={17} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
