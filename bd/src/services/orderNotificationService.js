import Order from '../models/Order.js';
import EmailService from './emailService.js';
import NotificationService from './notificationService.js';
import logger from '../utils/logger.js';

class OrderNotificationService {
  async getOrderForNotifications(orderId) {
    return Order.findById(orderId)
      .populate('customer', 'fullName email')
      .populate({
        path: 'shop',
        select: 'name email owner',
        populate: {
          path: 'owner',
          select: 'fullName email',
        },
      })
      .lean();
  }

  getShopEmail(order) {
    return order?.shop?.email || order?.shop?.owner?.email || null;
  }

  // A missing recipient used to fall through a bare `if` and disappear without
  // a trace, which made "the email never arrived" impossible to tell apart from
  // "the email was never attempted". Both branches now leave a record.
  buildEmailJobs(order, { confirmed }) {
    const stage = confirmed ? 'order confirmation' : 'order placed';
    const ref = order.orderNumber || order._id;
    const jobs = [];

    if (order.customer?.email) {
      const send = confirmed
        ? EmailService.sendOrderConfirmationEmail(order.customer.email, order)
        : EmailService.sendOrderPlacedEmail(order.customer.email, order);

      jobs.push(
        send.catch((error) => {
          logger.error(
            `[OrderNotificationService] Failed to send customer ${stage} email for order ${ref}: ${error.message}`
          );
        })
      );
    } else {
      logger.warn(
        `[OrderNotificationService] Order ${ref} has no customer email — customer ${stage} email skipped`
      );
    }

    const shopEmail = this.getShopEmail(order);
    if (shopEmail) {
      jobs.push(
        EmailService.sendShopOrderNotificationEmail(shopEmail, order, { confirmed }).catch((error) => {
          logger.error(
            `[OrderNotificationService] Failed to send shop ${stage} email for order ${ref}: ${error.message}`
          );
        })
      );
    } else {
      logger.warn(
        `[OrderNotificationService] Order ${ref} has no shop or shop-owner email — shop ${stage} email skipped`
      );
    }

    // In-app + push notification to the owner of this order's shop only.
    jobs.push(
      NotificationService.notifyNewOrder(order, { confirmed }).catch((error) => {
        logger.error(
          `[OrderNotificationService] Failed to create shop owner ${stage} notification for order ${ref}: ${error.message}`
        );
      })
    );

    return jobs;
  }

  async sendOrderPlacedNotifications(orderId) {
    const order = await this.getOrderForNotifications(orderId);
    if (!order) {
      logger.warn(`[OrderNotificationService] Order ${orderId} not found — no notifications sent`);
      return;
    }

    await Promise.all(this.buildEmailJobs(order, { confirmed: false }));
  }

  async sendOrderConfirmedNotifications(orderId) {
    const order = await this.getOrderForNotifications(orderId);
    if (!order) {
      logger.warn(`[OrderNotificationService] Order ${orderId} not found — no notifications sent`);
      return;
    }

    await Promise.all(this.buildEmailJobs(order, { confirmed: true }));
  }
}

export default new OrderNotificationService();
