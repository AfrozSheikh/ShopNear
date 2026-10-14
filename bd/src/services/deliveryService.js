import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import AuditLog from '../models/AuditLog.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import OrderService from './orderService.js';
import RouteService from './routeService.js';
import InvoiceService from './invoiceService.js';
import NotificationService from './notificationService.js';
import {
  ORDER_STATUS,
  FULFILLMENT_TYPE,
  DELIVERY_ALLOWED_TRANSITIONS,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  NOTIFICATION_TYPES,
  NOTIFICATION_CATEGORY,
  DELIVERY_OTP_STATUSES,
} from '../config/constants.js';
import { requiresDeliveryOtp } from '../utils/deliveryOtp.js';

const MAX_OTP_ATTEMPTS = 5;
const OTP_LOCK_MS = 15 * 60 * 1000;

// Orders still waiting on someone — what the delivery console exists to work
// through. Requested is included so an order stuck unanswered by its shop is
// visible here rather than silently ageing.
const OPEN_STATUSES = [
  ORDER_STATUS.REQUESTED,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];

const CLOSED_STATUSES = [
  ORDER_STATUS.COMPLETED,
  ORDER_STATUS.CANCELLED,
  ORDER_STATUS.REJECTED,
];

class DeliveryService {
  /**
   * Every order on the platform, newest first, regardless of shop.
   *
   * `search` has to reach across collections — an operator looks up an order by
   * the customer's phone or the shop's name as often as by order number — so
   * the matching ids are resolved first and folded into the filter.
   */
  async listOrders(query = {}) {
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const filter = {};

    if (query.status && query.status !== 'all') {
      if (query.status === 'open') {
        filter.status = { $in: OPEN_STATUSES };
      } else if (query.status === 'closed') {
        filter.status = { $in: CLOSED_STATUSES };
      } else {
        const statuses = String(query.status).split(',').map((s) => s.trim()).filter(Boolean);
        filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
      }
    }

    if (query.fulfillmentType && query.fulfillmentType !== 'all') {
      filter.fulfillmentType = query.fulfillmentType;
    }

    if (query.paymentStatus && query.paymentStatus !== 'all') {
      filter.paymentStatus = query.paymentStatus;
    }

    if (query.shopId && mongoose.isValidObjectId(query.shopId)) {
      filter.shop = new mongoose.Types.ObjectId(query.shopId);
    }

    if (query.fromDate || query.toDate) {
      filter.createdAt = {};
      if (query.fromDate) filter.createdAt.$gte = new Date(query.fromDate);
      if (query.toDate) filter.createdAt.$lte = new Date(query.toDate);
    }

    const search = String(query.search || '').trim();
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const [customers, shops] = await Promise.all([
        User.find({ $or: [{ fullName: regex }, { email: regex }, { phone: regex }] })
          .select('_id')
          .limit(200)
          .lean(),
        Shop.find({ name: regex }).select('_id').limit(200).lean(),
      ]);

      const or = [{ orderNumber: regex }];
      if (customers.length) or.push({ customer: { $in: customers.map((c) => c._id) } });
      if (shops.length) or.push({ shop: { $in: shops.map((s) => s._id) } });

      filter.$or = or;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('shop', 'name contactNumber address owner')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getOrder(orderId) {
    if (!mongoose.isValidObjectId(orderId)) {
      throw new AppError('Invalid order id', 400);
    }

    const order = await Order.findById(orderId)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name contactNumber address email owner')
      .populate('items.product', 'name price unit images')
      .populate('statusHistory.updatedBy', 'fullName role')
      .lean();

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    return order;
  }

  /**
   * Counts for the board's header. A single aggregation rather than one query
   * per tile, since this is polled.
   */
  async getStats() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [byStatus, todayAgg] = await Promise.all([
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { createdAt: { $gte: startOfDay } } },
        { $group: { _id: null, count: { $sum: 1 }, value: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const counts = byStatus.reduce((acc, row) => {
      acc[row._id] = row.count;
      return acc;
    }, {});

    const sum = (statuses) => statuses.reduce((total, s) => total + (counts[s] || 0), 0);

    return {
      byStatus: counts,
      open: sum(OPEN_STATUSES),
      awaitingShop: counts[ORDER_STATUS.REQUESTED] || 0,
      preparing: counts[ORDER_STATUS.PREPARING] || 0,
      outForDelivery: counts[ORDER_STATUS.OUT_FOR_DELIVERY] || 0,
      readyForPickup: counts[ORDER_STATUS.READY_FOR_PICKUP] || 0,
      completed: counts[ORDER_STATUS.COMPLETED] || 0,
      todayOrders: todayAgg[0]?.count || 0,
      todayValue: todayAgg[0]?.value || 0,
    };
  }

  /**
   * The transitions this console is allowed to make, for the order in its
   * current state. The UI renders its buttons from this rather than
   * reimplementing the rules, so the two can never drift apart.
   */
  allowedTransitionsFor(order) {
    const allowed = DELIVERY_ALLOWED_TRANSITIONS[order.status] || [];

    // Orders written before fulfillmentType existed have no value stored. The
    // schema default is delivery, and without this fallback such an order
    // matches neither branch below and offers no action at all — a dead end
    // the operator cannot clear.
    const fulfillment = order.fulfillmentType || FULFILLMENT_TYPE.DELIVERY;

    return allowed.filter((next) => {
      // A delivery order with an OTP is completed by entering the customer's
      // code on the public delivery page, not by a button here.
      if (next === ORDER_STATUS.COMPLETED) {
        return !requiresDeliveryOtp(order);
      }
      if (next === ORDER_STATUS.READY_FOR_PICKUP) {
        return fulfillment === FULFILLMENT_TYPE.PICKUP;
      }
      if (next === ORDER_STATUS.OUT_FOR_DELIVERY) {
        return fulfillment === FULFILLMENT_TYPE.DELIVERY;
      }
      return true;
    });
  }

  /**
   * Advance an order through the delivery leg, from any shop.
   *
   * The same transition rules the shop owner's own endpoint enforces still
   * apply — this only removes the requirement that the caller owns the shop,
   * and narrows what can be set to the delivery stages.
   */
  async updateOrderStatus(orderId, userId, newStatus) {
    if (!mongoose.isValidObjectId(orderId)) {
      throw new AppError('Invalid order id', 400);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Order not found', 404);
    }

    const allowed = this.allowedTransitionsFor(order);

    if (!allowed.includes(newStatus)) {
      const permitted = DELIVERY_ALLOWED_TRANSITIONS[order.status] || [];

      if (newStatus === ORDER_STATUS.COMPLETED && permitted.includes(newStatus) && requiresDeliveryOtp(order)) {
        throw new AppError(
          "This order is completed by entering the customer's OTP on its delivery page.",
          400
        );
      }

      // Say which of the reasons it was, so the operator knows whether to wait
      // for the shop, whether the order is already finished, or whether they
      // simply picked the wrong action.
      if (!permitted.length) {
        if (CLOSED_STATUSES.includes(order.status)) {
          throw new AppError(
            `Order ${order.orderNumber} is already ${order.status} and cannot be changed.`,
            400
          );
        }
        throw new AppError(
          `An order that is '${order.status}' cannot be moved from the delivery dashboard — the shop has to act on it first.`,
          400
        );
      }
      if (permitted.includes(newStatus)) {
        throw new AppError(
          `'${newStatus}' does not apply to a ${order.fulfillmentType || FULFILLMENT_TYPE.DELIVERY} order`,
          400
        );
      }
      throw new AppError(
        `Cannot move an order from '${order.status}' to '${newStatus}'`,
        400
      );
    }

    const previousStatus = order.status;
    let shouldGenerateInvoice = false;

    switch (newStatus) {
      case ORDER_STATUS.PREPARING:
        await order.markPreparing(userId);
        break;
      case ORDER_STATUS.READY_FOR_PICKUP:
        await order.markReadyForPickup();
        break;
      case ORDER_STATUS.OUT_FOR_DELIVERY:
        await order.markOutForDelivery();
        break;
      case ORDER_STATUS.COMPLETED:
        await order.complete();
        // Cash orders settle on completion exactly as they do when the shop
        // completes them, so a delivery-driven completion produces the same
        // ledger entry and the same invoice.
        shouldGenerateInvoice = await OrderService.autoSettleCashOnCompletion(order, userId, null);
        break;
      default:
        throw new AppError('Invalid status', 400);
    }

    await AuditLog.log({
      user: { _id: userId },
      action: 'order_status_change',
      entityType: 'Order',
      entityId: order._id,
      changes: { before: { status: previousStatus }, after: { status: newStatus } },
      metadata: { method: 'deliveryDashboard', newStatus },
      shop: order.shop,
    });

    // The shop owner has to see a change made here without being told out of
    // band, so it lands in the same notification feed their orders page
    // already polls.
    setImmediate(() => {
      this.notifyShopOfDeliveryUpdate(order._id, previousStatus, newStatus).catch((error) =>
        logger.error(
          `[DeliveryService] Failed to notify shop of status change on ${order.orderNumber}: ${error.message}`
        )
      );
    });

    // Route: a delivery-driven completion releases the shop's held money just like
    // the shop's own completion does.
    if (newStatus === ORDER_STATUS.COMPLETED) {
      setImmediate(() => {
        RouteService.releaseTransfersForOrder(order._id).catch((error) =>
          logger.error(`[DeliveryService] Route release failed: ${error.message}`)
        );
      });
    }

    if (shouldGenerateInvoice) {
      setImmediate(() => {
        InvoiceService.generateAndDeliverInvoice(order._id).catch((error) =>
          logger.error(`[DeliveryService] Invoice generation failed: ${error.message}`)
        );
      });
    }

    return this.getOrder(order._id);
  }

  async notifyShopOfDeliveryUpdate(orderId, previousStatus, newStatus) {
    const order = await Order.findById(orderId)
      .populate('shop', 'name owner')
      .populate('customer', 'fullName')
      .lean();

    const ownerId = order?.shop?.owner?._id || order?.shop?.owner;
    if (!ownerId) {
      logger.warn(
        `[DeliveryService] Order ${orderId} has no resolvable shop owner — update notification skipped`
      );
      return null;
    }

    const shopId = order.shop?._id || order.shop;

    return NotificationService.create(ownerId, {
      type:
        newStatus === ORDER_STATUS.COMPLETED
          ? NOTIFICATION_TYPES.ORDER_DELIVERED
          : NOTIFICATION_TYPES.ORDER_OUT_FOR_DELIVERY,
      category: NOTIFICATION_CATEGORY.ORDER,
      title: `Delivery updated order ${order.orderNumber}`,
      message: `Status changed from ${previousStatus.replace(/_/g, ' ')} to ${newStatus.replace(/_/g, ' ')} by the delivery team.`,
      link: `/dashboard/shop/${shopId}/orders/${order._id}`,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        shopId,
        shopName: order.shop?.name,
        previousStatus,
        newStatus,
        source: 'delivery_dashboard',
      },
    });
  }

  /**
   * The public delivery page, opened from the WhatsApp link with no login.
   *
   * Only what the delivery boy needs to reach the customer and collect payment
   * is returned — never the OTP, payment gateway ids or history. Once the order
   * is closed the link stops revealing the customer's address and phone.
   */
  async getOrderByDeliveryToken(token) {
    const order = await Order.findOne({ deliveryToken: token })
      .populate('customer', 'fullName phone')
      .populate('shop', 'name contactNumber address')
      .lean();

    if (!order) {
      throw new AppError('Order not found or invalid delivery link', 404);
    }

    const lockedUntil = order.deliveryVerification?.lockedUntil;
    const summary = {
      orderNumber: order.orderNumber,
      status: order.status,
      deliveryVerification: {
        verified: Boolean(order.deliveryVerification?.verified),
        verifiedAt: order.deliveryVerification?.verifiedAt,
        lockedUntil: lockedUntil > new Date() ? lockedUntil : undefined,
      },
    };

    if (!DELIVERY_OTP_STATUSES.includes(order.status)) {
      return summary;
    }

    const details = order.deliveryDetails || {};
    return {
      ...summary,
      fulfillmentType: order.fulfillmentType,
      customer: { fullName: order.customer?.fullName, phone: order.customer?.phone },
      shop: order.shop && {
        name: order.shop.name,
        contactNumber: order.shop.contactNumber,
        address: { city: order.shop.address?.city },
      },
      deliveryDetails: {
        address: details.address,
        contactNumber: details.contactNumber,
        alternateNumber: details.alternateNumber,
        instructions: details.instructions,
        estimatedTime: details.estimatedTime,
      },
      items: (order.items || []).map((item) => ({
        _id: item._id,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        totalPrice: item.totalPrice,
      })),
      totalAmount: order.totalAmount,
      amountDue: order.amountDue,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    };
  }

  /**
   * The delivery boy enters the customer's OTP. A match completes the order
   * exactly as a completion from the dashboard would: cash settles, the shop
   * and customer are told, held money is released and the invoice goes out.
   */
  async verifyDeliveryOtpByToken(token, enteredOtp) {
    const order = await Order.findOne({ deliveryToken: token }).select('+deliveryOtp');
    if (!order) {
      throw new AppError('Order not found or invalid delivery link', 404);
    }

    if (order.deliveryVerification?.verified || order.status === ORDER_STATUS.COMPLETED) {
      throw new AppError('This order has already been delivered', 400);
    }
    if (order.fulfillmentType !== FULFILLMENT_TYPE.DELIVERY || !order.deliveryOtp) {
      throw new AppError('This order does not use OTP delivery verification', 400);
    }
    // Requested, rejected and cancelled orders were never handed over — a
    // matching OTP must not turn them into completed, settled, invoiced orders.
    if (!DELIVERY_OTP_STATUSES.includes(order.status)) {
      throw new AppError(`This order is ${order.status.replace(/_/g, ' ')} and cannot be delivered`, 400);
    }

    const lockedUntil = order.deliveryVerification?.lockedUntil;
    if (lockedUntil && lockedUntil > new Date()) {
      const minutes = Math.ceil((lockedUntil - Date.now()) / 60000);
      throw new AppError(`Too many wrong OTPs. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`, 429);
    }

    if (String(enteredOtp).trim() !== order.deliveryOtp) {
      // Counted atomically so parallel guesses can't each see a fresh count.
      const updated = await Order.findOneAndUpdate(
        { _id: order._id },
        { $inc: { 'deliveryVerification.otpAttempts': 1 } },
        { new: true }
      );
      if (updated.deliveryVerification.otpAttempts >= MAX_OTP_ATTEMPTS) {
        await Order.updateOne(
          { _id: order._id },
          {
            $set: {
              'deliveryVerification.otpAttempts': 0,
              'deliveryVerification.lockedUntil': new Date(Date.now() + OTP_LOCK_MS),
            },
          }
        );
        throw new AppError('Too many wrong OTPs. Entry is locked for 15 minutes.', 429);
      }
      const left = MAX_OTP_ATTEMPTS - updated.deliveryVerification.otpAttempts;
      throw new AppError(`Wrong OTP. Check the code with the customer (${left} attempt${left === 1 ? '' : 's'} left).`, 400);
    }

    // Claim the OTP before acting on it, so two submissions of the right code
    // can't both complete, settle and invoice the order.
    const verifiedAt = new Date();
    const claim = await Order.updateOne(
      {
        _id: order._id,
        status: { $in: DELIVERY_OTP_STATUSES },
        'deliveryVerification.verified': { $ne: true },
      },
      {
        $set: { 'deliveryVerification.verified': true, 'deliveryVerification.verifiedAt': verifiedAt },
        $unset: { deliveryOtp: 1, 'deliveryVerification.lockedUntil': 1 },
      }
    );
    if (!claim.modifiedCount) {
      throw new AppError('This order has already been delivered', 400);
    }

    const completed = await Order.findById(order._id);
    const previousStatus = completed.status;
    completed.set('deliveryDetails.deliveredAt', verifiedAt);
    await completed.complete();

    let shouldGenerateInvoice = false;
    try {
      shouldGenerateInvoice = await OrderService.autoSettleCashOnCompletion(completed, null, null);
    } catch (error) {
      logger.error(`[DeliveryService] Cash settlement failed for ${completed.orderNumber}: ${error.message}`);
    }

    // No one is logged in here; the customer's OTP is what authorised it.
    await AuditLog.log({
      user: { _id: completed.customer },
      action: 'order_status_change',
      entityType: 'Order',
      entityId: completed._id,
      changes: { before: { status: previousStatus }, after: { status: ORDER_STATUS.COMPLETED } },
      metadata: { method: 'deliveryOtp' },
      shop: completed.shop,
    });

    setImmediate(() => {
      this.notifyShopOfDeliveryUpdate(completed._id, previousStatus, ORDER_STATUS.COMPLETED).catch((error) =>
        logger.error(
          `[DeliveryService] Failed to notify shop on OTP verification for ${completed.orderNumber}: ${error.message}`
        )
      );
    });

    setImmediate(() => {
      NotificationService.create(completed.customer, {
        type: NOTIFICATION_TYPES.ORDER_DELIVERED,
        category: NOTIFICATION_CATEGORY.ORDER,
        title: 'Order delivered',
        message: `Your order #${completed.orderNumber} has been delivered.`,
        link: `/orders/${completed._id}`,
        data: { orderId: completed._id, orderNumber: completed.orderNumber, shopId: completed.shop },
      }).catch((error) =>
        logger.error(`[DeliveryService] Customer delivery notification failed: ${error.message}`)
      );
    });

    setImmediate(() => {
      RouteService.releaseTransfersForOrder(completed._id).catch((error) =>
        logger.error(`[DeliveryService] Route release failed: ${error.message}`)
      );
    });

    if (shouldGenerateInvoice) {
      setImmediate(() => {
        InvoiceService.generateAndDeliverInvoice(completed._id).catch((error) =>
          logger.error(`[DeliveryService] Invoice generation failed: ${error.message}`)
        );
      });
    }

    return this.getOrderByDeliveryToken(token);
  }
}

export default new DeliveryService();
