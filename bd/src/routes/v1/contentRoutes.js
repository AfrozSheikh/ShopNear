import express from 'express';
import { param, query } from 'express-validator';
import { validate } from '../../middleware/validation.js';
import { getPublishedContent } from '../../controllers/aiContentController.js';
import { ENTITY_TYPES } from '../../services/ai/content/sources.js';

const router = express.Router();

// Public and read-only: AI-assisted content an admin has reviewed and
// published. Never triggers a generation.
router.get(
  '/:entityType',
  validate([
    param('entityType').isIn(ENTITY_TYPES),
    query('id').isString().isLength({ min: 1, max: 160 }).matches(/^[\p{L}\p{N}]+(?:[-/][\p{L}\p{N}]+)*$/u),
  ]),
  getPublishedContent
);

export default router;
