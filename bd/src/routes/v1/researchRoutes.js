import express from 'express';
import { param, query } from 'express-validator';
import { listResearch, getResearch, downloadResearchCsv } from '../../controllers/researchController.js';
import { validate } from '../../middleware/validation.js';
import rateLimiters from '../../middleware/rateLimiter.js';

const router = express.Router();

// Public, read-only: published snapshots of aggregated results. There is no
// endpoint that runs a calculation or accepts a query; that is admin-only.
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slugQuery = (name) => query(name).optional().isString().isLength({ max: 60 }).matches(SLUG).withMessage(`Invalid ${name}`);
const slugParam = param('slug').isString().isLength({ max: 80 }).matches(SLUG).withMessage('Invalid research');

router.get('/', validate([slugQuery('category'), slugQuery('state'), slugQuery('city'), query('limit').optional().isInt({ min: 1, max: 50 }).toInt()]), listResearch);
router.get('/:slug', validate([slugParam]), getResearch);
router.get('/:slug/data.csv', rateLimiters.search, validate([slugParam]), downloadResearchCsv);

export default router;
