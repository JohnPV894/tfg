import {
  checkDolibarr,
  DolibarrError,
  getProduct,
  getProductImage,
  isProductId,
  listProducts,
} from '../services/dolibarrService.js';
import { listReviews, reviewSummaries } from '../services/reviewService.js';

function withRating(product, summary) {
  const { rating, reviewsCount } = summary;
  return { ...product, rating, reviewsCount };
}

function sendError(res, error) {
  const known = error instanceof DolibarrError;
  if (!known) console.error('Error inesperado al consultar Dolibarr:', error);
  return res.status(known ? error.status : 500).json({
    error: 'Error al consultar Dolibarr',
    message: known ? error.message : 'Ocurrió un error al consultar el catálogo.',
  });
}

function withProductId(handler) {
  return async (req, res) => {
    const { id } = req.params;
    if (!isProductId(id)) {
      return res.status(400).json({
        error: 'Identificador inválido',
        message: 'El identificador debe ser un ID numérico de producto de Dolibarr.',
      });
    }

    try {
      return await handler(id, res);
    } catch (error) {
      return sendError(res, error);
    }
  };
}

export async function getHealth(_req, res) {
  try {
    await checkDolibarr();
    return res.json({ ok: true, database: 'connected', name: 'dolibarr' });
  } catch (error) {
    return res.status(503).json({
      ok: false,
      database: 'disconnected',
      name: 'dolibarr',
      message: error instanceof DolibarrError ? error.message : 'Falló la comprobación de Dolibarr.',
    });
  }
}

export async function getProducts(_req, res) {
  try {
    const catalog = await listProducts();
    const summaries = await reviewSummaries(catalog.map(product => product.id));
    const products = catalog.map(product => withRating(product, summaries.get(product.id)));
    return res.json({ count: products.length, products });
  } catch (error) {
    return sendError(res, error);
  }
}

export const getProductById = withProductId(async (id, res) => {
  const product = await getProduct(id);
  if (!product) {
    return res.status(404).json({
      error: 'Producto no encontrado',
      message: 'No existe un producto a la venta con ese identificador.',
    });
  }
  const summaries = await reviewSummaries([id]);
  return res.json({ product: withRating(product, summaries.get(id)) });
});

export async function getProductReviews(req, res) {
  const { id } = req.params;
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  if (!isProductId(id) || !Number.isSafeInteger(offset) || offset < 0) {
    return res.status(400).json({ message: 'Producto o página de reseñas inválidos.' });
  }
  try {
    const [summaries, page] = await Promise.all([reviewSummaries([id]), listReviews(id, offset)]);
    return res.json({ summary: summaries.get(id), ...page });
  } catch (error) {
    console.error('Error al consultar reseñas:', error);
    return res.status(500).json({ message: 'No se pudieron cargar las reseñas.' });
  }
}

export const getImage = withProductId(async (id, res) => {
  const image = await getProductImage(id);
  if (!image) return res.status(404).end();
  if (image.rutaLocal) return res.set('Cache-Control', 'no-store').redirect(image.rutaLocal);
  return res.set('X-Content-Type-Options', 'nosniff').type(image.type).send(image.bytes);
});
