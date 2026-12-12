export const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const searchableText = p => normalize([p.name, p.sku, p.brand, p.description, p.subcategory, ...(p.highlights || []), ...(p.specs || []).map(s => `${s.label} ${s.value}`)].join(' '));
export const categoryUrl = (category = '', subcategory = '') => '/catalogo?' + new URLSearchParams({ ...(category && { category }), ...(subcategory && { subcategory }) });

export function readFilters(params) {
  return { q: params.get('q') || '', category: params.get('category') || '', subcategory: params.get('subcategory') || '', min: params.get('min') || '', max: params.get('max') || '', brands: params.getAll('brand'), specs: params.getAll('spec'), stock: params.get('stock') === '1', oferta: params.get('oferta') === '1', sort: params.get('sort') || 'relevancia' };
}

export function filterProducts(products, filters) {
  const query = normalize(filters.q).split(' ').filter(Boolean);
  const finite = v => v !== '' && v != null && Number.isFinite(Number(v));
  const result = products.filter(p => {
    const text = searchableText(p);
    return query.every(word => text.includes(word)) &&
      (!filters.category || normalize(p.category) === normalize(filters.category)) &&
      (!filters.subcategory || normalize(p.subcategory) === normalize(filters.subcategory)) &&
      (!finite(filters.min) || p.price >= Number(filters.min)) &&
      (!finite(filters.max) || p.price <= Number(filters.max)) &&
      (!filters.stock || p.stock > 0) &&
      (!filters.oferta || p.isOffer) &&
      (!filters.brands?.length || filters.brands.some(b => normalize(b) === normalize(p.brand))) &&
      (!filters.specs?.length || filters.specs.every(s => text.includes(normalize(s))));
  });
  if (filters.sort === 'precio-asc') result.sort((a,b) => a.price-b.price);
  if (filters.sort === 'precio-desc') result.sort((a,b) => b.price-a.price);
  if (filters.sort === 'nombre') result.sort((a,b) => a.name.localeCompare(b.name, 'es'));
  return result;
}
