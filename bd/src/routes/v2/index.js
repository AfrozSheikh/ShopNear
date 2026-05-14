import express from 'express';
import adminCatalogRoutes from './adminCatalogRoutes.js';
import publicCatalogRoutes from './publicCatalogRoutes.js';
import shopCatalogRoutes from './shopCatalogRoutes.js';
import shopInventoryRoutes from './shopInventoryRoutes.js';

const router = express.Router();

router.use('/admin/catalog', adminCatalogRoutes);
router.use('/catalog', publicCatalogRoutes);
router.use('/shops/:shopId/catalog', shopCatalogRoutes);
router.use('/shops/:shopId/inventory', shopInventoryRoutes);

export default router;
