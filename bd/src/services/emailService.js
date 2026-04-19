import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: process.env.EMAIL_PORT === '465',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  async sendEmail({ to, subject, html, text, attachments }) {
    try {
      const mailOptions = {
        from: `"ShopNear" <${process.env.EMAIL_FROM}>`,
        to,
        subject,
        html,
        text,
        ...(attachments && { attachments }),
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent:', info.messageId);
      return info;
    } catch (error) {
      console.error('Email sending failed:', error);
      throw new Error('Failed to send email');
    }
  }

  async sendOTPEmail(email, otp) {
    const subject = 'ShopNear Email Verification';
    const paymentMethodLabel =
      order.paymentMethod === 'razorpay'
        ? 'Online Payment'
        : order.paymentMethod === 'pay_later'
          ? 'Pay Later (Shop Credit)'
          : 'Cash';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
          }
          .content {
            padding: 40px 30px;
            text-align: center;
          }
          .otp-code {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            font-size: 36px;
            font-weight: bold;
            letter-spacing: 5px;
            color: #667eea;
            border: 2px dashed #667eea;
          }
          .button {
            display: inline-block;
            padding: 12px 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
            font-weight: 500;
          }
          .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }
          .note {
            font-size: 14px;
            color: #999;
            margin-top: 20px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to ShopNear! 🎉</h1>
          </div>
          <div class="content">
            <h2>Email Verification</h2>
            <p>Thank you for registering with ShopNear. Please verify your email address using the OTP below:</p>
            
            <div class="otp-code">${otp}</div>
            
            <p>This OTP will expire in 10 minutes.</p>
            
            <p>If you didn't request this verification, please ignore this email.</p>
            
            <p class="note">For security reasons, never share this OTP with anyone.</p>
          </div>
          <div class="footer">
            <p>© 2025 ShopNear. All rights reserved.</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendWelcomeEmail(email, name) {
    const subject = 'Welcome to ShopNear!';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to ShopNear</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
          }
          .content {
            padding: 40px 30px;
          }
          .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to ShopNear! 🎉</h1>
          </div>
          <div class="content">
            <h2>Hello ${name},</h2>
            <p>Welcome to ShopNear! We're excited to have you on board.</p>
            <p>With ShopNear, you can:</p>
            <ul>
              <li>Discover local shops near you</li>
              <li>Check real-time product availability</li>
              <li>Order online or choose pickup</li>
              <li>Get the best deals from local stores</li>
            </ul>
            <p>Start exploring shops near you today!</p>
          </div>
          <div class="footer">
            <p>© 2025 ShopNear. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendOrderConfirmationEmail(email, order) {
    const subject = `Order Confirmed #${order.orderNumber}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Confirmation</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
          }
          .container {
            max-width: 600px;
            margin: 20px auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
          }
          .content {
            padding: 40px 30px;
          }
          .order-details {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
          }
          .order-item {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            border-bottom: 1px solid #ddd;
          }
          .total {
            font-size: 18px;
            font-weight: bold;
            margin-top: 20px;
            text-align: right;
          }
          .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Order Confirmed! ✅</h1>
          </div>
          <div class="content">
            <h2>Thank you for your order!</h2>
            <p>Your order has been confirmed and is being processed.</p>
            
            <div class="order-details">
              <h3>Order #${order.orderNumber}</h3>
              ${order.items.map(item => `
                <div class="order-item">
                  <span>${item.name} x ${item.quantity}</span>
                  <span>₹${item.totalPrice}</span>
                </div>
              `).join('')}
              <div class="total">
                Total: ₹${order.totalAmount}
              </div>
            </div>
            
            <p>You can track your order status in the ShopNear app.</p>
          </div>
          <div class="footer">
            <p>© 2025 ShopNear. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  /**
   * Sends a payment success email with the PDF invoice attached.
   * @param {string} email  - Customer email address
   * @param {Object} order  - Populated order object
   * @param {Buffer} pdfBuffer - PDF file buffer
   * @param {string} filename  - Attachment filename (e.g. invoice-ORD-XXX.pdf)
   */
  async sendInvoiceEmail(email, order, pdfBuffer, filename) {
    const subject = `🧾 Invoice for Your Order #${order.orderNumber} — ShopNear`;

    const itemsHtml = (order.items || []).map(item => `
      <tr>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E5E7EB; font-size: 14px; color: #111827;">
          ${item.name}${item.unit ? ` <span style="color:#6B7280;font-size:12px;">(${item.unit})</span>` : ''}
        </td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E5E7EB; text-align: center; font-size: 14px; color: #111827;">${item.quantity}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E5E7EB; text-align: right; font-size: 14px; color: #111827;">₹${Number(item.price).toFixed(2)}</td>
        <td style="padding: 10px 12px; border-bottom: 1px solid #E5E7EB; text-align: right; font-size: 14px; font-weight: 600; color: #111827;">₹${Number(item.totalPrice).toFixed(2)}</td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Invoice — ShopNear</title>
      </head>
      <body style="margin:0;padding:0;background-color:#F3F4F6;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:620px;margin:30px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

          <!-- Header -->
          <div style="background:linear-gradient(135deg,#4F46E5 0%,#7C3AED 100%);padding:36px 40px;text-align:center;">
            <div style="font-size:32px;font-weight:800;color:#fff;letter-spacing:-0.5px;">ShopNear</div>
            <div style="font-size:13px;color:rgba(255,255,255,0.75);margin-top:4px;">Your Local Commerce Partner</div>
            <div style="margin-top:20px;background:rgba(255,255,255,0.18);border-radius:50px;display:inline-block;padding:8px 24px;">
              <span style="font-size:15px;font-weight:700;color:#fff;">✅ Payment Successful!</span>
            </div>
          </div>

          <!-- Body -->
          <div style="padding:36px 40px;">
            <p style="font-size:16px;color:#374151;margin:0 0 6px;">Hi <strong>${order.customer?.fullName || 'there'}</strong>,</p>
            <p style="font-size:14px;color:#6B7280;margin:0 0 28px;line-height:1.6;">
              Your payment has been confirmed and your order is being processed. 
              Please find your tax invoice attached to this email as a PDF.
            </p>

            <!-- Invoice meta card -->
            <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:12px;padding:20px 24px;margin-bottom:24px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:13px;color:#6B7280;">Order Number</span>
                <span style="font-size:13px;font-weight:600;color:#111827;">#${order.orderNumber}</span>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:13px;color:#6B7280;">Invoice Number</span>
                <span style="font-size:13px;font-weight:600;color:#111827;">INV-${order.orderNumber}</span>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span style="font-size:13px;color:#6B7280;">Shop</span>
                <span style="font-size:13px;font-weight:600;color:#111827;">${order.shop?.name || 'N/A'}</span>
              </div>
              <div style="display:flex;justify-content:space-between;">
                <span style="font-size:13px;color:#6B7280;">Payment Method</span>
                <span style="font-size:13px;font-weight:600;color:#111827;">${paymentMethodLabel}</span>
              </div>
            </div>

            <!-- Items table -->
            <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
              <thead>
                <tr style="background:#4F46E5;">
                  <th style="padding:10px 12px;text-align:left;font-size:12px;font-weight:700;color:#fff;border-radius:6px 0 0 0;">Item</th>
                  <th style="padding:10px 12px;text-align:center;font-size:12px;font-weight:700;color:#fff;">Qty</th>
                  <th style="padding:10px 12px;text-align:right;font-size:12px;font-weight:700;color:#fff;">Unit Price</th>
                  <th style="padding:10px 12px;text-align:right;font-size:12px;font-weight:700;color:#fff;border-radius:0 6px 0 0;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <!-- Totals -->
            <div style="border-top:2px solid #E5E7EB;padding-top:16px;text-align:right;">
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Subtotal: <strong style="color:#111827;margin-left:16px;">₹${Number(order.subtotal || 0).toFixed(2)}</strong>
              </div>
              ${Number(order.deliveryCharge || 0) > 0 ? `
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Delivery: <strong style="color:#111827;margin-left:16px;">₹${Number(order.deliveryCharge).toFixed(2)}</strong>
              </div>` : ''}
              ${Number(order.taxTotal || 0) > 0 ? `
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Tax: <strong style="color:#111827;margin-left:16px;">₹${Number(order.taxTotal).toFixed(2)}</strong>
              </div>` : ''}
              <div style="margin-top:10px;padding:12px 16px;background:linear-gradient(135deg,#4F46E5,#7C3AED);border-radius:8px;display:inline-block;">
                <span style="font-size:16px;font-weight:800;color:#fff;">Total Paid: ₹${Number(order.totalAmount || 0).toFixed(2)}</span>
              </div>
            </div>

            <p style="font-size:13px;color:#9CA3AF;margin:28px 0 0;text-align:center;">
              📄 Your detailed PDF invoice is attached to this email.<br>
              You can also download it anytime from your <strong>Order History</strong> in the ShopNear app.
            </p>
          </div>

          <!-- Footer -->
          <div style="background:#F9FAFB;border-top:1px solid #E5E7EB;padding:20px 40px;text-align:center;">
            <p style="font-size:12px;color:#9CA3AF;margin:0;">
              © ${new Date().getFullYear()} ShopNear. All rights reserved.<br>
              This is an automated email — please do not reply.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: email,
      subject,
      html,
      attachments: [
        {
          filename: filename || `invoice-${order.orderNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });
  }
}

export default new EmailService();
