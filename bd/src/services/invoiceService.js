import Order from '../models/Order.js';
import { generateInvoicePDF } from '../utils/invoiceGenerator.js';
import EmailService from './emailService.js';

class InvoiceService {
  getInvoiceDownloadUrl(orderId) {
    return `/api/v1/orders/${orderId}/invoice`;
  }

  async generateAndDeliverInvoice(orderId) {
    try {
      const order = await Order.findById(orderId)
        .populate('customer', 'fullName email phone')
        .populate('shop', 'name address contactNumber')
        .populate('items.product', 'name price unit');

      if (!order) {
        console.error(`[InvoiceService] Order not found: ${orderId}`);
        return;
      }

      if (order.invoice?.file?.size) {
        console.log(`[InvoiceService] Invoice already exists for order ${order.orderNumber}`);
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
          await EmailService.sendInvoiceEmail(customerEmail, order, buffer, filename);
          console.log(`[InvoiceService] Invoice email sent to ${customerEmail}`);
        } catch (emailErr) {
          console.error('[InvoiceService] Failed to send invoice email:', emailErr.message);
        }
      }

      console.log(`[InvoiceService] Invoice generated: ${invoiceUrl}`);
      return invoiceUrl;
    } catch (err) {
      console.error('[InvoiceService] Invoice generation failed:', err.message);
    }
  }
}

export default new InvoiceService();
