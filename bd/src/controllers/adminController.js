import catchAsync from '../utils/catchAsync.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Order from '../models/Order.js';
import Service from '../models/Service.js';
import Appointment from '../models/Appointment.js';
import CreditAccount from '../models/CreditAccount.js';
import Payment from '../models/Payment.js';
import AuditLog from '../models/AuditLog.js';
import AuditService from '../services/auditService.js';
import shopService from '../services/shopService.js';
import contentHealthService from '../services/contentHealthService.js';
import serviceService from '../services/serviceService.js';
import AppError from '../utils/AppError.js';
import { ORDER_STATUS, SHOP_STATUS, SERVICE_STATUS, APPOINTMENT_STATUS } from '../config/constants.js';
import { escapeRegex } from '../utils/catalog.js';

export const getDashboardStats = catchAsync(async (req, res, next) => {
  // Last 6 months range
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    totalUsers,
    totalShops,
    totalOrders,
    pendingShops,
    totalRevenue,
    recentOrders,
    monthlyOrders,
    orderStatusCounts,
    totalFavorites,
    pendingServices,
  ] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Shop.countDocuments({ isActive: true }),
    Order.countDocuments(),
    Shop.countDocuments({ status: SHOP_STATUS.PENDING }),
    Order.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('customer', 'fullName email')
      .populate('shop', 'name')
      .lean(),
    // Monthly orders + revenue for last 6 months
    Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    // Order status breakdown for pie chart
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $unwind: { path: '$favoriteShops', preserveNullAndEmptyArrays: false } },
      { $count: 'total' },
    ]),
    Service.countDocuments({ status: SERVICE_STATUS.UNVERIFIED }),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const chartData = monthlyOrders.map((m) => ({
    name: monthNames[m._id.month - 1],
    orders: m.orders,
    revenue: m.revenue,
  }));

  const pieData = orderStatusCounts.map((s) => ({
    name: s._id.charAt(0).toUpperCase() + s._id.slice(1),
    value: s.count,
  }));

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        totalUsers,
        totalShops,
        totalOrders,
        pendingShops,
        pendingServices,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalFavorites: totalFavorites[0]?.total || 0,
        recentOrders,
        chartData,
        pieData,
      },
    },
  });
});

export const getAnalyticsOverview = catchAsync(async (req, res, next) => {
  const completedMatch = { status: ORDER_STATUS.COMPLETED };
  const sixMonthsAgo = new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1);

  const [
    completedOrders,
    totalOrders,
    activeShops,
    totalRevenue,
    repeatCustomers,
    totalFavorites,
    topProducts,
    topShops,
    salesByCategory,
    topCustomers,
    mostFavoritedShops,
    monthlyPerformance,
    orderStatusBreakdown,
  ] = await Promise.all([
    Order.countDocuments(completedMatch),
    Order.countDocuments(),
    Shop.countDocuments({ isActive: true, status: SHOP_STATUS.APPROVED }),
    Order.aggregate([
      { $match: completedMatch },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    Order.aggregate([
      { $match: completedMatch },
      { $group: { _id: '$customer', ordersCount: { $sum: 1 } } },
      { $match: { ordersCount: { $gt: 1 } } },
      { $count: 'total' },
    ]),
    User.aggregate([
      { $unwind: { path: '$favoriteShops', preserveNullAndEmptyArrays: false } },
      { $count: 'total' },
    ]),
    Order.aggregate([
      { $match: completedMatch },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.totalPrice' },
          orderIds: { $addToSet: '$_id' },
          shopId: { $first: '$shop' },
        },
      },
      { $sort: { quantitySold: -1, revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'shops',
          localField: 'shopId',
          foreignField: '_id',
          as: 'shop',
        },
      },
      { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          productId: '$_id',
          name: 1,
          quantitySold: 1,
          revenue: 1,
          orderCount: { $size: '$orderIds' },
          shop: {
            _id: '$shop._id',
            name: '$shop.name',
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: completedMatch },
      { $unwind: '$items' },
      {
        $group: {
          _id: { shop: '$shop', order: '$_id' },
          totalAmount: { $first: '$totalAmount' },
          itemsSold: { $sum: '$items.quantity' },
        },
      },
      {
        $group: {
          _id: '$_id.shop',
          revenue: { $sum: '$totalAmount' },
          ordersCount: { $sum: 1 },
          itemsSold: { $sum: '$itemsSold' },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
      { $sort: { revenue: -1, ordersCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'shops',
          localField: '_id',
          foreignField: '_id',
          as: 'shop',
        },
      },
      { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          shopId: '$_id',
          name: '$shop.name',
          city: '$shop.address.city',
          businessCategory: '$shop.businessCategory',
          revenue: 1,
          ordersCount: 1,
          itemsSold: 1,
          averageOrderValue: 1,
        },
      },
    ]),
    Order.aggregate([
      { $match: completedMatch },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$product.category', 'uncategorized'] },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.totalPrice' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 6 },
      {
        $project: {
          _id: 0,
          category: '$_id',
          quantitySold: 1,
          revenue: 1,
        },
      },
    ]),
    Order.aggregate([
      { $match: completedMatch },
      {
        $group: {
          _id: '$customer',
          totalSpent: { $sum: '$totalAmount' },
          ordersCount: { $sum: 1 },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
      { $sort: { totalSpent: -1, ordersCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'customer',
        },
      },
      { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          customerId: '$_id',
          fullName: '$customer.fullName',
          email: '$customer.email',
          totalSpent: 1,
          ordersCount: 1,
          averageOrderValue: 1,
        },
      },
    ]),
    User.aggregate([
      { $unwind: '$favoriteShops' },
      {
        $group: {
          _id: '$favoriteShops.shop',
          favoritesCount: { $sum: 1 },
        },
      },
      { $sort: { favoritesCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'shops',
          localField: '_id',
          foreignField: '_id',
          as: 'shop',
        },
      },
      { $unwind: { path: '$shop', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          shopId: '$_id',
          name: '$shop.name',
          city: '$shop.address.city',
          businessCategory: '$shop.businessCategory',
          favoritesCount: 1,
        },
      },
    ]),
    Order.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          orders: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $eq: ['$status', ORDER_STATUS.COMPLETED] }, '$totalAmount', 0],
            },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const revenue = totalRevenue[0]?.total || 0;
  const completionRate = totalOrders ? (completedOrders / totalOrders) * 100 : 0;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  res.status(200).json({
    status: 'success',
    data: {
      summary: {
        completedOrders,
        totalOrders,
        activeShops,
        totalRevenue: revenue,
        averageOrderValue: completedOrders ? revenue / completedOrders : 0,
        completionRate,
        repeatCustomers: repeatCustomers[0]?.total || 0,
        totalFavorites: totalFavorites[0]?.total || 0,
      },
      topProducts,
      topShops,
      salesByCategory,
      topCustomers,
      mostFavoritedShops,
      monthlyPerformance: monthlyPerformance.map((entry) => ({
        name: monthNames[entry._id.month - 1],
        orders: entry.orders,
        revenue: entry.revenue,
      })),
      orderStatusBreakdown: orderStatusBreakdown.map((entry) => ({
        name: entry._id,
        value: entry.count,
      })),
    },
  });
});

export const getUsers = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20, role, search } = req.query;
  const skip = (page - 1) * limit;

  const filter = {};
  
  if (role) {
    filter.role = role;
  }

  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password -refreshToken -emailOTP')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

export const updateUserStatus = catchAsync(async (req, res, next) => {
  const { userId } = req.params;
  const { isActive } = req.body;

  if (isActive === undefined) {
    return next(new AppError('Please provide isActive status', 400));
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { isActive },
    { new: true }
  ).select('-password -refreshToken -emailOTP');

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  res.status(200).json({
    status: 'success',
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
    data: { user },
  });
});

export const getAuditLogs = catchAsync(async (req, res, next) => {
  const result = await AuditService.getSystemActivity(req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getAuditSummary = catchAsync(async (req, res, next) => {
  const { period } = req.query;
  
  const summary = await AuditService.getActivitySummary(period);

  res.status(200).json({
    status: 'success',
    data: { summary },
  });
});

export const getSystemHealth = catchAsync(async (req, res, next) => {
  const processUptime = process.uptime();
  const memUsage = process.memoryUsage();

  const [dbStatus, totalUsers, activeShops, pendingOrders, totalOrders] = await Promise.all([
    checkDatabaseHealth(),
    User.countDocuments({ isActive: true }),
    Shop.countDocuments({ isActive: true, status: SHOP_STATUS.APPROVED }),
    Order.countDocuments({ status: 'requested' }),
    Order.countDocuments(),
  ]);

  const health = {
    status: dbStatus === 'healthy' ? 'healthy' : 'degraded',
    timestamp: new Date(),
    uptime: processUptime,
    process: {
      heapUsedMB: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
      rssMB: Math.round(memUsage.rss / 1024 / 1024),
    },
    services: {
      database: dbStatus,
      // The API is healthy by definition if it answered this request. Storage,
      // payment and email are not actively checked, so they are not reported.
      api: 'healthy',
    },
    metrics: {
      totalUsers,
      activeShops,
      pendingOrders,
      totalOrders,
    },
  };

  res.status(200).json({
    status: 'success',
    data: health,
  });
});

async function checkDatabaseHealth() {
  try {
    await mongoose.connection.db.admin().ping();
    return 'healthy';
  } catch (error) {
    return 'unhealthy';
  }
}

export const cleanupOldLogs = catchAsync(async (req, res, next) => {
  const { days = 90 } = req.query;
  
  const result = await AuditService.cleanOldLogs(parseInt(days));

  res.status(200).json({
    status: 'success',
    message: `Cleaned up ${result.deletedCount} old log entries`,
    data: result,
  });
});

export const getAllShops = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, owner } = req.query;
  const skip = (page - 1) * limit;

  const filter = {};
  
  if (status && status !== 'all') {
    filter.status = status;
  }

  if (owner) {
    filter.owner = owner;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { 'address.city': { $regex: search, $options: 'i' } },
    ];
  }

  const [shops, total] = await Promise.all([
    Shop.find(filter)
      .populate('owner', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Shop.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      shops,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

export const getAllServices = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20, status, search, owner } = req.query;
  const skip = (page - 1) * limit;

  const filter = {};
  
  if (status && status !== 'all') {
    filter.status = status;
  }

  if (owner) {
    filter.owner = owner;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('owner', 'fullName email phone')
      .populate('shop', 'name address contactNumber images rating businessType isActive status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Service.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

export const deleteUser = catchAsync(async (req, res, next) => {
  const { userId } = req.params;

  const user = await User.findById(userId);
  if (!user) {
    return next(new AppError('User not found', 404));
  }

  // Prevent admin from deleting themselves
  if (user._id.toString() === req.user._id.toString()) {
    return next(new AppError('You cannot delete your own admin account', 400));
  }

  const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
  const session = useTransaction ? await mongoose.startSession() : null;
  if (session) session.startTransaction();

  try {
    // 1. Find all shops owned by this user
    const shops = await Shop.find({ owner: userId }).session(session);
    const shopIds = shops.map(shop => shop._id);

    // 2. Delete each shop using shopService to trigger cascading deletes
    for (const shop of shops) {
      await shopService.deleteShop(shop._id, req.user._id, true);
    }

    // 3. Find all standalone and shop services owned by this user
    const services = await Service.find({ owner: userId }).session(session);
    const serviceIds = services.map(s => s._id);

    // 4. Delete all appointments for these services
    if (serviceIds.length > 0) {
      await Appointment.deleteMany({ service: { $in: serviceIds } }).session(session);
    }

    // 5. Delete all services owned by the user
    await Service.deleteMany({ owner: userId }).session(session);

    // 6. Delete all appointments where this user is the customer
    await Appointment.deleteMany({ customer: userId }).session(session);

    // 7. Delete all credit accounts where this user is the customer
    await CreditAccount.deleteMany({ customer: userId }).session(session);

    // 8. Delete all orders where this user is the customer
    await Order.deleteMany({ customer: userId }).session(session);

    // 9. Delete all payments made by this user
    await Payment.deleteMany({ user: userId }).session(session);

    // 10. Pull deleted shops from other users' favoriteShops list
    if (shopIds.length > 0) {
      await User.updateMany(
        {},
        { $pull: { favoriteShops: { shop: { $in: shopIds } } } }
      ).session(session);
    }

    // 11. Delete the user
    await User.findByIdAndDelete(userId).session(session);

    // Audit log
    await AuditLog.log({
      user: { _id: req.user._id, email: req.user.email, role: req.user.role },
      action: 'delete',
      entityType: 'User',
      entityId: user._id,
      changes: { before: user.toObject(), after: null },
      metadata: { method: 'deleteUser', deletedShops: shopIds },
    }, session);

    if (session) await session.commitTransaction();

    res.status(200).json({
      status: 'success',
      message: 'User and all associated data deleted successfully',
    });
  } catch (error) {
    if (session) await session.abortTransaction();
    throw error;
  } finally {
    if (session) session.endSession();
  }
});

export const deleteShop = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;

  const shop = await Shop.findById(shopId);
  if (!shop) {
    return next(new AppError('Shop not found', 404));
  }

  // Delete the shop using shopService to handle cascading
  await shopService.deleteShop(shopId, req.user._id, true);

  res.status(200).json({
    status: 'success',
    message: 'Shop and all associated data deleted successfully',
  });
});

export const deleteService = catchAsync(async (req, res, next) => {
  const { serviceId } = req.params;

  const service = await Service.findById(serviceId);
  if (!service) {
    return next(new AppError('Service not found', 404));
  }

  // Delete the service using serviceService
  await serviceService.deleteService(serviceId, req.user._id, true);

  res.status(200).json({
    status: 'success',
    message: 'Service and all associated data deleted successfully',
  });
});

// ─── Read-only Admin Observatory ──────────────────────────────────────────────

/**
 * GET /admin/shops/:shopId
 * Full shop detail including owner info, order/revenue stats, service count.
 */
export const getShopById = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(shopId)) {
    return next(new AppError('Invalid shop ID', 400));
  }

  const shop = await Shop.findById(shopId)
    .populate('owner', 'fullName email phone role isActive createdAt')
    .lean();

  if (!shop) {
    return next(new AppError('Shop not found', 404));
  }

  // Aggregate order stats for this shop
  const [orderStats, serviceCount] = await Promise.all([
    Order.aggregate([
      { $match: { shop: shop._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] },
          },
        },
      },
    ]),
    Service.countDocuments({ shop: shopId }),
  ]);

  const totalOrders = orderStats.reduce((sum, s) => sum + s.count, 0);
  const totalRevenue = orderStats.reduce((sum, s) => sum + s.revenue, 0);
  const statusBreakdown = {};
  orderStats.forEach((s) => { statusBreakdown[s._id] = s.count; });

  res.status(200).json({
    status: 'success',
    data: {
      shop,
      stats: {
        totalOrders,
        totalRevenue,
        statusBreakdown,
        serviceCount,
      },
    },
  });
});

/**
 * GET /admin/shops/:shopId/orders
 * Paginated orders for a specific shop with status/date filters.
 */
export const getShopOrders = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { page = 1, limit = 20, status, search, from, to } = req.query;

  if (!mongoose.Types.ObjectId.isValid(shopId)) {
    return next(new AppError('Invalid shop ID', 400));
  }

  const skip = (page - 1) * limit;
  const filter = { shop: new mongoose.Types.ObjectId(shopId) };

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  if (search) {
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
    ];
  }

  const [orders, total, statusCounts] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'fullName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: { shop: new mongoose.Types.ObjectId(shopId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts = {};
  statusCounts.forEach((s) => { counts[s._id] = s.count; });

  res.status(200).json({
    status: 'success',
    data: {
      orders,
      statusCounts: counts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * GET /admin/orders/:orderId  (or /admin/shops/:shopId/orders/:orderId)
 * Full order detail: items, customer, shop, delivery, payment, status history.
 */
export const getOrderById = catchAsync(async (req, res, next) => {
  const { orderId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return next(new AppError('Invalid order ID', 400));
  }

  const order = await Order.findById(orderId)
    .populate('customer', 'fullName email phone')
    .populate('shop', 'name address contactNumber email businessCategory businessType rating isDeliveryAvailable deliveryCharge')
    .populate('acceptedBy', 'fullName email')
    .populate('rejectedBy', 'fullName email')
    .populate('cancelledBy', 'fullName email')
    .populate('statusHistory.updatedBy', 'fullName email role')
    .lean();

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  // Fetch related payments (Payment model is already statically imported)
  const payments = await Payment.find({ order: orderId })
    .select('amount status method gatewayDetails referenceNumber createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    status: 'success',
    data: { order, payments },
  });
});

/**
 * GET /admin/shops/:shopId/services
 * All services of a specific shop.
 */
export const getShopServices = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { page = 1, limit = 20, status } = req.query;

  if (!mongoose.Types.ObjectId.isValid(shopId)) {
    return next(new AppError('Invalid shop ID', 400));
  }

  const skip = (page - 1) * limit;
  const filter = { shop: shopId };

  if (status && status !== 'all') {
    filter.status = status;
  }

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('owner', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Service.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      services,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});

/**
 * GET /admin/orders
 * Platform-wide paginated orders with shop/status/date/search filters.
 */
export const getAllOrdersAdmin = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 20, status, shopId, search, from, to, fulfillmentType } = req.query;
  const skip = (page - 1) * limit;

  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (fulfillmentType && fulfillmentType !== 'all') filter.fulfillmentType = fulfillmentType;

  if (shopId && mongoose.Types.ObjectId.isValid(shopId)) {
    filter.shop = new mongoose.Types.ObjectId(shopId);
  }

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  if (search) {
    filter.$or = [
      { orderNumber: { $regex: search, $options: 'i' } },
    ];
  }

  const [orders, total, statusCounts, revenueStats] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name address.city businessCategory')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
  ]);

  const counts = {};
  statusCounts.forEach((s) => { counts[s._id] = s.count; });

  res.status(200).json({
    status: 'success',
    data: {
      orders,
      statusCounts: counts,
      totalRevenue: revenueStats[0]?.total || 0,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
});


// ─── Service Orders (appointments) ────────────────────────────────────────────

/**
 * GET /admin/appointments
 * Platform-wide paginated service orders (bookings) with shop/status/date/search
 * filters. Kept apart from /admin/orders, which only ever covers product orders.
 */
export const getAllAppointmentsAdmin = catchAsync(async (req, res, next) => {
  const { status, shopId, search, from, to } = req.query;
  const pageNumber = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limitNumber = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (pageNumber - 1) * limitNumber;

  // Scope (shop) applies to the counts too; status/search/date narrow only the list.
  const scope = {};
  if (shopId && mongoose.Types.ObjectId.isValid(shopId)) {
    scope.shop = new mongoose.Types.ObjectId(shopId);
  }

  const filter = { ...scope };
  if (status && status !== 'all') filter.status = status;

  // scheduledDate is stored as YYYY-MM-DD, so string comparison orders correctly.
  if (from || to) {
    filter.scheduledDate = {};
    if (from) filter.scheduledDate.$gte = String(from).slice(0, 10);
    if (to) filter.scheduledDate.$lte = String(to).slice(0, 10);
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    const matchedCustomers = await User.find({
      $or: [{ fullName: regex }, { email: regex }, { phone: regex }],
    }).select('_id').limit(200).lean();

    filter.$or = [
      { appointmentNumber: regex },
      { 'serviceSnapshot.name': regex },
    ];
    if (matchedCustomers.length) {
      filter.$or.push({ customer: { $in: matchedCustomers.map((customer) => customer._id) } });
    }
  }

  const [appointments, total, statusCounts, revenueStats] = await Promise.all([
    Appointment.find(filter)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name address.city businessCategory')
      .populate({
        path: 'service',
        select: 'name category serviceType owner',
        populate: { path: 'owner', select: 'fullName email phone' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .lean(),
    Appointment.countDocuments(filter),
    Appointment.aggregate([
      { $match: scope },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Appointment.aggregate([
      { $match: { ...scope, status: APPOINTMENT_STATUS.COMPLETED } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
  ]);

  const counts = {};
  statusCounts.forEach((s) => { counts[s._id] = s.count; });

  res.status(200).json({
    status: 'success',
    data: {
      appointments,
      statusCounts: counts,
      totalRevenue: revenueStats[0]?.total || 0,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        pages: Math.ceil(total / limitNumber),
      },
    },
  });
});

/**
 * GET /admin/appointments/:appointmentId
 * Full service order detail: customer, provider, service, schedule, status history.
 */
export const getAppointmentByIdAdmin = catchAsync(async (req, res, next) => {
  const { appointmentId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    return next(new AppError('Invalid appointment ID', 400));
  }

  const appointment = await Appointment.findById(appointmentId)
    .populate('customer', 'fullName email phone')
    .populate('shop', 'name address contactNumber email businessCategory businessType')
    .populate({
      path: 'service',
      select: 'name category serviceType durationMinutes basePrice discountPrice owner',
      populate: { path: 'owner', select: 'fullName email phone' },
    })
    .populate('confirmedBy', 'fullName email')
    .populate('statusHistory.updatedBy', 'fullName email role')
    .lean();

  if (!appointment) {
    return next(new AppError('Service order not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { appointment },
  });
});

/**
 * GET /api/v1/admin/content/health — listings with missing, thin, duplicated
 * or long-unedited content (read-only; cached for a few minutes, ?refresh=true
 * rebuilds it).
 */
export const getContentHealth = catchAsync(async (req, res) => {
  const report = await contentHealthService.getReport({ refresh: req.query.refresh === 'true' });
  res.status(200).json({ status: 'success', data: report });
});
