import catchAsync from '../utils/catchAsync.js';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import Order from '../models/Order.js';
import AuditService from '../services/auditService.js';
import AppError from '../utils/AppError.js';
import { USER_ROLES, SHOP_STATUS } from '../config/constants.js';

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
        totalRevenue: totalRevenue[0]?.total || 0,
        recentOrders,
        chartData,
        pieData,
      },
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
  // This would typically include more comprehensive health checks
  const health = {
    status: 'healthy',
    timestamp: new Date(),
    services: {
      database: await checkDatabaseHealth(),
      storage: 'healthy',
      api: 'healthy',
    },
    metrics: {
      activeUsers: await User.countDocuments({ isActive: true, lastLoginAt: { $gte: new Date(Date.now() - 24*60*60*1000) } }),
      activeShops: await Shop.countDocuments({ isActive: true, status: SHOP_STATUS.APPROVED }),
      pendingOrders: await Order.countDocuments({ status: 'requested' }),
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