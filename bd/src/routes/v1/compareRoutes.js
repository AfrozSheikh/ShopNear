import express from 'express';
import { param, query, oneOf } from 'express-validator';
import { validate } from '../../middleware/validation.js';
import { getComparison, getPopularComparisons } from '../../controllers/comparisonController.js';
import {
  COMPARISON_SEGMENT_MAX_LENGTH,
  COMPARISON_TYPES,
  RELATED_COMPARISONS_LIMIT,
} from '../../config/comparison.js';

const router = express.Router();

// Public and read-only. Rate limited in app.js (rateLimiters.search), and every
// item is checked against the same visibility rules as its own public page.

router.get(
  '/popular',
  validate([
    oneOf(
      [query('productId').isMongoId(), query('subcategoryId').isMongoId()],
      { message: 'Provide a valid productId or subcategoryId' }
    ),
    query('limit').optional().isInt({ min: 1, max: RELATED_COMPARISONS_LIMIT }).toInt(),
  ]),
  getPopularComparisons
);

router.get(
  '/:type/:segment',
  validate([
    param('type').isIn(COMPARISON_TYPES).withMessage('Unknown comparison type'),
    param('segment')
      .isLength({ min: 3, max: COMPARISON_SEGMENT_MAX_LENGTH })
      .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .withMessage('Invalid comparison URL'),
  ]),
  getComparison
);

export default router;
