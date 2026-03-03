import express from 'express';
import {
  searchShops,
  searchProducts,
  combinedSearch,
  getSuggestions,
  getPopularSearches,
} from '../../controllers/searchController.js';
import { optionalAuth } from '../../middleware/auth.js';
import { searchValidation, validate } from '../../middleware/validation.js';

const router = express.Router();

router.use(optionalAuth);

router.get('/shops', validate(searchValidation), searchShops);
router.get('/products', validate(searchValidation), searchProducts);
router.get('/combined', validate(searchValidation), combinedSearch);
router.get('/suggestions', validate(searchValidation), getSuggestions);
router.get('/popular', getPopularSearches);

export default router;