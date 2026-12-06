import assert from 'node:assert/strict';

const site = (process.argv[2] || 'http://127.0.0.1:5173').replace(/\/$/, '');
const api = (process.argv[3] || 'http://127.0.0.1:5000').replace(/\/$/, '');
const started = Date.now();
const failures = [];
async function request(base, path, expected = 200) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, expected, `${path}: HTTP ${response.status}, esperado ${expected}`);
  return response;
}

const health = await (await request(site, '/api/health')).json();
assert.equal(health.ok, true);
assert.equal(health.name, 'dolibarr');
const { products, count } = await (await request(site, '/api/products')).json();
assert.ok(Array.isArray(products) && products.length > 0, 'El catálogo está vacío');
assert.equal(count, products.length);
assert.equal(new Set(products.map(p => p.id)).size, count, 'IDs duplicados');
assert.equal(new Set(products.map(p => p.sku)).size, count, 'Referencias duplicadas');
for (const product of products) {
  assert.ok(product.name && product.sku && /^[1-9]\d*$/.test(product.id));
  assert.ok(Number.isFinite(product.price) && product.price >= 0, `Precio: ${product.id}`);
  assert.ok(Number.isFinite(product.stock) && product.stock >= 0, `Stock: ${product.id}`);
  assert.ok(!('note_private' in product), 'No se deben publicar notas privadas');
}
console.log(`OK: conexión a Dolibarr y ${count} productos con referencias, precios y stock válidos`);

for (const index of [...new Set([0, Math.floor(count / 2), count - 1])]) {
  const product = products[index];
  const detail = await (await request(site, `/api/products/${product.id}`)).json();
  assert.deepEqual(detail.product, product, `Ficha distinta del catálogo: ${product.id}`);
}
for (const id of ['abc', '0', '-1', '01']) {
  await request(site, `/api/products/${id}`, 400);
  await request(site, `/api/products/${id}/image`, 400);
}
await request(site, '/api/products/999999999999999', 404);
await request(site, '/api/products/999999999999999/image', 404);
assert.match((await request(api, '/api/ruta-inexistente', 404)).headers.get('content-type'), /json/);
console.log('OK: fichas, identificadores inválidos y productos inexistentes');

// Limit concurrency because the local PHP development server handles one request at a time.
let next = 0;
let checked = 0;
async function checkImages() {
  while (next < count) {
    const product = products[next++];
    try {
      const response = await request(site, product.image);
      assert.match(response.headers.get('content-type') || '', /^image\/(jpeg|png|webp|gif)/);
      const bytes = new Uint8Array(await response.arrayBuffer());
      assert.ok(bytes.length > 100, `Imagen vacía: ${product.id}`);
      const magic = Buffer.from(bytes.subarray(0, 12));
      assert.ok(magic[0] === 0xff && magic[1] === 0xd8 || magic.subarray(0, 4).toString('hex') === '89504e47' || magic.subarray(0, 3).toString() === 'GIF' || magic.subarray(0, 4).toString() === 'RIFF', `Contenido de imagen inválido: ${product.id}`);
    } catch (error) { failures.push(`${product.id}: ${error.message}`); }
    checked++;
    if (checked % 20 === 0) console.log(`Imágenes comprobadas: ${checked}/${count}`);
  }
}
await Promise.all([checkImages(), checkImages()]);
assert.deepEqual(failures, [], 'Imágenes con errores');
console.log(`OK: ${count}/${count} imágenes descargables a través de la web`);
for (const base of [site, api]) {
  for (const path of ['/', '/catalogo', `/producto/${products[0].id}`, '/carrito', '/acceso']) {
    const page = await (await request(base, path)).text();
    assert.ok(page.includes('id="root"'), `No se sirve React en ${base}${path}`);
  }
}
console.log(`OK: rutas de React en desarrollo y versión compilada. Total: ${((Date.now() - started) / 1000).toFixed(1)} s`);
