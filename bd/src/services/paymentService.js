import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import AppError from '../utils/AppError.js';
import { createRazorpayOrder, verifyRazorpayPayment } from '../config/razorpay.js';
import { PAYMENT_STATUS } from '../config/constants.js';
import mongoose from 'mongoose';
import InvoiceService from './invoiceService.js';

class PaymentService {
  // Create payment for order
  async createPayment(order, session = null) {
    try {
      // Create Razorpay order
      const razorpayOrder = await createRazorpayOrder(order.totalAmount);

      // Create payment record
      const paymentData = {
        order: order._id,
        user: order.customer,
        amount: order.totalAmount,
        currency: 'INR',
        method: 'razorpay',
        status: PAYMENT_STATUS.PENDING,
        gatewayDetails: {
          razorpayOrderId: razorpayOrder.id,
        },
        metadata: {
          customerEmail: order.deliveryDetails?.email,
          customerPhone: order.deliveryDetails?.contactNumber,
        },
      };

      const options = session ? { session } : {};
      const payment = await Payment.create([paymentData], options);

      return {
        ...payment[0].toObject(),
        razorpayOrder,
      };
    } catch (error) {
      console.error('Payment creation failed:', error);
      throw new AppError('Failed to create payment', 500);
    }
  }

  // Verify payment
  async verifyPayment(orderId, paymentId, signature) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      // Find payment
      const payment = await Payment.findOne({
        'gatewayDetails.razorpayOrderId': orderId,
      }).session(session);

      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      // Verify signature
      const isValid = verifyRazorpayPayment(orderId, paymentId, signature);

      if (!isValid) {
        payment.status = PAYMENT_STATUS.FAILED;
        payment.failureReason = 'Invalid signature';
        await payment.save({ session });
        await session.commitTransaction();
        throw new AppError('Payment verification failed', 400);
      }

      // Update payment status
      payment.status = PAYMENT_STATUS.SUCCESS;
      payment.gatewayDetails.razorpayPaymentId = paymentId;
      payment.gatewayDetails.razorpaySignature = signature;
      payment.paymentDate = new Date();
      await payment.save({ session });

      // Update order payment status
      const Order = (await import('../models/Order.js')).default;
      await Order.findByIdAndUpdate(
        payment.order,
        {
          paymentStatus: 'success',
          'paymentDetails.razorpayPaymentId': paymentId,
          'paymentDetails.razorpaySignature': signature,
        },
        { session }
      );

      if (session) await session.commitTransaction();

      // Generate & deliver invoice (non-blocking — runs after transaction commits)
      setImmediate(() => {
        InvoiceService.generateAndDeliverInvoice(payment.order).catch((err) =>
          console.error('[PaymentService] Invoice generation error:', err)
        );
      });

      return payment;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Handle webhook
  async handleWebhook(event, payload) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      switch (event) {
        case 'payment.captured':
          await this.handlePaymentCaptured(payload, session);
          break;
        case 'payment.failed':
          await this.handlePaymentFailed(payload, session);
          break;
        case 'refund.processed':
          await this.handleRefundProcessed(payload, session);
          break;
        default:
          console.log('Unhandled webhook event:', event);
      }

      if (session) await session.commitTransaction();
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  // Handle payment captured webhook
  async handlePaymentCaptured(payload, session) {
    const { payload: { payment } } = payload;
    
    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayOrderId': payment.order_id,
    }).session(session);

    if (paymentRecord) {
      paymentRecord.status = PAYMENT_STATUS.SUCCESS;
      paymentRecord.gatewayDetails.razorpayPaymentId = payment.id;
      paymentRecord.paymentDate = new Date();
      paymentRecord.webhookReceivedAt = new Date();
      paymentRecord.webhookVerifiedAt = new Date();
      await paymentRecord.save({ session });

      // Update order
      const Order = (await import('../models/Order.js')).default;
      await Order.findByIdAndUpdate(
        paymentRecord.order,
        {
          paymentStatus: 'success',
          'paymentDetails.razorpayPaymentId': payment.id,
        },
        { session }
      );

      // Generate invoice (non-blocking)
      setImmediate(() => {
        InvoiceService.generateAndDeliverInvoice(paymentRecord.order).catch((err) =>
          console.error('[PaymentService] Webhook invoice error:', err)
        );
      });
    }
  }

  // Handle payment failed webhook
  async handlePaymentFailed(payload, session) {
    const { payload: { payment } } = payload;
    
    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayOrderId': payment.order_id,
    }).session(session);

    if (paymentRecord) {
      paymentRecord.status = PAYMENT_STATUS.FAILED;
      paymentRecord.failureReason = payment.error_description || 'Payment failed';
      paymentRecord.webhookReceivedAt = new Date();
      await paymentRecord.save({ session });

      // Update order
      const Order = (await import('../models/Order.js')).default;
      await Order.findByIdAndUpdate(
        paymentRecord.order,
        { paymentStatus: 'failed' },
        { session }
      );
    }
  }

  // Handle refund processed webhook
  async handleRefundProcessed(payload, session) {
    const { payload: { refund } } = payload;
    
    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayPaymentId': refund.payment_id,
    }).session(session);

    if (paymentRecord) {
      paymentRecord.status = PAYMENT_STATUS.REFUNDED;
      if (!paymentRecord.refundDetails) {
        paymentRecord.refundDetails = {};
      }
      paymentRecord.refundDetails.status = 'processed';
      paymentRecord.refundDetails.completedAt = new Date();
      paymentRecord.refundDetails.razorpayRefundId = refund.id;
      await paymentRecord.save({ session });
    }
  }

  // Process refund
  async processRefund(paymentId, userId, reason, session = null) {
    const payment = await Payment.findById(paymentId).session(session);

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    if (payment.status !== PAYMENT_STATUS.SUCCESS) {
      throw new AppError('Only successful payments can be refunded', 400);
    }

    // Initiate refund in payment gateway
    // This would call Razorpay API to create refund

    payment.refundDetails = {
      amount: payment.amount,
      reason,
      initiatedBy: userId,
      initiatedAt: new Date(),
      status: 'pending',
    };

    await payment.save({ session });
    return payment;
  }

  // Get payment by ID
  async getPaymentById(paymentId) {
    const payment = await Payment.findById(paymentId)
      .populate('order')
      .populate('user', 'fullName email')
      .lean();

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    return payment;
  }

  // Get payments for user
  async getUserPayments(userId, query = {}) {
    const {
      page = 1,
      limit = 10,
      status,
      fromDate,
      toDate,
    } = query;

    const skip = (page - 1) * limit;

    const filter = { user: userId };
    
    if (status) {
      filter.status = status;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) filter.createdAt.$lte = new Date(toDate);
    }

    const [payments, total] = await Promise.all([
      Payment.find(filter)
        .populate('order', 'orderNumber totalAmount status')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Payment.countDocuments(filter),
    ]);

    return {
      payments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get payment statistics
  async getPaymentStatistics(shopId, period = 'month') {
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
        $lookup: {
          from: 'orders',
          localField: 'order',
          foreignField: '_id',
          as: 'orderDetails',
        },
      },
      { $unwind: '$orderDetails' },
      {
        $match: {
          'orderDetails.shop': mongoose.Types.ObjectId(shopId),
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ];

    const statistics = await Payment.aggregate(pipeline);

    const result = {
      period,
      startDate,
      successful: { count: 0, amount: 0 },
      failed: { count: 0, amount: 0 },
      pending: { count: 0, amount: 0 },
      refunded: { count: 0, amount: 0 },
    };

    statistics.forEach(stat => {
      switch (stat._id) {
        case 'success':
          result.successful = { count: stat.count, amount: stat.totalAmount };
          break;
        case 'failed':
          result.failed = { count: stat.count, amount: stat.totalAmount };
          break;
        case 'pending':
          result.pending = { count: stat.count, amount: stat.totalAmount };
          break;
        case 'refunded':
          result.refunded = { count: stat.count, amount: stat.totalAmount };
          break;
      }
    });

    return result;
  }
}

export default new PaymentService();