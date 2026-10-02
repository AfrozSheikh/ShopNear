import express from 'express';
import { param, query } from 'express-validator';
import { validate } from '../../middleware/validation.js';
import { listResearch, getResearch, getResearchCsv } from '../../controllers/researchController.js';

const router = express.Router();

// Public and read-only: published reports' stored aggregates. Nothing here
// runs a calculation or accepts a query against the data.
const slug = param('slug').matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).isLength({ max: 120 }).withMessage('Invalid report');
const slugQuery = (name) => query(name).optional().matches(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u).isLength({ max: 80 });

router.get('/', validate([slugQuery('city'), slugQuery('state'), query('category').optional().isMongoId(), query('limit').optional().isInt({ min: 1, max: 100 })]), listResearch);
router.get('/:slug/data.csv', validate([slug]), getResearchCsv);
router.get('/:slug', validate([slug]), getResearch);

export default router;
