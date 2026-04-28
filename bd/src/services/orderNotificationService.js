import Order from '../models/Order.js';
import EmailService from './emailService.js';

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

  async sendOrderPlacedNotifications(orderId) {
    const order = await this.getOrderForNotifications(orderId);
    if (!order) {
      return;
    }

    const jobs = [];

    if (order.customer?.email) {
      jobs.push(
        EmailService.sendOrderPlacedEmail(order.customer.email, order).catch((error) => {
          console.error('[OrderNotificationService] Failed to send customer order placed email:', error.message);
        })
      );
    }

    const shopEmail = this.getShopEmail(order);
    if (shopEmail) {
      jobs.push(
        EmailService.sendShopOrderNotificationEmail(shopEmail, order, { confirmed: false }).catch((error) => {
          console.error('[OrderNotificationService] Failed to send shop order placed email:', error.message);
        })
      );
    }

    await Promise.all(jobs);
  }

  async sendOrderConfirmedNotifications(orderId) {
    const order = await this.getOrderForNotifications(orderId);
    if (!order) {
      return;
    }

    const jobs = [];

    if (order.customer?.email) {
      jobs.push(
        EmailService.sendOrderConfirmationEmail(order.customer.email, order).catch((error) => {
          console.error('[OrderNotificationService] Failed to send customer order confirmation email:', error.message);
        })
      );
    }

    const shopEmail = this.getShopEmail(order);
    if (shopEmail) {
      jobs.push(
        EmailService.sendShopOrderNotificationEmail(shopEmail, order, { confirmed: true }).catch((error) => {
          console.error('[OrderNotificationService] Failed to send shop order confirmation email:', error.message);
        })
      );
    }

    await Promise.all(jobs);
  }
}

export default new OrderNotificationService();
