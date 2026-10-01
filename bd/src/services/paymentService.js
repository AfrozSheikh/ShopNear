import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import Shop from '../models/Shop.js';
import AppError from '../utils/AppError.js';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  fetchRazorpayOrderPayments,
  isRazorpayConfigured,
  refundRazorpayPayment,
} from '../config/razorpay.js';
import { ORDER_STATUS, PAYMENT_METHODS, PAYMENT_STATUS } from '../config/constants.js';
import mongoose from 'mongoose';
import InvoiceService from './invoiceService.js';
import InventoryService from './inventoryService.js';
import OrderNotificationService from './orderNotificationService.js';
import RouteService from './routeService.js';

class PaymentService {
  calculateOrderPaymentSnapshot(order, payments = []) {
    const grossPaid = payments.reduce((sum, payment) => {
      if (payment.status !== PAYMENT_STATUS.SUCCESS) {
        return sum;
      }
      return sum + payment.amount;
    }, 0);

    const refundedAmount = payments.reduce((sum, payment) => {
      if (payment.status !== PAYMENT_STATUS.REFUNDED) {
        return sum;
      }
      return sum + (payment.refundDetails?.amount || payment.amount || 0);
    }, 0);

    const amountPaid = Math.max(grossPaid, 0);
    const lastSuccessfulPayment = [...payments]
      .filter((payment) => payment.status === PAYMENT_STATUS.SUCCESS)
      .sort((a, b) => new Date(b.paymentDate || b.createdAt) - new Date(a.paymentDate || a.createdAt))[0];

    const isClosedWithoutDue = [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status);
    const rawDue = Math.max((order.totalAmount || 0) - amountPaid, 0);
    const amountDue = isClosedWithoutDue ? 0 : rawDue;

    const hasFailedPayments = payments.some((payment) => payment.status === PAYMENT_STATUS.FAILED);
    const hasPendingPayments = payments.some((payment) => payment.status === PAYMENT_STATUS.PENDING);

    let paymentStatus = PAYMENT_STATUS.PENDING;
    if (refundedAmount > 0 && amountPaid === 0 && isClosedWithoutDue) {
      paymentStatus = PAYMENT_STATUS.REFUNDED;
    } else if (amountPaid >= (order.totalAmount || 0) && (order.totalAmount || 0) > 0) {
      paymentStatus = PAYMENT_STATUS.SUCCESS;
    } else if (amountPaid > 0) {
      paymentStatus = PAYMENT_STATUS.PARTIAL;
    } else if (hasFailedPayments && !hasPendingPayments) {
      paymentStatus = PAYMENT_STATUS.FAILED;
    }

    return {
      amountPaid,
      amountRefunded: refundedAmount,
      amountDue,
      paymentStatus,
      paymentSummary: {
        totalTransactions: payments.length,
        successfulTransactions: payments.filter((payment) => payment.status === PAYMENT_STATUS.SUCCESS).length,
        lastPaymentAt: lastSuccessfulPayment?.paymentDate || lastSuccessfulPayment?.createdAt || null,
        lastPaymentMethod: lastSuccessfulPayment?.method || null,
      },
    };
  }

  async syncOrderPaymentLedger(orderId, session = null) {
    const options = session ? { session } : {};
    const order = await Order.findById(orderId).session(session);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    const payments = await Payment.find({ order: orderId }).session(session);
    const snapshot = this.calculateOrderPaymentSnapshot(order, payments);

    order.amountPaid = snapshot.amountPaid;
    order.amountRefunded = snapshot.amountRefunded;
    order.amountDue = snapshot.amountDue;
    order.paymentStatus = snapshot.paymentStatus;
    order.paymentSummary = snapshot.paymentSummary;

    await order.save(options);
    return order;
  }

  async getOrderPayments(orderId) {
    return Payment.find({ order: orderId })
      .populate('recordedBy', 'fullName role')
      .sort({ paymentDate: -1, createdAt: -1 })
      .lean();
  }

  queueSuccessfulOrderTasks(orderId, shouldNotify) {
    if (shouldNotify) {
      setImmediate(() => {
        OrderNotificationService.sendOrderConfirmedNotifications(orderId).catch((err) =>
          console.error('[PaymentService] Order confirmation notification error:', err)
        );
      });
    }

    setImmediate(() => {
      InvoiceService.generateAndDeliverInvoice(orderId).catch((err) =>
        console.error('[PaymentService] Invoice generation error:', err)
      );
    });
  }

  async recoverCancelledOnlineOrder(order, session = null) {
    if (!(order.status === ORDER_STATUS.CANCELLED && order.checkoutStage === 'payment_failed')) {
      return order;
    }

    // If a captured payment arrives after the checkout was auto-closed, try to restore the order.
    await InventoryService.reReserveOrderStock(order, order.customer, session);
    order.status = ORDER_STATUS.REQUESTED;
    order.cancellationReason = undefined;
    order.cancelledBy = undefined;
    order.cancelledAt = undefined;
    return order;
  }

  async markOrderConfirmed(orderId, session = null) {
    const order = await Order.findById(orderId).session(session);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    await this.recoverCancelledOnlineOrder(order, session);
    if (order.isModified()) {
      await order.save(session ? { session } : {});
    }
    const syncedOrder = await this.syncOrderPaymentLedger(orderId, session);
    const now = new Date();
    const shouldNotify = !syncedOrder.confirmationNotifiedAt;

    syncedOrder.checkoutStage = 'confirmed';
    syncedOrder.confirmedAt = syncedOrder.confirmedAt || now;
    syncedOrder.confirmationNotifiedAt = syncedOrder.confirmationNotifiedAt || now;
    syncedOrder.paymentFailedAt = undefined;
    syncedOrder.paymentFailureReason = undefined;

    await syncedOrder.save(session ? { session } : {});
    return { order: syncedOrder, shouldNotify };
  }

  async failOnlineCheckout(payment, reason, session = null, options = {}) {
    const { actorId = null, webhookReceived = false } = options;
    const failedAt = new Date();
    const saveOptions = session ? { session } : {};

    if (payment.status === PAYMENT_STATUS.SUCCESS) {
      const order = await Order.findById(payment.order).session(session);
      return order;
    }

    payment.status = PAYMENT_STATUS.FAILED;
    payment.failureReason = reason;
    payment.lastAttemptAt = failedAt;
    if (webhookReceived) {
      payment.webhookReceivedAt = failedAt;
    }
    await payment.save(saveOptions);

    const order = await Order.findById(payment.order).session(session);
    if (!order) {
      return null;
    }

    if (order.paymentMethod !== PAYMENT_METHODS.RAZORPAY) {
      await this.syncOrderPaymentLedger(order._id, session);
      return order;
    }

    order.checkoutStage = 'payment_failed';
    order.paymentFailedAt = failedAt;
    order.paymentFailureReason = reason;

    if (![ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status)) {
      await InventoryService.releaseOrderStock(order, actorId || payment.user, session);
      order.status = ORDER_STATUS.CANCELLED;
      order.cancellationReason = reason;
      order.cancelledAt = failedAt;
      if (actorId) {
        order.cancelledBy = actorId;
      }
    }

    await order.save(saveOptions);
    await this.syncOrderPaymentLedger(order._id, session);
    return order;
  }

  // Create payment for order
  async createPayment(order, session = null) {
    try {
      // Razorpay Route: if this order's shop has an activated linked account, attach
      // a held transfer so the captured money is routed straight to the shopkeeper's
      // bank account. A shop that hasn't onboarded gets the legacy single-account flow.
      let routeTransfers = null;
      let routeAccountId = null;
      let shop = null;
      try {
        shop = await Shop.findById(order.shop).session(session);
        // A shop Razorpay approved since we last looked should start receiving
        // routed payments now, not after someone presses Refresh.
        await RouteService.refreshStatusIfStale(shop);
        const transfers = RouteService.buildOrderTransfers(shop, order.totalAmount, order);
        if (transfers) {
          routeTransfers = transfers;
          routeAccountId = shop.razorpayRoute.accountId;
        }
      } catch (routeErr) {
        // Never let a routing lookup block checkout — fall back to platform settlement.
        console.error('Route transfer setup skipped:', routeErr.message);
      }

      let razorpayOrder;
      try {
        razorpayOrder = await createRazorpayOrder(
          order.totalAmount,
          'INR',
          routeTransfers ? { transfers: routeTransfers } : {}
        );
      } catch (orderErr) {
        if (!routeTransfers) throw orderErr;
        // Razorpay refused the transfer (e.g. the linked account was suspended or
        // deactivated on their side). Don't lose the sale: take the payment into the
        // platform account the old way, and re-sync the shop so the next checkout
        // reflects its real status.
        console.error(
          `Route transfer rejected for shop ${order.shop}; retrying without transfers:`,
          orderErr.message
        );
        routeTransfers = null;
        routeAccountId = null;
        if (shop) RouteService.refreshStatus(shop).catch(() => {});
        razorpayOrder = await createRazorpayOrder(order.totalAmount, 'INR');
      }

      const paymentData = {
        order: order._id,
        user: order.customer,
        shop: order.shop,
        amount: order.totalAmount,
        currency: 'INR',
        method: PAYMENT_METHODS.RAZORPAY,
        status: PAYMENT_STATUS.PENDING,
        source: 'online_checkout',
        recordedBy: order.customer,
        gatewayDetails: {
          razorpayOrderId: razorpayOrder.id,
          ...(routeAccountId ? { routeAccountId, routeTransferStatus: 'pending' } : {}),
        },
        metadata: {
          customerPhone: order.deliveryDetails?.contactNumber,
        },
      };

      const options = session ? { session } : {};
      const payment = await Payment.create([paymentData], options);

      order.paymentDetails = {
        ...(order.paymentDetails || {}),
        razorpayOrderId: razorpayOrder.id,
      };
      await order.save(options);

      return {
        ...payment[0].toObject(),
        razorpayOrder,
      };
    } catch (error) {
      console.error('Payment creation failed:', error);
      // Keep the gateway's own reason. A blanket "Failed to create payment" hid a
      // rejected amount / bad key behind a generic 500 for far too long.
      throw new AppError(`Failed to start online payment: ${error.message}`, 502);
    }
  }

  async recordManualPayment(order, paymentData, session = null) {
    const { amount, method, notes, referenceNumber, recordedBy } = paymentData;

    if (!amount || Number(amount) <= 0) {
      throw new AppError('Payment amount must be greater than zero', 400);
    }

    if ([ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status)) {
      throw new AppError('Payments cannot be recorded for cancelled or rejected orders', 400);
    }

    await this.syncOrderPaymentLedger(order._id, session);
    const freshOrder = await Order.findById(order._id).session(session);

    if (!freshOrder) {
      throw new AppError('Order not found', 404);
    }

    if (freshOrder.amountDue <= 0) {
      throw new AppError('This order has already been fully settled', 400);
    }

    if (Number(amount) > freshOrder.amountDue) {
      throw new AppError(`Payment cannot exceed pending amount of ${freshOrder.amountDue}`, 400);
    }

    const options = session ? { session } : {};
    const [payment] = await Payment.create([{
      order: freshOrder._id,
      user: freshOrder.customer,
      shop: freshOrder.shop,
      amount: Number(amount),
      currency: 'INR',
      status: PAYMENT_STATUS.SUCCESS,
      method,
      source: 'manual_collection',
      recordedBy,
      paymentDate: new Date(),
      lastAttemptAt: new Date(),
      referenceNumber,
      notes,
    }], options);

    const updatedOrder = await this.syncOrderPaymentLedger(freshOrder._id, session);
    return { payment, order: updatedOrder };
  }

  // Verify payment
  async verifyPayment(orderId, paymentId, signature, requesterId = null) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let shouldNotify = false;
    let committed = false;

    try {
      const payment = await Payment.findOne({
        'gatewayDetails.razorpayOrderId': orderId,
      }).session(session);

      if (!payment) {
        throw new AppError('Payment not found', 404);
      }

      // Only the customer who owns this payment may confirm it. This blocks an
      // attacker from replaying another user's order id to force a state change.
      if (requesterId && payment.user?.toString() !== requesterId.toString()) {
        throw new AppError('You are not authorized to verify this payment', 403);
      }

      if (payment.status === PAYMENT_STATUS.SUCCESS) {
        if (session) await session.commitTransaction();
        return payment;
      }

      const isValid = verifyRazorpayPayment(orderId, paymentId, signature);

      if (!isValid) {
        // The recorded failure must survive the 400 we are about to throw, so commit
        // it and mark the session done — otherwise the catch below would abort an
        // already-committed transaction and surface a 500 in place of this error.
        await this.failOnlineCheckout(payment, 'Invalid payment signature', session, {
          actorId: payment.user,
        });
        if (session) {
          await session.commitTransaction();
          committed = true;
        }
        throw new AppError('Payment verification failed', 400);
      }

      payment.status = PAYMENT_STATUS.SUCCESS;
      payment.gatewayDetails.razorpayPaymentId = paymentId;
      payment.gatewayDetails.razorpaySignature = signature;
      payment.paymentDate = new Date();
      payment.lastAttemptAt = new Date();
      await payment.save({ session });

      const { order, shouldNotify: needsNotification } = await this.markOrderConfirmed(payment.order, session);
      shouldNotify = needsNotification;
      order.paymentDetails = {
        ...(order.paymentDetails || {}),
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
      };
      await order.save({ session });

      if (session) {
        await session.commitTransaction();
        committed = true;
      }

      this.queueSuccessfulOrderTasks(payment.order.toString(), shouldNotify);

      // Record the Route transfer (if any) that Razorpay created on capture, so it can
      // later be released on completion or reversed on cancellation. Best-effort.
      if (payment.gatewayDetails?.routeAccountId) {
        setImmediate(() => {
          RouteService.captureTransferForPayment(payment).catch((err) =>
            console.error('captureTransferForPayment error:', err.message)
          );
        });
      }

      return payment;
    } catch (error) {
      if (session && !committed) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  /**
   * Ask Razorpay what really happened to an online order, and settle ours to match.
   *
   * The browser `handler` callback is the only thing that normally marks a payment
   * successful. When it never runs — tab closed, network drop, a rejected verify —
   * the money is captured at the gateway but our order sits at paymentStatus
   * 'pending' forever, which blocks the shop owner from accepting it. The webhook
   * would catch this, but it needs a configured webhook secret; polling the orders
   * API needs nothing beyond the keys we already use to create orders.
   *
   * Returns true when the order ends up fully paid.
   */
  async reconcileRazorpayOrder(order, session = null) {
    if (!order || order.paymentMethod !== PAYMENT_METHODS.RAZORPAY) {
      return false;
    }

    if (order.paymentStatus === PAYMENT_STATUS.SUCCESS) {
      return true;
    }

    if (!isRazorpayConfigured()) {
      return false;
    }

    let payment = await Payment.findOne({
      order: order._id,
      method: PAYMENT_METHODS.RAZORPAY,
    }).session(session);

    // An order whose Payment row never got written (gateway failed mid-creation)
    // can still have a razorpay order id recorded on the order itself.
    const razorpayOrderId =
      payment?.gatewayDetails?.razorpayOrderId || order.paymentDetails?.razorpayOrderId;

    if (!razorpayOrderId) {
      return false;
    }

    let gatewayPayments = [];
    try {
      gatewayPayments = await fetchRazorpayOrderPayments(razorpayOrderId);
    } catch (error) {
      console.error(`[PaymentService] Razorpay reconcile lookup failed for ${razorpayOrderId}:`, error);
      return false;
    }

    const captured = gatewayPayments.find((entry) => entry.status === 'captured');
    if (!captured) {
      return false;
    }

    const saveOptions = session ? { session } : {};

    if (!payment) {
      const [created] = await Payment.create([{
        order: order._id,
        user: order.customer,
        shop: order.shop,
        amount: order.totalAmount,
        currency: 'INR',
        method: PAYMENT_METHODS.RAZORPAY,
        status: PAYMENT_STATUS.PENDING,
        source: 'online_checkout',
        recordedBy: order.customer,
        gatewayDetails: { razorpayOrderId },
        notes: 'Recreated during Razorpay reconciliation',
      }], saveOptions);
      payment = created;
    }

    payment.status = PAYMENT_STATUS.SUCCESS;
    payment.gatewayDetails = {
      ...(payment.gatewayDetails?.toObject?.() || payment.gatewayDetails || {}),
      razorpayOrderId,
      razorpayPaymentId: captured.id,
    };
    payment.paymentDate = new Date(captured.created_at ? captured.created_at * 1000 : Date.now());
    payment.lastAttemptAt = new Date();
    payment.failureReason = undefined;
    await payment.save(saveOptions);

    // markOrderConfirmed already un-cancels an order that was closed out while the
    // payment was in flight, re-reserving its stock, then re-syncs the ledger.
    const { order: confirmedOrder, shouldNotify } = await this.markOrderConfirmed(order._id, session);
    confirmedOrder.paymentDetails = {
      ...(confirmedOrder.paymentDetails || {}),
      razorpayOrderId,
      razorpayPaymentId: captured.id,
    };
    await confirmedOrder.save(saveOptions);

    this.queueSuccessfulOrderTasks(order._id.toString(), shouldNotify);

    // A routed payment recovered here still needs its transfer recorded.
    if (payment.gatewayDetails?.routeAccountId) {
      setImmediate(() => {
        RouteService.captureTransferForPayment(payment).catch((err) =>
          console.error('captureTransferForPayment (reconcile) error:', err.message)
        );
      });
    }

    return confirmedOrder.paymentStatus === PAYMENT_STATUS.SUCCESS;
  }

  // Handle webhook
  async handleWebhook(event, payload) {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();
    let postCommitTask = null;

    try {
      switch (event) {
        case 'payment.captured':
          postCommitTask = await this.handlePaymentCaptured(payload, session);
          break;
        case 'payment.failed':
          await this.handlePaymentFailed(payload, session);
          break;
        case 'refund.processed':
          await this.handleRefundProcessed(payload, session);
          break;
        // Razorpay Route — transfer lifecycle and linked-account activation.
        case 'transfer.processed':
        case 'transfer.failed':
          postCommitTask = () =>
            RouteService.handleTransferWebhook(event, payload).catch((err) =>
              console.error(`[PaymentService] ${event} webhook error:`, err.message)
            );
          break;
        case 'product.route.under_review':
        case 'product.route.needs_clarification':
        case 'product.route.activated':
          postCommitTask = () =>
            RouteService.handleProductWebhook(payload).catch((err) =>
              console.error(`[PaymentService] ${event} webhook error:`, err.message)
            );
          break;
        default:
          console.log('Unhandled webhook event:', event);
      }

      if (session) await session.commitTransaction();
      if (postCommitTask) {
        postCommitTask();
      }
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
    }
  }

  async handlePaymentCaptured(payload, session) {
    // `payload` is the full webhook body; the payment sits at payload.payment.entity.
    const payment = payload?.payload?.payment?.entity;
    if (!payment) return null;

    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayOrderId': payment.order_id,
    }).session(session);

    if (paymentRecord) {
      if (paymentRecord.status === PAYMENT_STATUS.SUCCESS) {
        return null;
      }

      paymentRecord.status = PAYMENT_STATUS.SUCCESS;
      paymentRecord.gatewayDetails.razorpayPaymentId = payment.id;
      paymentRecord.gatewayDetails.razorpayWebhookData = payload;
      paymentRecord.paymentDate = new Date();
      paymentRecord.webhookReceivedAt = new Date();
      paymentRecord.webhookVerifiedAt = new Date();
      await paymentRecord.save({ session });

      const { shouldNotify } = await this.markOrderConfirmed(paymentRecord.order, session);
      return () => {
        this.queueSuccessfulOrderTasks(paymentRecord.order.toString(), shouldNotify);
        // Record the routed transfer (if this order was split to a linked account).
        if (paymentRecord.gatewayDetails?.routeAccountId) {
          RouteService.captureTransferForPayment(paymentRecord).catch((err) =>
            console.error('captureTransferForPayment (webhook) error:', err.message)
          );
        }
      };
    }

    return null;
  }

  async handlePaymentFailed(payload, session) {
    const payment = payload?.payload?.payment?.entity;
    if (!payment) return;

    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayOrderId': payment.order_id,
    }).session(session);

    if (paymentRecord) {
      await this.failOnlineCheckout(
        paymentRecord,
        payment.error_description || 'Payment failed',
        session,
        { actorId: paymentRecord.user, webhookReceived: true }
      );
    }
  }

  async handleRefundProcessed(payload, session) {
    const refund = payload?.payload?.refund?.entity;
    if (!refund) return;

    const paymentRecord = await Payment.findOne({
      'gatewayDetails.razorpayPaymentId': refund.payment_id,
    }).session(session);

    if (paymentRecord) {
      paymentRecord.status = PAYMENT_STATUS.REFUNDED;
      paymentRecord.source = 'refund';
      paymentRecord.refundDetails = {
        ...(paymentRecord.refundDetails || {}),
        amount: refund.amount ? refund.amount / 100 : paymentRecord.amount,
        completedAt: new Date(),
        razorpayRefundId: refund.id,
        status: 'processed',
      };
      await paymentRecord.save({ session });

      await this.syncOrderPaymentLedger(paymentRecord.order, session);
    }
  }

  // Cancel an online order that has no Payment row behind it, releasing its stock.
  // Mirrors what failOnlineCheckout does to the order, minus the payment bookkeeping.
  async closeOrphanedOnlineOrder(order, reason, actorId = null, session = null) {
    const failedAt = new Date();

    order.checkoutStage = 'payment_failed';
    order.paymentFailedAt = failedAt;
    order.paymentFailureReason = reason;

    if (![ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status)) {
      // Best-effort: freeing stock must not block closing the order — a stuck order
      // is worse than a stock count that needs a manual recount.
      try {
        await InventoryService.releaseOrderStock(order, actorId || order.customer, session);
      } catch (releaseError) {
        console.error(
          `[PaymentService] Could not release reservation for order ${order.orderNumber}:`,
          releaseError.message
        );
      }

      order.status = ORDER_STATUS.CANCELLED;
      order.cancellationReason = reason;
      order.cancelledAt = failedAt;
      if (actorId) {
        order.cancelledBy = actorId;
      }
    }

    await order.save(session ? { session } : {});
    await this.syncOrderPaymentLedger(order._id, session);
    return order;
  }

  async abandonPendingCheckout(orderId, userId, reason = 'Checkout closed before payment confirmation') {
    const useTransaction = process.env.ENABLE_TRANSACTIONS === 'true';
    const session = useTransaction ? await mongoose.startSession() : null;
    if (session) session.startTransaction();

    try {
      const order = await Order.findOne({
        _id: orderId,
        customer: userId,
        paymentMethod: PAYMENT_METHODS.RAZORPAY,
      }).session(session);

      if (!order) {
        throw new AppError('Online order not found', 404);
      }

      if (order.checkoutStage === 'confirmed' || order.paymentStatus === PAYMENT_STATUS.SUCCESS) {
        if (session) await session.commitTransaction();
        return order;
      }

      if (order.checkoutStage === 'payment_failed' || order.status === ORDER_STATUS.CANCELLED) {
        if (session) await session.commitTransaction();
        return order;
      }

      // Before closing anything, check whether the money actually went through —
      // a customer who paid and then closed the tab must not lose their order.
      if (await this.reconcileRazorpayOrder(order, session)) {
        if (session) await session.commitTransaction();
        return await Order.findById(orderId);
      }

      const payment = await Payment.findOne({
        order: orderId,
        method: PAYMENT_METHODS.RAZORPAY,
      }).session(session);

      if (payment) {
        await this.failOnlineCheckout(payment, reason, session, { actorId: userId });
      } else {
        // No Payment row at all — the gateway rejected the order before one could be
        // written. Close the order directly instead of 404ing and stranding it.
        await this.closeOrphanedOnlineOrder(order, reason, userId, session);
      }

      if (session) await session.commitTransaction();
      return order;
    } catch (error) {
      if (session) await session.abortTransaction();
      throw error;
    } finally {
      if (session) session.endSession();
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

    // An online payment is only truly refunded once Razorpay has sent the money back
    // — that happens in issueGatewayRefund, after the caller's transaction commits.
    // Offline payments (cash/UPI recorded by the shop) have no gateway leg.
    const needsGateway =
      payment.method === PAYMENT_METHODS.RAZORPAY && Boolean(payment.gatewayDetails?.razorpayPaymentId);

    payment.status = PAYMENT_STATUS.REFUNDED;
    payment.source = 'refund';
    payment.refundDetails = {
      amount: payment.amount,
      reason,
      initiatedBy: userId,
      initiatedAt: new Date(),
      ...(needsGateway ? {} : { completedAt: new Date() }),
      status: needsGateway ? 'pending' : 'processed',
    };

    await payment.save({ session });
    await this.syncOrderPaymentLedger(payment.order, session);

    return payment;
  }

  /**
   * Send an online payment's refund back to the customer through Razorpay.
   *
   * Call AFTER the transaction that ran processRefund has committed — a gateway
   * refund can't be rolled back. For a payment routed to a shop's linked account,
   * `reverse_all` makes Razorpay recover the money from the shop before refunding,
   * so the platform doesn't fund it. Idempotent: a payment that already has a
   * Razorpay refund id is skipped. Failures are recorded as refundDetails.status
   * 'failed' (and logged) so they can be retried or handled by hand.
   */
  async issueGatewayRefund(paymentId) {
    const payment = await Payment.findById(paymentId);
    if (!payment) return null;

    const gd = payment.gatewayDetails || {};
    if (
      payment.method !== PAYMENT_METHODS.RAZORPAY ||
      !gd.razorpayPaymentId ||
      payment.refundDetails?.razorpayRefundId
    ) {
      return payment;
    }

    const amountPaise = Math.round((payment.refundDetails?.amount || payment.amount) * 100);
    const routed = Boolean(gd.routeAccountId);
    const notes = { orderId: String(payment.order), reason: String(payment.refundDetails?.reason || '').slice(0, 250) };

    const markRefunded = async (refund, reversed) => {
      payment.refundDetails.razorpayRefundId = refund.id;
      payment.refundDetails.status = refund.status === 'processed' ? 'processed' : 'pending';
      if (refund.status === 'processed') payment.refundDetails.completedAt = new Date();
      if (reversed) payment.gatewayDetails.routeTransferStatus = 'reversed';
      await payment.save();
      console.log(`[PaymentService] Refund ${refund.id} issued for payment ${payment._id} (${refund.status})`);
    };

    try {
      if (routed) {
        // Make sure the transfer is known so Razorpay has something to reverse.
        await RouteService.resolveTransferForPayment(payment).catch(() => null);
      }
      const refund = await refundRazorpayPayment(gd.razorpayPaymentId, amountPaise, {
        reverseAll: routed,
        notes,
      });
      await markRefunded(refund, routed);
      return payment;
    } catch (firstErr) {
      const firstReason = firstErr?.error?.description || firstErr?.message || 'Unknown error';

      // A routed refund can fail if reverse_all can't be applied. Fall back to
      // reversing the transfer ourselves, then refunding plainly.
      if (routed) {
        try {
          const reversed = await RouteService.reverseTransferForPayment(payment);
          if (reversed) {
            const refund = await refundRazorpayPayment(gd.razorpayPaymentId, amountPaise, { notes });
            await markRefunded(refund, true);
            return payment;
          }
        } catch (fallbackErr) {
          console.error(
            `[PaymentService] Refund fallback failed for payment ${payment._id}:`,
            fallbackErr?.error?.description || fallbackErr?.message
          );
        }
      }

      payment.refundDetails.status = 'failed';
      await payment.save();
      console.error(
        `[PaymentService] REFUND FAILED for payment ${payment._id} — customer NOT refunded: ${firstReason}`
      );
      return payment;
    }
  }

  // Issue the gateway refund for every refunded-but-not-yet-sent online payment of
  // an order. Called after an order is rejected or cancelled.
  async issueGatewayRefundsForOrder(orderId) {
    const payments = await Payment.find({
      order: orderId,
      method: PAYMENT_METHODS.RAZORPAY,
      status: PAYMENT_STATUS.REFUNDED,
      'gatewayDetails.razorpayPaymentId': { $exists: true, $ne: null },
      'refundDetails.razorpayRefundId': { $exists: false },
    }).select('_id');

    for (const { _id } of payments) {
      await this.issueGatewayRefund(_id);
    }
  }

  // Get payment by ID. `requester` ({ userId, role }) is required so we can
  // enforce that only the paying customer, the shop that owns the order, or an
  // admin may read a payment record.
  async getPaymentById(paymentId, requester = {}) {
    const payment = await Payment.findById(paymentId)
      .populate({ path: 'order', populate: { path: 'shop', select: 'owner name' } })
      .populate('user', 'fullName email')
      .populate('recordedBy', 'fullName role')
      .lean();

    if (!payment) {
      throw new AppError('Payment not found', 404);
    }

    const { userId, role } = requester;
    const isAdmin = role === 'admin';
    const isPayer = userId && payment.user?._id?.toString() === userId.toString();
    const shopOwnerId = payment.order?.shop?.owner?.toString();
    const isShopOwner = userId && shopOwnerId && shopOwnerId === userId.toString();

    if (!isAdmin && !isPayer && !isShopOwner) {
      throw new AppError('You are not authorized to view this payment', 403);
    }

    // Never expose gateway secrets / raw webhook payloads to API clients.
    if (payment.gatewayDetails) {
      delete payment.gatewayDetails.razorpaySignature;
      delete payment.gatewayDetails.razorpayWebhookData;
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
        .populate('order', 'orderNumber totalAmount status amountPaid amountDue')
        .sort({ createdAt: -1 })
        .skip(parseInt(skip, 10))
        .limit(parseInt(limit, 10))
        .lean(),
      Payment.countDocuments(filter),
    ]);

    return {
      payments,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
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
          'orderDetails.shop': new mongoose.Types.ObjectId(shopId),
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
      partial: { count: 0, amount: 0 },
      refunded: { count: 0, amount: 0 },
    };

    statistics.forEach((stat) => {
      switch (stat._id) {
        case PAYMENT_STATUS.SUCCESS:
          result.successful = { count: stat.count, amount: stat.totalAmount };
          break;
        case PAYMENT_STATUS.FAILED:
          result.failed = { count: stat.count, amount: stat.totalAmount };
          break;
        case PAYMENT_STATUS.PENDING:
          result.pending = { count: stat.count, amount: stat.totalAmount };
          break;
        case PAYMENT_STATUS.PARTIAL:
          result.partial = { count: stat.count, amount: stat.totalAmount };
          break;
        case PAYMENT_STATUS.REFUNDED:
          result.refunded = { count: stat.count, amount: stat.totalAmount };
          break;
      }
    });

    return result;
  }
}

export default new PaymentService();
