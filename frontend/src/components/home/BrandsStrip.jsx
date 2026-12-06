import './BrandsStrip.css';
export default function BrandsStrip({products=[]}) {
  const brands=[...new Set(products.map(p=>p.brand).filter(Boolean))];
  if(brands.length<2)return null;
  return <section className="section-block"><div className="container"><div className="brands-strip"><h2 className="section-title">Marcas del catálogo</h2><div className="brands-strip__list">{brands.map(b=><span key={b} className="brand-pill">{b}</span>)}</div></div></div></section>;
}
