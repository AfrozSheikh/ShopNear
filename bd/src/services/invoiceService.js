import Order from '../models/Order.js';
import { generateInvoicePDF } from '../utils/invoiceGenerator.js';
import EmailService from './emailService.js';
import logger from '../utils/logger.js';

class InvoiceService {
  getInvoiceDownloadUrl(orderId) {
    return `/api/v1/orders/${orderId}/invoice`;
  }

  async generateAndDeliverInvoice(orderId) {
    try {
      const order = await Order.findById(orderId)
        .populate('customer', 'fullName email phone')
        .populate('shop', 'name address contactNumber alternateNumber email gstNumber images')
        .populate('items.product', 'name price unit');

      if (!order) {
        logger.error(`[InvoiceService] Order not found: ${orderId}`);
        return;
      }

      if (order.invoice?.file?.size) {
        logger.info(`[InvoiceService] Invoice already exists for order ${order.orderNumber}`);
        return order.invoice.url || this.getInvoiceDownloadUrl(order._id);
      }

      const generatedAt = new Date();
      const invoiceNumber = `INV-${order.orderNumber}`;
      const invoiceUrl = this.getInvoiceDownloadUrl(order._id);

      order.invoice = {
        number: invoiceNumber,
        generatedAt,
        url: invoiceUrl,
      };

      const { buffer: rawBuffer, filename } = await generateInvoicePDF(order.toObject ? order.toObject() : order);

      // Puppeteer >=21 returns Uint8Array instead of Buffer — normalise to Buffer
      const buffer = Buffer.isBuffer(rawBuffer) ? rawBuffer : Buffer.from(rawBuffer);

      // Use $set with dot-notation to avoid MongoDB path-collision on invoice.file.data
      await Order.findByIdAndUpdate(orderId, {
        $set: {
          'invoice.url': invoiceUrl,
          'invoice.number': invoiceNumber,
          'invoice.generatedAt': generatedAt,
          'invoice.file.data': buffer,
          'invoice.file.contentType': 'application/pdf',
          'invoice.file.filename': filename,
          'invoice.file.size': buffer.length,
        },
      });

      const customerEmail = order.customer?.email;
      if (customerEmail) {
        try {
          // sendEmail logs the accepted recipients itself on success.
          await EmailService.sendInvoiceEmail(customerEmail, order, buffer, filename);
        } catch (emailErr) {
          logger.error(
            `[InvoiceService] Failed to send invoice email for order ${order.orderNumber} to ${customerEmail}: ${emailErr.message}`
          );
        }
      } else {
        logger.warn(
          `[InvoiceService] Order ${order.orderNumber} has no customer email — invoice not emailed`
        );
      }

      logger.info(`[InvoiceService] Invoice generated: ${invoiceUrl}`);
      return invoiceUrl;
    } catch (err) {
      logger.error(`[InvoiceService] Invoice generation failed for order ${orderId}: ${err.message}`);
    }
  }
}

export default new InvoiceService();
