import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { searchableText, normalize } from '../../utils/catalog';
import './CatalogSidebar.css';

export default function CatalogSidebar({ products, filters, onApply, onReset }) {
  const [draft, setDraft] = useState(filters);
  const [error, setError] = useState('');
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
  const brands = [...new Set(products.map(p => p.brand).filter(Boolean))].sort();
  const specs = ['DDR4', 'DDR5', 'NVMe', 'Wi-Fi 7', 'Inalámbrico'].filter(s => products.some(p => searchableText(p).includes(normalize(s))));
  const change = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  const toggle = (key, value) => change(key, draft[key].includes(value) ? draft[key].filter(v => v !== value) : [...draft[key], value]);
  function submit(e) {
    e.preventDefault();
    if (draft.min !== '' && draft.max !== '' && Number(draft.min) > Number(draft.max)) { setError('El precio mínimo no puede superar al máximo.'); return; }
    setError(''); onApply(draft);
  }
  return <aside className="catalog-sidebar" aria-label="Filtros del catálogo">
    <div className="catalog-sidebar__header"><div className="catalog-sidebar__title"><SlidersHorizontal size={18}/><h2>Filtros</h2></div></div>
    <form onSubmit={submit}>
      <div className="sidebar-group"><h3>Categoría</h3><select aria-label="Categoría" value={draft.category} onChange={e => setDraft(prev => ({...prev, category:e.target.value, subcategory:''}))}><option value="">Todas las categorías</option>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
      {draft.subcategory && <div className="sidebar-group"><span>{draft.subcategory}</span><button type="button" className="section-link filter-clear" onClick={()=>change('subcategory','')}>Quitar subcategoría</button></div>}
      <div className="sidebar-group"><h3>Precio (€)</h3><div className="price-inputs-row">
        <label><span>Mín.</span><input aria-label="Precio mínimo" type="number" min="0" step="0.01" value={draft.min} onChange={e=>change('min',e.target.value)}/></label>
        <label><span>Máx.</span><input aria-label="Precio máximo" type="number" min="0" step="0.01" value={draft.max} onChange={e=>change('max',e.target.value)}/></label>
      </div></div>
      <div className="sidebar-group"><h3>Marca</h3><div className="sidebar-checks">{brands.map(b=><label key={b} className="sidebar-check-item"><input type="checkbox" checked={draft.brands.includes(b)} onChange={()=>toggle('brands',b)}/><span>{b}</span></label>)}</div></div>
      <div className="sidebar-group"><label className="sidebar-check-item"><input type="checkbox" checked={draft.stock} onChange={e=>change('stock',e.target.checked)}/><span>Solo productos en stock</span></label></div>
      <div className="sidebar-group"><label className="sidebar-check-item"><input type="checkbox" checked={draft.oferta} onChange={e=>change('oferta',e.target.checked)}/><span>Solo productos en oferta</span></label></div>
      {specs.length>0 && <div className="sidebar-group"><h3>Características</h3><div className="sidebar-checks">{specs.map(s=><label key={s} className="sidebar-check-item"><input type="checkbox" checked={draft.specs.includes(s)} onChange={()=>toggle('specs',s)}/><span>{s}</span></label>)}</div></div>}
      {error && <p role="alert" className="filter-error">{error}</p>}
      <div className="sidebar-actions"><button className="btn btn-primary" type="submit">Aplicar filtros</button><button type="button" className="btn btn-outline" onClick={onReset}>Restablecer</button></div>
    </form>
  </aside>;
}
