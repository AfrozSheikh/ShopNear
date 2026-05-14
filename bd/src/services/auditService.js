import AuditLog from '../models/AuditLog.js';

class AuditService {
  // Get audit logs for an entity
  async getEntityLogs(entityType, entityId, query = {}) {
    const {
      page = 1,
      limit = 20,
      fromDate,
      toDate,
      action,
      user,
    } = query;

    const skip = (page - 1) * limit;

    const filter = {
      entityType,
      entityId,
    };

    if (action) {
      filter.action = action;
    }

    if (user) {
      filter.user = user;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('user', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get user activity
  async getUserActivity(userId, query = {}) {
    const {
      page = 1,
      limit = 20,
      fromDate,
      toDate,
    } = query;

    const skip = (page - 1) * limit;

    const filter = { user: userId };

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get shop activity
  async getShopActivity(shopId, query = {}) {
    const {
      page = 1,
      limit = 20,
      fromDate,
      toDate,
      action,
    } = query;

    const skip = (page - 1) * limit;

    const filter = { shop: shopId };

    if (action) {
      filter.action = action;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('user', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get system activity (admin only)
  async getSystemActivity(query = {}) {
    const {
      page = 1,
      limit = 50,
      fromDate,
      toDate,
      entityType,
      action,
      userId,
      search,
    } = query;

    const skip = (page - 1) * limit;

    const filter = {};

    if (entityType) {
      filter.entityType = entityType;
    }

    if (action) {
      filter.action = action;
    }

    if (userId) {
      filter.user = userId;
    }

    if (search) {
      filter.$or = [
        { userEmail: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
      ];
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('user', 'fullName email')
        .populate('shop', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get activity summary
  async getActivitySummary(period = 'day') {
    const now = new Date();
    let startDate;

    switch (period) {
      case 'hour':
        startDate = new Date(now.setHours(now.getHours() - 1));
        break;
      case 'day':
        startDate = new Date(now.setDate(now.getDate() - 1));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      default:
        startDate = new Date(now.setDate(now.getDate() - 1));
    }

    const summary = await AuditLog.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            action: '$action',
            entityType: '$entityType',
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.entityType',
          actions: {
            $push: {
              action: '$_id.action',
              count: '$count',
            },
          },
          total: { $sum: '$count' },
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);

    return {
      period,
      startDate,
      summary,
    };
  }

  // Clean old logs (can be called by a cron job)
  async cleanOldLogs(daysToKeep = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const result = await AuditLog.deleteMany({
      createdAt: { $lt: cutoffDate },
    });

    return {
      deletedCount: result.deletedCount,
      cutoffDate,
    };
  }
}

export default new AuditService();