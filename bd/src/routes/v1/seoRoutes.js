import express from 'express';
import { param } from 'express-validator';
import { getSitemapIndex, getSitemapFile } from '../../controllers/seoController.js';
import catchAsync from '../../utils/catchAsync.js';
import { validate } from '../../middleware/validation.js';
import programmaticSeoService from '../../services/programmaticSeoService.js';

const router = express.Router();

// Public — fetched by search engines through the frontend's /sitemap.xml proxy.
router.get('/sitemap.xml', getSitemapIndex);
router.get('/sitemaps/:file', getSitemapFile);

// Public — data for the programmatic catalog and brand pages. Slugs are
// checked before any lookup; unknown or empty pages answer 404.
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const slug = (name) => param(name).isString().isLength({ max: 80 }).matches(SLUG).withMessage(`Invalid ${name}`);
const ok = (res, data) => res.set('Cache-Control', 'public, max-age=300').status(200).json({ status: 'success', data });

router.get('/pages', catchAsync(async (req, res) => ok(res, { pages: await programmaticSeoService.getLinkIndex() })));
router.get('/pages/category/:category', validate([slug('category')]),
  catchAsync(async (req, res) => ok(res, await programmaticSeoService.getCategoryPage(req.params.category))));
router.get('/pages/category/:category/:subcategory', validate([slug('category'), slug('subcategory')]),
  catchAsync(async (req, res) => ok(res, await programmaticSeoService.getCategoryPage(req.params.category, req.params.subcategory))));
router.get('/pages/brand/:brand', validate([slug('brand')]),
  catchAsync(async (req, res) => ok(res, await programmaticSeoService.getBrandPage(req.params.brand))));

export default router;
