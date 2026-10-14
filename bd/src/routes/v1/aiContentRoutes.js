import express from 'express';
import { query } from 'express-validator';
import { getPublishedAiContent } from '../../controllers/aiContentController.js';
import { validate } from '../../middleware/validation.js';
import { AI_CONTENT_MATRIX } from '../../config/ai.js';

const router = express.Router();

/**
 * Entity ids per type, as used by services/ai/sources.js:
 *   product/shop/service  ObjectId
 *   category              catalog slug, optionally "/sub"
 *   location              "state/city" or "state/city/category"
 *   comparison            "products:<id>-vs-<id>"
 *   research              slug
 */
export const ENTITY_ID = {
  product: /^[a-f\d]{24}$/i,
  shop: /^[a-f\d]{24}$/i,
  service: /^[a-f\d]{24}$/i,
  category: /^[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  location: /^[a-z0-9-]+\/[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  comparison: /^(products|services|shops):[a-f\d]{24}(-vs-[a-f\d]{24}){1,3}$/i,
  research: /^[a-z0-9]+(-[a-z0-9]+)*$/,
};

export const entityIdValidator = (field, typeField, location = query) =>
  location(field).isString().isLength({ max: 200 }).custom((value, { req }) => {
    const type = (location === query ? req.query : req.body)[typeField];
    if (!ENTITY_ID[type]?.test(value)) throw new Error('Invalid id for this type');
    return true;
  });

// Public, read-only: published content only; never triggers generation.
router.get('/', validate([
  query('type').isIn(Object.keys(AI_CONTENT_MATRIX)).withMessage('Invalid type'),
  entityIdValidator('id', 'type'),
]), getPublishedAiContent);

export default router;
