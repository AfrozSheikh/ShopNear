import express from 'express';
import { param, query } from 'express-validator';
import mongoose from 'mongoose';
import catchAsync from '../../utils/catchAsync.js';
import comparisonService from '../../services/comparisonService.js';
import { validate } from '../../middleware/validation.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import { COMPARISON } from '../../config/constants.js';

const router = express.Router();

/**
 * GET /compare/:type?ids=a,b[,c,d]
 * Public: returns only items that are publicly listed. The ids are parsed,
 * de-duplicated and sorted so A,B and B,A are the same comparison.
 */
router.get(
  '/:type',
  rateLimiters.search,
  validate([
    param('type').isIn(COMPARISON.TYPES).withMessage(`type must be one of ${COMPARISON.TYPES.join(', ')}`),
    query('ids')
      .isString().withMessage('ids must be a comma-separated list')
      .isLength({ max: 25 * COMPARISON.MAX_ITEMS + COMPARISON.MAX_ITEMS })
      .customSanitizer((value) => [...new Set(String(value).split(',').map((id) => id.trim().toLowerCase()).filter(Boolean))].sort())
      .custom((ids) => ids.length >= COMPARISON.MIN_ITEMS && ids.length <= COMPARISON.MAX_ITEMS)
      .withMessage(`Compare between ${COMPARISON.MIN_ITEMS} and ${COMPARISON.MAX_ITEMS} different items`)
      .custom((ids) => ids.every((id) => mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/.test(id)))
      .withMessage('Invalid item id'),
  ]),
  catchAsync(async (req, res) => {
    const data = await comparisonService.compare(req.params.type, req.query.ids);
    res.set('Cache-Control', 'public, max-age=60').status(200).json({ status: 'success', data });
  })
);

export default router;
