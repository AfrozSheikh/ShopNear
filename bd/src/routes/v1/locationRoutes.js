import express from 'express';
import { param, query } from 'express-validator';
import { validate } from '../../middleware/validation.js';
import {
  getLocations,
  getStateLocation,
  getCityLocation,
  getCityCategoryLocation,
} from '../../controllers/locationController.js';
import { SLUG_PATTERN } from '../../utils/locationNames.js';
import { LOCATION_RULES } from '../../services/locationService.js';

const router = express.Router();

const slugParam = (name) =>
  param(name)
    .isLength({ min: 1, max: 80 }).withMessage(`Invalid ${name}`)
    .bail()
    .custom((value) => SLUG_PATTERN.test(value)).withMessage(`Invalid ${name}`);

const pageQuery = query('page')
  .optional()
  .isInt({ min: 1, max: LOCATION_RULES.maxPage }).withMessage(`page must be 1-${LOCATION_RULES.maxPage}`)
  .toInt();

// Public, read-only: everything here is already visible on public shop,
// product and service pages.
router.get('/', getLocations);
router.get('/:state', validate([slugParam('state'), pageQuery]), getStateLocation);
router.get('/:state/:city', validate([slugParam('state'), slugParam('city'), pageQuery]), getCityLocation);
router.get(
  '/:state/:city/:category',
  validate([slugParam('state'), slugParam('city'), slugParam('category'), pageQuery]),
  getCityCategoryLocation
);

export default router;
