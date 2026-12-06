import {
  checkDolibarr,
  DolibarrError,
  getProduct,
  getProductImage,
  isProductId,
  listProducts,
} from '../services/dolibarrService.js';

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
    const products = await listProducts();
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
  return res.json({ product });
});

export const getImage = withProductId(async (id, res) => {
  const image = await getProductImage(id);
  if (!image) return res.status(404).end();
  return res.set('X-Content-Type-Options', 'nosniff').type(image.type).send(image.bytes);
});
