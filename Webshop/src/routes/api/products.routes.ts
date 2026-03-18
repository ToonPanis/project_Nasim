import { Router } from 'express';
import {
  getAllProducts,
  getProductById,
  getCategories,
  getProductsByCategory
} from '../../controllers/products.controller';

const router = Router();

// API endpoints
router.get('/products', getAllProducts);
router.get('/products/:id', getProductById);
router.get('/categories', getCategories);
router.get('/categories/:slug/products', getProductsByCategory);

export default router;
