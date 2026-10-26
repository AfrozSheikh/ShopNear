import Notification from '../models/Notification.js';
import logger from '../utils/logger.js';
// Absolute links go to real people outside the app, so they must never be
// built from FRONTEND_URL (localhost in development). See config/appUrl.js.
import { publicUrl } from '../config/appUrl.js';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_CATEGORY,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from '../config/constants.js';



class NotificationService {
  // Persist a notification for exactly one user. The dashboard polls for these
  // and raises the browser alert client-side, so there is no server-side
  // delivery step and nothing external to configure.
  async create(userId, payload) {
    return Notification.create({
      user: userId,
      type: payload.type,
      category: payload.category,
      title: payload.title,
      message: payload.message,
      link: payload.link,
      data: payload.data,
    });
  }

  // Build and send the "new order" notification for an order that has already
  // been populated by OrderNotificationService.getOrderForNotifications().
  //
  // The recipient is derived solely from this order's own shop, so an owner
  // only ever hears about orders placed at their shop.
  async notifyNewOrder(order, { confirmed = false } = {}) {
    const ownerId = order?.shop?.owner?._id || order?.shop?.owner;

    if (!ownerId) {
      logger.warn(
        `[NotificationService] Order ${order?._id} has no resolvable shop owner — skipping notification`
      );
      return null;
    }

    const shopId = order.shop?._id || order.shop;
    const shopName = order.shop?.name || 'your shop';
    const customerName = order.customer?.fullName || 'A customer';
    const itemCount = Array.isArray(order.items) ? order.items.length : 0;
    const amount = order.totalAmount;

    const itemLabel = itemCount === 1 ? '1 item' : `${itemCount} items`;
    const amountLabel =
      typeof amount === 'number' ? ` — ₹${amount.toFixed(2)}` : '';

    return this.create(ownerId, {
      type: confirmed
        ? NOTIFICATION_TYPES.ORDER_CONFIRMED
        : NOTIFICATION_TYPES.ORDER_PLACED,
      category: NOTIFICATION_CATEGORY.ORDER,
      title: `New ${confirmed ? 'paid ' : ''}${order.placedWhileShopClosed ? 'pre-order' : 'order'} at ${shopName}`,
      message: `${customerName} ordered ${itemLabel}${amountLabel}. Order ${order.orderNumber}.${
        order.placedWhileShopClosed ? ' Placed while the shop was closed.' : ''
      }`,
      link: `/dashboard/shop/${shopId}/orders/${order._id}`,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        shopId,
        shopName,
        amount,
        customerName,
        itemCount,
      },
    });
  }

  // Absolute URL variant, for channels that cannot resolve a relative path.
  buildAbsoluteLink(link) {
    return publicUrl(link);
  }

  async list(userId, query = {}) {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(
      parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE
    );

    // Always scoped to the requesting user.
    const filter = { user: userId };

    if (query.type && query.type !== 'all') {
      filter.category = query.type;
    }

    if (query.read === 'false') {
      filter.read = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ user: userId, read: false }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async unreadCount(userId) {
    return Notification.countDocuments({ user: userId, read: false });
  }

  // Scoped by user, so one owner cannot mark another owner's notification read.
  async markRead(notificationId, userId) {
    return Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { read: true, readAt: new Date() },
      { new: true }
    );
  }

  async markAllRead(userId) {
    return Notification.updateMany(
      { user: userId, read: false },
      { read: true, readAt: new Date() }
    );
  }

  async clearAll(userId) {
    return Notification.deleteMany({ user: userId });
  }
}

export default new NotificationService();
