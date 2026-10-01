import express from 'express';
import { getSitemapIndex, getSitemapFile } from '../../controllers/seoController.js';

const router = express.Router();

// Public — fetched by search engines through the frontend's /sitemap.xml proxy.
router.get('/sitemap.xml', getSitemapIndex);
router.get('/sitemaps/:file', getSitemapFile);

export default router;
