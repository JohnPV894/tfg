import { Router } from 'express';
import {
  getHealth,
  getImage,
  getProductById,
  getProductReviews,
  getProducts,
} from '../controllers/productController.js';

const router = Router();

router.get('/health', getHealth);
router.get('/products', getProducts);
router.get('/products/:id/image', getImage);
router.get('/products/:id/reviews', getProductReviews);
router.get('/products/:id', getProductById);

export default router;
