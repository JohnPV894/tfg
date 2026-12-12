import http from 'node:http';
import https from 'node:https';
import { fotoLocalProducto } from './fotosCatalogo.js';

const pageSize = 100;
const shopFilter = '(t.tosell:=:1) and (t.fk_product_type:=:0)';
const pictureTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export class DolibarrError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

// Read the complete body before parsing. Dolibarr's local PHP server closes
// connections after each response; native fetch can crash inside its parser
// when several base64 image responses are being downloaded concurrently.
function readResponse(url, key, signal) {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === 'https:' ? https : http;
    const req = transport.get(url, {
      headers: { DOLAPIKEY: key, Accept: 'application/json' },
      agent: false,
      signal,
    }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({
        status: response.statusCode,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('error', reject);
  });
}

async function request(endpoint, params = {}, { allowNotFound = false } = {}) {
  const base = process.env.DOLIBARR_API_URL?.trim();
  const key = process.env.DOLIBARR_API_KEY?.trim();

  if (!base || !key) {
    throw new DolibarrError('Configura DOLIBARR_API_URL y DOLIBARR_API_KEY en backend/.env.', 503);
  }

  let url;
  try {
    url = new URL(base.replace(/\/+$/, '') + '/' + endpoint);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    url.search = new URLSearchParams(params).toString();
  } catch {
    throw new DolibarrError('DOLIBARR_API_URL debe ser una URL HTTP o HTTPS válida.', 503);
  }

  const signal = AbortSignal.timeout(8000);
  try {
    const response = await readResponse(url, key, signal);

    if (response.status === 404 && allowNotFound) return null;
    if (response.status === 401 || response.status === 403) {
      throw new DolibarrError('Revisa la clave de Dolibarr y los permisos de lectura del usuario.');
    }
    if (response.status < 200 || response.status >= 300) {
      throw new DolibarrError('Dolibarr respondió con HTTP ' + response.status + '.');
    }
    return JSON.parse(response.body);
  } catch (error) {
    if (error instanceof DolibarrError) throw error;
    if (signal.aborted) {
      throw new DolibarrError('Dolibarr superó el tiempo de espera.', 504);
    }
    if (error instanceof SyntaxError) throw new DolibarrError('Dolibarr devolvió una respuesta que no es JSON.');
    throw new DolibarrError('No se pudo contactar con la API REST de Dolibarr.', 503);
  }
}

function asNumber(value) {
  return value == null || value === '' ? null : Number(value);
}

function isEnabled(value) {
  return value === true || value === 1 || value === '1';
}

function mapProduct(raw) {
  const options = raw.array_options ?? {};
  // The imported catalogue stores brand and category path in its private note.
  // Copy only these two fields into the public response.
  const note = String(raw.note_private ?? '');
  const brand = note.match(/^Marca:[ \t]*(.+)$/m)?.[1].trim();
  const categoryPath = note.match(/^Categoría:[ \t]*(.+)$/m)?.[1].trim();
  const [category, subcategory] = categoryPath?.split(' / ') ?? [];
  const id = String(raw.id ?? raw.rowid ?? '');
  const precioVenta = asNumber(raw.price_ttc ?? raw.price);
  const stock = asNumber(raw.stock_reel);

  if (!isProductId(id) || !raw.ref || !raw.label || !Number.isFinite(precioVenta)) {
    throw new DolibarrError('Dolibarr devolvió un producto sin identificador, referencia, nombre o precio válido.');
  }
  if (!Number.isFinite(stock)) {
    throw new DolibarrError('Dolibarr no devolvió el stock. Revisa el permiso de lectura de existencias.');
  }

  const precioBase = Math.round(precioVenta * 100);
  const precioOferta = Math.round(asNumber(options.options_precio_oferta) * 100);
  const precioAnterior = Math.round(asNumber(options.options_old_price) * 100);
  const ofertaWeb = precioOferta > 0 && precioOferta < precioBase;
  const precioActual = ofertaWeb ? precioOferta : precioBase;
  const referencia = ofertaWeb ? precioBase : precioAnterior;
  const oldPrice = Number.isFinite(referencia) && referencia > precioActual ? referencia / 100 : null;
  const isFeatured = isEnabled(options.options_featured);
  const foto = fotoLocalProducto(raw.ref, raw.label);
  return {
    _id: id,
    id,
    sku: raw.ref,
    ref: raw.ref,
    name: raw.label,
    description: raw.description ?? '',
    price: precioActual / 100,
    oldPrice,
    brand: options.options_brand || brand || '',
    category: options.options_category || category || '',
    subcategory: options.options_subcategory || subcategory || '',
    image: foto?.ruta ?? '/api/products/' + id + '/image',
    ...(foto?.orientativa && { imagenOrientativa: true }),
    stock: Math.max(0, stock),
    featured: isFeatured,
    isFeatured,
    isOffer: oldPrice !== null,
    rating: 0,
    reviewsCount: 0,
    specs: [],
    highlights: [],
    badge: '',
  };
}

export function isProductId(id) {
  return /^[1-9]\d{0,14}$/.test(id);
}

async function listPage(page, limit) {
  const result = await request('products', {
    limit, page, sortfield: 't.rowid', sortorder: 'ASC', pagination_data: 'true',
    includestockdata: 1, sqlfilters: shopFilter,
  });
  if (!Array.isArray(result?.data) || !Number.isSafeInteger(result.pagination?.page_count) ||
      result.pagination.page_count < 0 || Number(result.pagination.page) !== page) {
    throw new DolibarrError('La respuesta paginada de Dolibarr no tiene el formato esperado.');
  }
  return result;
}

export async function checkDolibarr() {
  const { data } = await listPage(0, 1);
  if (data.length) mapProduct(data[0]);
}

export async function listProducts() {
  const products = [];
  let page = 0;
  let totalPages;
  do {
    const result = await listPage(page, pageSize);
    products.push(...result.data.map(mapProduct));
    totalPages = result.pagination.page_count;
    page += 1;
  } while (page < totalPages);
  return products;
}

async function readShopProduct(id, includeStock) {
  const product = await request('products/' + id, { includestockdata: Number(includeStock) }, { allowNotFound: true });
  if (!product || !isEnabled(product.status ?? product.tosell) || String(product.type ?? product.fk_product_type) !== '0') {
    return null;
  }
  return product;
}

export async function getProduct(id) {
  const product = await readShopProduct(id, true);
  return product ? mapProduct(product) : null;
}

export async function getProductImage(id) {
  const product = await readShopProduct(id, false);
  if (!product) return null;
  const foto = fotoLocalProducto(product.ref, product.label);
  if (foto) return { rutaLocal: foto.ruta };

  const documents = await request('documents', {
    modulepart: 'product', id, sortfield: 'name', sortorder: 'asc', limit: 100,
  }, { allowNotFound: true });
  if (documents === null) return null;
  if (!Array.isArray(documents)) throw new DolibarrError('Dolibarr devolvió una lista de documentos inválida.');

  const file = documents.find(({ name }) => typeof name === 'string' &&
    !/[\\/:\u0000-\u001f]|\.\./.test(name) && /\.(?:jpe?g|png|webp|gif)$/i.test(name));
  if (!file) return null;

  // Documents are stored under the sanitized product reference in this installation.
  const filePath = typeof file.relativename === 'string' && file.relativename.endsWith('/' + file.name)
    ? file.relativename.replace(/^produit\//, '')
    : product.ref + '/' + file.name;
  if (filePath.split('/').some((part) => !part || part === '.' || part.includes('..') || /[\\:\u0000-\u001f]/.test(part))) {
    throw new DolibarrError('Dolibarr devolvió una ruta de imagen inválida.');
  }
  const image = await request('documents/download', {
    modulepart: 'product', original_file: filePath,
  }, { allowNotFound: true });
  if (!image) return null;
  if (!pictureTypes.has(image['content-type']) || image.encoding !== 'base64' || typeof image.content !== 'string') {
    throw new DolibarrError('Dolibarr devolvió una imagen con formato inválido.');
  }
  return { type: image['content-type'], bytes: Buffer.from(image.content, 'base64') };
}

