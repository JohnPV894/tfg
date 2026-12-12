import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, LayoutGrid, List } from 'lucide-react';
import { fetchProducts } from '../services/productService';
import { categoryUrl, filterProducts, readFilters } from '../utils/catalog';
import CatalogSidebar from '../components/products/CatalogSidebar';
import ProductCard from '../components/products/ProductCard';
import { EmptyDatabaseState, ErrorState, LoadingState } from '../components/common/StatusFeedback';
import './CatalogPage.css';

export default function CatalogPage({ onDemoAction }) {
  const [products,setProducts]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [view,setView]=useState('grid');
  const [filtersOpen,setFiltersOpen]=useState(()=>window.matchMedia('(min-width: 901px)').matches);
  useEffect(()=>{const media=window.matchMedia('(min-width: 901px)');const update=()=>setFiltersOpen(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const [params,setParams]=useSearchParams();
  const query=params.toString();
  const filters=useMemo(()=>readFilters(new URLSearchParams(query)),[query]);
  const visible=useMemo(()=>filterProducts(products,filters),[products,filters]);
  const load=useCallback(async()=>{setLoading(true);setError('');try{setProducts(await fetchProducts());}catch(e){setError(e.message);setProducts([]);}finally{setLoading(false);}},[]);
  useEffect(()=>{load();},[load]);
  function apply(draft) {
    const next=new URLSearchParams();
    for(const key of ['q','category','subcategory','min','max','sort']) if(draft[key]) next.set(key,draft[key]);
    draft.brands.forEach(b=>next.append('brand',b)); draft.specs.forEach(s=>next.append('spec',s));
    if(draft.stock)next.set('stock','1');
    if(draft.oferta)next.set('oferta','1');
    setParams(next);
  }
  const { category, subcategory, q } = filters;
  const currentLevel = q ? 'Resultados de búsqueda' : subcategory || category || (filters.oferta ? 'Ofertas' : 'Catálogo');

  return <div className="catalog-page"><div className="container">
    <nav className="breadcrumbs" aria-label="Ruta de navegación">
      <Link to="/">Inicio</Link>
      {(category || subcategory || q || filters.oferta) && (
        <><ChevronRight size={14} aria-hidden="true" /><Link to="/catalogo">Catálogo</Link></>
      )}
      {category && (subcategory || q) && (
        <><ChevronRight size={14} aria-hidden="true" /><Link to={categoryUrl(category)}>{category}</Link></>
      )}
      {subcategory && q && (
        <><ChevronRight size={14} aria-hidden="true" /><Link to={categoryUrl(category, subcategory)}>{subcategory}</Link></>
      )}
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">{currentLevel}</span>
    </nav>
    <div className="catalog-heading"><div><h1>{filters.q ? `Resultados para “${filters.q}”` : currentLevel}</h1><p>Ordenadores, componentes y accesorios para tu equipo.</p></div>{!loading&&!error&&<span role="status" className="catalog-results">{visible.length} de {products.length} productos</span>}</div>
    <div className="catalog-layout">
      <details className="catalog-filters" open={filtersOpen} onToggle={e=>setFiltersOpen(e.currentTarget.open)}><summary>Filtrar productos</summary><CatalogSidebar key={query} products={products} filters={filters} onApply={apply} onReset={()=>setParams({})}/></details>
      <div className="catalog-main">
        <div className="catalog-toolbar"><div className="catalog-toolbar__sort"><label htmlFor="catalog-sort">Ordenar por:</label><select id="catalog-sort" value={filters.sort} onChange={e=>{const next=new URLSearchParams(params);next.set('sort',e.target.value);setParams(next);}}><option value="relevancia">Relevancia</option><option value="precio-asc">Precio: menor a mayor</option><option value="precio-desc">Precio: mayor a menor</option><option value="nombre">Nombre</option></select></div>
          <div className="catalog-toolbar__views" role="group" aria-label="Modo de vista">{[['grid','Vista en cuadrícula',LayoutGrid],['compact','Vista compacta',List]].map(([key,label,Icon])=><button key={key} type="button" className={`view-toggle-btn ${view===key?'is-active':''}`} aria-label={label} aria-pressed={view===key} onClick={()=>setView(key)}><Icon size={17}/></button>)}</div>
        </div>
        {loading?<LoadingState/>:error?<ErrorState message={error} onRetry={load}/>:products.length===0?<EmptyDatabaseState onRetry={load}/>:visible.length===0?<div className="status-card"><div><h2>No encontramos productos</h2><p>Prueba con otra búsqueda o elimina alguno de los filtros.</p><button type="button" className="btn btn-outline" onClick={()=>setParams({})}>Ver todo el catálogo</button></div></div>:<div className={`catalog-products-grid ${view==='compact'?'catalog-products-grid--two':''}`}>{visible.map(p=><ProductCard key={p._id} product={p} onDemoAction={onDemoAction}/>)}</div>}
      </div>
    </div>
  </div></div>;
}
