import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './CategoryShowcase.css';
const categories = [
  ['Portátiles gaming','laptop-pro.jpg','portátil gaming'],
  ['Tarjetas gráficas','gpu-rtx4070.jpg','tarjeta gráfica'],
  ['Procesadores','category-processor.jpg','procesador'],
  ['Ordenadores de sobremesa','pc-workstation.jpg','workstation'],
  ['Placas base','mobo-z790.jpg','placa base'],
  ['Memoria RAM','ram-ddr5.jpg','memoria RAM'],
  ['SSD NVMe','category-ssd.jpg','SSD NVMe'],
  ['Monitores','monitor-27.jpg','monitor'],
];
export default function CategoryShowcase() {
  return <section className="section-block"><div className="container">
    <div className="section-header"><h2 className="section-title">Compra por categoría</h2><Link to="/catalogo" className="section-link">Ver todo <ArrowRight size={15}/></Link></div>
    <div className="category-showcase-grid">{categories.map(([name,image,query])=><Link key={name} to={'/catalogo?'+new URLSearchParams({q:query})} className="category-tile"><span className="category-tile__icon"><img src={'/images/products/'+image} alt="" loading="lazy"/></span><strong>{name}</strong></Link>)}</div>
  </div></section>;
}
