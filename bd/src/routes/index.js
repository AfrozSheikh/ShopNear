import express from 'express';
import authRoutes from './v1/authRoutes.js';
import shopRoutes from './v1/shopRoutes.js';
import productRoutes from './v1/productRoutes.js';
import inventoryRoutes from './v1/inventoryRoutes.js';
import searchRoutes from './v1/searchRoutes.js';
import orderRoutes from './v1/orderRoutes.js';
import paymentRoutes from './v1/paymentRoutes.js';
import adminRoutes from './v1/adminRoutes.js';

const router = express.Router();

// API versioning
router.use('/auth', authRoutes);
router.use('/shops', shopRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/search', searchRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'ShopNear API is running',
    timestamp: new Date().toISOString(),
  });
});

export default router;