import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import authRoutes from './v1/authRoutes.js';
import shopRoutes from './v1/shopRoutes.js';
import productRoutes from './v1/productRoutes.js';
import inventoryRoutes from './v1/inventoryRoutes.js';
import searchRoutes from './v1/searchRoutes.js';
import orderRoutes from './v1/orderRoutes.js';
import paymentRoutes from './v1/paymentRoutes.js';
import creditAccountRoutes from './v1/creditAccountRoutes.js';
import adminRoutes from './v1/adminRoutes.js';
import serviceRoutes from './v1/serviceRoutes.js';
import appointmentRoutes from './v1/appointmentRoutes.js';
import trendingRoutes from './v1/trendingRoutes.js';
import notificationRoutes from './v1/notificationRoutes.js';
import deliveryRoutes from './v1/deliveryRoutes.js';
import seoRoutes from './v1/seoRoutes.js';
import locationRoutes from './v1/locationRoutes.js';
import compareRoutes from './v1/compareRoutes.js';
import referralRoutes from './v1/referralRoutes.js';
import researchRoutes from './v1/researchRoutes.js';
import contentRoutes from './v1/contentRoutes.js';
import { startAiBulkWorker } from '../services/ai/content/bulkService.js';
import { startMarketStatsJob } from '../services/research/marketStatsJob.js';
import trendingService from '../services/trendingService.js';
import productProjectionService from '../services/projections/productProjectionService.js';

const router = express.Router();

// API versioning
router.use('/auth', authRoutes);
router.use('/shops', shopRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/search', searchRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/credit-accounts', creditAccountRoutes);
router.use('/admin', adminRoutes);
router.use('/services', serviceRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/trending', trendingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/delivery', deliveryRoutes);
router.use('/locations', locationRoutes);
router.use('/compare', compareRoutes);
router.use('/seo', seoRoutes);
router.use('/referrals', referralRoutes);
router.use('/research', researchRoutes);
router.use('/content', contentRoutes);

// ── Start trending background job once DB is ready ──────────────────────────
mongoose.connection.once('open', () => {
  trendingService.startBackgroundJob();
  // Daily price/stock summaries: the history price-trend research needs.
  startMarketStatsJob();
  // Bulk AI generation jobs (idle unless AI_BULK_GENERATION_ENABLED).
  startAiBulkWorker();
});

// Public platform stats
router.get('/stats', async (req, res) => {
  try {
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch =
      await productProjectionService.getPublicProductVisibilityMatch();

    const [totalShops, totalProducts, totalCustomers] = await Promise.all([
      Shop.countDocuments({ status: 'approved', isActive: true }),
      Product.aggregate([
        {
          $match: {
            isActive: true,
            ...visibilityMatch,
          },
        },
        {
          $lookup: {
            from: 'shops',
            localField: 'shop',
            foreignField: '_id',
            as: 'shop',
          },
        },
        { $unwind: '$shop' },
        {
          $match: {
            'shop.status': 'approved',
            'shop.isActive': true,
          },
        },
        { $count: 'total' },
      ]).then((result) => result[0]?.total || 0),
      User.countDocuments({ role: 'customer', isActive: true }),
    ]);
    res.status(200).json({
      status: 'success',
      data: { totalShops, totalProducts, totalCustomers },
    });
  } catch {
    res.status(200).json({
      status: 'success',
      data: { totalShops: 0, totalProducts: 0, totalCustomers: 0 },
    });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Buyntra API is running',
    timestamp: new Date().toISOString(),
  });
});

export default router;
