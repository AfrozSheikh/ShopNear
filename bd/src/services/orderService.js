import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import Payment from '../models/Payment.js';
import InventoryService from './inventoryService.js';
import PaymentService from './paymentService.js';
import EmailService from './emailService.js';
import AppError from '../utils/AppError.js';
import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';
import { ORDER_STATUS, PAYMENT_STATUS, FULFILLMENT_TYPE, ORDER_TYPE } from '../config/constants.js';

class OrderService {
  // Create order
  async createOrder(userId, orderData) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const { shopId, items, paymentMethod, deliveryDetails, fulfillmentType, orderType } = orderData;

      // Check if shop exists and is active
      const shop = await Shop.findOne({
        _id: shopId,
        status: 'approved',
        isActive: true,
      }).session(session);

      if (!shop) {
        throw new AppError('Shop not found or inactive', 404);
      }

      // Auto-fill delivery address from user's default saved address if not provided
      if (!deliveryDetails?.address?.street) {
        const customer = await User.findById(userId).select('addresses');
        const defaultAddr = customer?.addresses?.find((a) => a.isDefault) || customer?.addresses?.[0];
        if (defaultAddr) {
          if (!deliveryDetails) {
            orderData.deliveryDetails = { address: {} };
          }
          orderData.deliveryDetails.address = {
            street: defaultAddr.street,
            city: defaultAddr.city,
            state: defaultAddr.state,
            pincode: defaultAddr.pincode,
            fullAddress: `${defaultAddr.street}, ${defaultAddr.city}, ${defaultAddr.state} - ${defaultAddr.pincode}`,
          };
        }
      } else if (deliveryDetails?.address) {
        // Build fullAddress string from structured fields
        const a = deliveryDetails.address;
        if (!a.fullAddress && a.street) {
          deliveryDetails.address.fullAddress = `${a.street}, ${a.city || ''}, ${a.state || ''} - ${a.pincode || ''}`;
        }
      }

      // Validate and get product details
      const orderItems = [];
      let subtotal = 0;

      for (const item of items) {
        const product = await Product.findOne({
          _id: item.productId,
          shop: shopId,
          isActive: true,
        }).session(session);

        if (!product) {
          throw new AppError(`Product ${item.productId} not found`, 404);
        }

        const totalPrice = product.price * item.quantity;
        const taxAmount = totalPrice * (product.taxRate / 100);

        orderItems.push({
          product: product._id,
          name: product.name,
          quantity: item.quantity,
          price: product.price,
          mrp: product.mrp,
          unit: product.unit,
          totalPrice,
          taxRate: product.taxRate,
          taxAmount,
        });

        subtotal += totalPrice;
      }

      // Reserve inventory
      await InventoryService.reserveInventory(shopId, items, session);

      // Calculate totals
      const taxTotal = orderItems.reduce((sum, item) => sum + item.taxAmount, 0);
      const deliveryCharge = orderData.deliveryCharge != null ? Number(orderData.deliveryCharge) : 0;
      const totalAmount = subtotal + taxTotal + deliveryCharge;

      // Create order
      const order = await Order.create([{
        customer: userId,
        shop: shopId,
        items: orderItems,
        subtotal,
        taxTotal,
        deliveryCharge: fulfillmentType === FULFILLMENT_TYPE.PICKUP ? 0 : deliveryCharge,
        totalAmount: fulfillmentType === FULFILLMENT_TYPE.PICKUP ? subtotal + taxTotal : subtotal + taxTotal + deliveryCharge,
        paymentMethod,
        fulfillmentType: fulfillmentType || FULFILLMENT_TYPE.DELIVERY,
        orderType: orderType || ORDER_TYPE.SINGLE,
        deliveryDetails: fulfillmentType === FULFILLMENT_TYPE.PICKUP ? null : deliveryDetails,
        status: ORDER_STATUS.REQUESTED,
      }], { session });

      // Handle payment if online
      let payment = null;
      if (paymentMethod === 'razorpay') {
        payment = await PaymentService.createPayment(order[0], session);
      }

      // Send confirmation email
      const user = await User.findById(userId);
      if (user) {
        try {
          await EmailService.sendOrderConfirmationEmail(user.email, order[0]);
        } catch (error) {
          console.error('Failed to send order confirmation email:', error);
        }
      }

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'create',
        entityType: 'Order',
        entityId: order[0]._id,
        changes: { after: orderData },
        metadata: { method: 'createOrder' },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();

      return {
        order: order[0],
        payment: payment ? {
          id: payment._id,
          razorpayOrderId: payment.gatewayDetails?.razorpayOrderId,
          amount: payment.amount,
        } : null,
      };
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Get orders for customer
  async getCustomerOrders(userId, query = {}) {
    const {
      page = 1,
      limit = 10,
      status,
      fromDate,
      toDate,
    } = query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = { customer: userId };
    
    if (status) {
      if (status.includes(',')) {
        filter.status = { $in: status.split(',') };
      } else {
        filter.status = status;
      }
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('shop', 'name address images')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Order.countDocuments(filter),
    ]);

    return {
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get orders for shop
  async getShopOrders(shopId, query = {}) {
    const {
      page = 1,
      limit = 10,
      status,
      fromDate,
      toDate,
    } = query;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = { shop: shopId };
    
    if (status) {
      if (status.includes(',')) {
        filter.status = { $in: status.split(',') };
      } else {
        filter.status = status;
      }
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('customer', 'fullName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Order.countDocuments(filter),
    ]);

    return {
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get order by ID
  async getOrderById(orderId, userId, userRole) {
    const order = await Order.findById(orderId)
      .populate('customer', 'fullName email phone')
      .populate('shop', 'name address contactNumber owner')
      .populate('items.product', 'name price unit category images')
      .lean();

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    // Check authorization
    const isCustomer = order.customer._id.toString() === userId;
    const isShopOwner = order.shop.owner?.toString() === userId;
    const isAdmin = userRole === 'admin';

    if (!isCustomer && !isShopOwner && !isAdmin) {
      throw new AppError('You are not authorized to view this order', 403);
    }

    return order;
  }

  // Accept order (shop owner)
  async acceptOrder(orderId, shopId, userId) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
        status: ORDER_STATUS.REQUESTED,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be accepted', 404);
      }

      // Confirm inventory reservation
      const items = order.items.map(item => ({
        productId: item.product,
        quantity: item.quantity,
      }));

      await InventoryService.confirmReservation(shopId, items, session);

      // Update order
      await order.accept(userId);

      // Update payment if any
      if (order.paymentMethod === 'razorpay' && order.paymentStatus === 'pending') {
        await Payment.findOneAndUpdate(
          { order: orderId },
          { status: PAYMENT_STATUS.SUCCESS },
          { session }
        );
      }

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: ORDER_STATUS.REQUESTED }, after: { status: ORDER_STATUS.ACCEPTED } },
        metadata: { method: 'acceptOrder' },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Reject order (shop owner)
  async rejectOrder(orderId, shopId, userId, reason) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
        status: ORDER_STATUS.REQUESTED,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be rejected', 404);
      }

      // Release inventory reservation
      const items = order.items.map(item => ({
        productId: item.product,
        quantity: item.quantity,
      }));

      await InventoryService.releaseReservation(shopId, items, session);

      // Update order
      await order.reject(userId, reason);

      // Handle refund if payment was made
      if (order.paymentStatus === 'success') {
        const payment = await Payment.findOne({ order: orderId }).session(session);
        if (payment) {
          await PaymentService.processRefund(payment._id, userId, 'Order rejected by shop', session);
        }
      }

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: ORDER_STATUS.REQUESTED }, after: { status: ORDER_STATUS.REJECTED } },
        metadata: { method: 'rejectOrder', reason },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Complete order
  async completeOrder(orderId, shopId, userId) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
        status: ORDER_STATUS.ACCEPTED,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be completed', 404);
      }

      await order.complete();

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: ORDER_STATUS.ACCEPTED }, after: { status: ORDER_STATUS.COMPLETED } },
        metadata: { method: 'completeOrder' },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Cancel order (customer)
  async cancelOrder(orderId, userId, reason) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        customer: userId,
        status: { $in: [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING] },
      }).session(session);

      if (!order) {
        throw new AppError('Order not found or cannot be cancelled', 404);
      }

      // Release inventory if in a reservable state
      if ([ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING].includes(order.status)) {
        const items = order.items.map(item => ({
          productId: item.product,
          quantity: item.quantity,
        }));

        await InventoryService.releaseReservation(order.shop, items, session);
      }

      await order.cancel(userId, reason);

      // Handle refund if payment was made
      if (order.paymentStatus === 'success') {
        const payment = await Payment.findOne({ order: orderId }).session(session);
        if (payment) {
          await PaymentService.processRefund(payment._id, userId, 'Order cancelled by customer', session);
        }
      }

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: order.status }, after: { status: ORDER_STATUS.CANCELLED } },
        metadata: { method: 'cancelOrder', reason },
        shop: order.shop,
      }, session);

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Update fulfillment status (shop owner advances order through lifecycle)
  async updateFulfillmentStatus(orderId, shopId, userId, newStatus) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        shop: shopId,
      }).session(session);

      if (!order) {
        throw new AppError('Order not found', 404);
      }

      const validTransitions = {
        [ORDER_STATUS.ACCEPTED]: [ORDER_STATUS.PREPARING],
        [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.OUT_FOR_DELIVERY],
        [ORDER_STATUS.READY_FOR_PICKUP]: [ORDER_STATUS.COMPLETED],
        [ORDER_STATUS.OUT_FOR_DELIVERY]: [ORDER_STATUS.COMPLETED],
      };

      const allowed = validTransitions[order.status] || [];
      if (!allowed.includes(newStatus)) {
        throw new AppError(
          `Cannot transition order from '${order.status}' to '${newStatus}'`,
          400
        );
      }

      // Validate fulfillment type compatibility
      if (newStatus === ORDER_STATUS.READY_FOR_PICKUP && order.fulfillmentType !== FULFILLMENT_TYPE.PICKUP) {
        throw new AppError('Ready-for-pickup is only valid for pickup orders', 400);
      }
      if (newStatus === ORDER_STATUS.OUT_FOR_DELIVERY && order.fulfillmentType !== FULFILLMENT_TYPE.DELIVERY) {
        throw new AppError('Out-for-delivery is only valid for delivery orders', 400);
      }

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
          // For completion from pickup/delivery states, also confirm inventory if not already done
          await order.complete();
          break;
        default:
          throw new AppError('Invalid status', 400);
      }

      // Audit log
      await AuditLog.log({
        user: { _id: userId },
        action: 'order_status_change',
        entityType: 'Order',
        entityId: order._id,
        changes: { before: { status: order.status }, after: { status: newStatus } },
        metadata: { method: 'updateFulfillmentStatus', newStatus },
        shop: shopId,
      }, session);

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Get order statistics
  async getOrderStatistics(shopId, period = 'month') {
    const now = new Date();
    let startDate;

    switch (period) {
      case 'day':
        startDate = new Date(now.setDate(now.getDate() - 1));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case 'month':
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      case 'year':
        startDate = new Date(now.setFullYear(now.getFullYear() - 1));
        break;
      default:
        startDate = new Date(now.setMonth(now.getMonth() - 1));
    }

    const pipeline = [
      {
        $match: {
          shop: mongoose.Types.ObjectId(shopId),
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          completedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          rejectedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] },
          },
          averageOrderValue: { $avg: '$totalAmount' },
        },
      },
    ];

    const [statistics] = await Order.aggregate(pipeline);

    return {
      period,
      startDate,
      ...statistics || {
        totalOrders: 0,
        totalRevenue: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        rejectedOrders: 0,
        averageOrderValue: 0,
      },
    };
  }

  // Rate order
  async rateOrder(orderId, userId, rating, review = '') {
    const order = await Order.findOne({
      _id: orderId,
      customer: userId,
      status: ORDER_STATUS.COMPLETED,
    });

    if (!order) {
      throw new AppError('Order not found or cannot be rated', 404);
    }

    if (order.isRated) {
      throw new AppError('Order already rated', 400);
    }

    order.isRated = true;
    order.rating = {
      value: rating,
      review,
      ratedAt: new Date(),
    };

    await order.save();

    // Update shop rating
    const shop = await Shop.findById(order.shop);
    if (shop) {
      await shop.updateRating(rating);
    }

    return order;
  }
}

export default new OrderService();