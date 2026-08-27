import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import logger from '../utils/logger.js';

dotenv.config();

const getPaymentMethodLabel = (order) => {
  switch (order?.paymentMethod) {
    case 'razorpay':
      return 'Online Payment';
    case 'pay_later':
      return 'Pay Later (Shop Credit)';
    case 'cash':
      return 'Cash on Delivery';
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'bank_transfer':
      return 'Bank Transfer';
    default:
      return 'Payment Pending';
  }
};

// Nodemailer only rejects when the SMTP conversation itself fails. A message
// the server refused for every recipient still resolves, so the result has to
// be inspected before it can be treated as delivered.
const wasAccepted = (info) =>
  Array.isArray(info?.accepted) && info.accepted.length > 0 && !info.rejected?.length;

// Retrying only helps transient conditions — a 4xx greylist or rate limit, or a
// dropped socket. A 5xx is a permanent refusal, and retrying it just burns the
// account's daily sending quota.
const isTransient = (error) => {
  if (error?.responseCode) {
    return error.responseCode >= 400 && error.responseCode < 500;
  }
  return ['ECONNRESET', 'ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'EDNS'].includes(error?.code);
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Every template below is HTML-only, and a message with no text/plain
// alternative scores badly with spam filters. Deriving one from the markup
// keeps that fix in a single place instead of duplicating eight bodies.
const htmlToText = (html) =>
  String(html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&copy;/gi, '(c)')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

class EmailService {
  constructor() {
    const port = Number(process.env.EMAIL_PORT) || 587;

    // Everything here is driven by EMAIL_* alone so the provider can be changed
    // in .env without touching code — there is deliberately nothing
    // Gmail-specific in this transport.
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      pool: true,
      maxConnections: 3,
      maxMessages: 50,
      // Sends run detached via setImmediate, so without explicit timeouts a
      // stalled connection would hang a job indefinitely and leave no trace.
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 30000,
    });
  }

  // Surfaces a revoked or mistyped credential at boot rather than at the first
  // order of the day. Non-fatal: the server still starts.
  async verifyConnection() {
    try {
      await this.transporter.verify();
      logger.info(`[Email] SMTP ready — ${process.env.EMAIL_HOST} as ${process.env.EMAIL_USER}`);
      return true;
    } catch (error) {
      logger.warn(
        `[Email] SMTP verification failed: ${error.message}. Outgoing mail will not work — run "node scripts/testEmail.js" to diagnose.`
      );
      return false;
    }
  }

  async sendEmail({ to, subject, html, text, attachments }) {
    if (!to) {
      logger.error(`[Email] Refusing to send "${subject}" — no recipient address`);
      throw new Error('Cannot send email: no recipient address');
    }

    const mailOptions = {
      from: `"Buyntra" <${process.env.EMAIL_FROM}>`,
      replyTo: process.env.EMAIL_REPLY_TO || 'support@buyntra.in',
      to,
      subject,
      html,
      text: text || htmlToText(html),
      ...(attachments && { attachments }),
    };

    const maxAttempts = 3;
    let lastError;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const info = await this.transporter.sendMail(mailOptions);

        if (!wasAccepted(info)) {
          // The server took the connection but refused the recipients. Treating
          // this as success is what previously made the failure invisible.
          throw new Error(
            `server accepted no recipients (rejected: ${JSON.stringify(info.rejected || [])}) — ${info.response || 'no response'}`
          );
        }

        logger.info(
          `[Email] Sent "${subject}" to ${info.accepted.join(', ')} (${info.messageId}) — ${info.response}`
        );
        return info;
      } catch (error) {
        lastError = error;

        if (attempt < maxAttempts && isTransient(error)) {
          logger.warn(
            `[Email] Attempt ${attempt}/${maxAttempts} of "${subject}" to ${to} failed: ${error.message} — retrying`
          );
          await delay(attempt * 2000);
          continue;
        }

        break;
      }
    }

    // Preserve the underlying SMTP reason — a generic message hides whether the
    // cause was auth, connectivity or a rejected recipient.
    logger.error(`[Email] Failed to send "${subject}" to ${to}: ${lastError.message}`);
    throw new Error(`Failed to send email: ${lastError.message}`);
  }

  async sendOTPEmail(email, otp) {
    const subject = 'Buyntra Email Verification';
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
            <h1>Welcome to Buyntra</h1>
          </div>
          <div class="content">
            <h2>Email Verification</h2>
            <p>Thank you for registering with Buyntra. Please verify your email address using the OTP below:</p>
            <div class="otp-code">${otp}</div>
            <p>This OTP will expire in 10 minutes.</p>
            <p>If you did not request this verification, please ignore this email.</p>
            <p class="note">For security reasons, never share this OTP with anyone.</p>
          </div>
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Buyntra. All rights reserved.</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendPasswordResetOTPEmail(email, otp) {
    const subject = 'Buyntra Password Reset OTP';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset OTP</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%);padding:30px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;">Reset Your Password</h1>
          </div>
          <div style="padding:32px;text-align:center;color:#374151;line-height:1.6;">
            <p style="margin-top:0;">Use the OTP below to continue resetting your Buyntra password.</p>
            <div style="display:inline-block;margin:20px 0;padding:18px 24px;border:2px dashed #2563eb;border-radius:12px;background:#eff6ff;font-size:32px;font-weight:800;letter-spacing:6px;color:#1d4ed8;">
              ${otp}
            </div>
            <p style="margin:0;">This OTP will expire in 10 minutes.</p>
            <p style="margin-bottom:0;color:#6b7280;font-size:14px;">If you did not request a password reset, you can ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendWelcomeEmail(email, name) {
    const subject = 'Welcome to Buyntra!';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Buyntra</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:30px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;">Welcome to Buyntra</h1>
          </div>
          <div style="padding:32px;color:#374151;line-height:1.6;">
            <h2 style="margin-top:0;color:#111827;">Hello ${name},</h2>
            <p>Welcome to Buyntra. You can now discover local shops, check product availability, and place orders online.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendPasswordChangeConfirmation(email) {
    const subject = 'Buyntra Password Changed';
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Changed</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:30px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;">Password Updated</h1>
          </div>
          <div style="padding:32px;color:#374151;line-height:1.6;">
            <p style="margin-top:0;">Your Buyntra password was changed successfully.</p>
            <p>If you made this change, no further action is required.</p>
            <p style="margin-bottom:0;color:#6b7280;font-size:14px;">If you did not change your password, contact support immediately and secure your account.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendOrderPlacedEmail(email, order) {
    const subject = `Order Placed #${order.orderNumber}`;
    const paymentMethodLabel = getPaymentMethodLabel(order);
    const isOnlinePending = order.paymentMethod === 'razorpay' && order.paymentStatus !== 'success';
    const headline = isOnlinePending ? 'Order Created, Payment Pending' : 'Order Placed Successfully';
    const statusCopy = isOnlinePending
      ? 'Your order record has been created. We will confirm it only after the payment is verified successfully.'
      : 'Your order has been placed successfully and is now waiting for the shop to process it.';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Placed</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%);padding:28px 32px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;font-size:28px;">${headline}</h1>
          </div>
          <div style="padding:32px;">
            <p style="margin:0 0 12px;color:#111827;font-size:16px;">Order #${order.orderNumber}</p>
            <p style="margin:0 0 20px;color:#4b5563;font-size:14px;line-height:1.6;">${statusCopy}</p>
            <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:18px 20px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;color:#374151;">
                <span>Payment Method</span>
                <strong>${paymentMethodLabel}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;color:#374151;">
                <span>Payment Status</span>
                <strong>${order.paymentStatus || 'pending'}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:14px;color:#374151;">
                <span>Total</span>
                <strong>Rs ${Number(order.totalAmount || 0).toFixed(2)}</strong>
              </div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendOrderConfirmationEmail(email, order) {
    const subject = `Order Confirmed #${order.orderNumber}`;
    const paymentMethodLabel = getPaymentMethodLabel(order);
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Order Confirmation</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:28px 32px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;font-size:28px;">Order Confirmed</h1>
          </div>
          <div style="padding:32px;">
            <h2 style="margin-top:0;color:#111827;">Thank you for your order</h2>
            <p style="color:#4b5563;font-size:14px;line-height:1.6;">
              Your payment has been verified and your order is now confirmed for processing.
            </p>
            <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:18px 20px;margin:20px 0;">
              <div style="font-size:16px;font-weight:700;color:#111827;margin-bottom:12px;">Order #${order.orderNumber}</div>
              ${(order.items || []).map((item) => `
                <div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#374151;">
                  <span>${item.name} x ${item.quantity}</span>
                  <span>Rs ${Number(item.totalPrice || 0).toFixed(2)}</span>
                </div>
              `).join('')}
              <div style="display:flex;justify-content:space-between;padding-top:14px;font-size:15px;color:#111827;font-weight:700;">
                <span>Total</span>
                <span>Rs ${Number(order.totalAmount || 0).toFixed(2)}</span>
              </div>
            </div>
            <p style="margin:0 0 10px;color:#374151;font-size:14px;"><strong>Payment Method:</strong> ${paymentMethodLabel}</p>
            <p style="margin:0;color:#4b5563;font-size:14px;">You can track your order status in the Buyntra app.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendShopOrderNotificationEmail(email, order, options = {}) {
    const { confirmed = false } = options;
    const paymentMethodLabel = getPaymentMethodLabel(order);
    const subject = confirmed
      ? `Paid Order Ready #${order.orderNumber}`
      : `New Order Received #${order.orderNumber}`;
    const intro = confirmed
      ? 'A customer payment has been verified. You can safely review and process this order.'
      : 'A new order has been placed on Buyntra. Review it and take the next action from the seller dashboard.';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
      </head>
      <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
          <div style="background:linear-gradient(135deg,#0f766e 0%,#14b8a6 100%);padding:28px 32px;color:#ffffff;text-align:center;">
            <h1 style="margin:0;font-size:26px;">${confirmed ? 'Order Confirmed for Processing' : 'New Order Alert'}</h1>
          </div>
          <div style="padding:32px;">
            <p style="margin:0 0 12px;color:#111827;font-size:16px;">Order #${order.orderNumber}</p>
            <p style="margin:0 0 20px;color:#4b5563;font-size:14px;line-height:1.6;">${intro}</p>
            <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:18px 20px;">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;color:#374151;">
                <span>Customer</span>
                <strong>${order.customer?.fullName || 'Customer'}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;color:#374151;">
                <span>Payment Method</span>
                <strong>${paymentMethodLabel}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:14px;color:#374151;">
                <span>Payment Status</span>
                <strong>${order.paymentStatus || 'pending'}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:14px;color:#374151;">
                <span>Order Total</span>
                <strong>Rs ${Number(order.totalAmount || 0).toFixed(2)}</strong>
              </div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({ to: email, subject, html });
  }

  async sendInvoiceEmail(email, order, pdfBuffer, filename) {
    const subject = `Invoice for Your Order #${order.orderNumber} - Buyntra`;
    const paymentMethodLabel = getPaymentMethodLabel(order);

    const itemsHtml = (order.items || []).map((item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;font-size:14px;color:#111827;">
          ${item.name}${item.unit ? ` <span style="color:#6B7280;font-size:12px;">(${item.unit})</span>` : ''}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;text-align:center;font-size:14px;color:#111827;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;text-align:right;font-size:14px;color:#111827;">Rs ${Number(item.price).toFixed(2)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E5E7EB;text-align:right;font-size:14px;font-weight:600;color:#111827;">Rs ${Number(item.totalPrice).toFixed(2)}</td>
      </tr>
    `).join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Invoice - Buyntra</title>
      </head>
      <body style="margin:0;padding:0;background-color:#F3F4F6;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
        <div style="max-width:620px;margin:30px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          <div style="background:linear-gradient(135deg,#4F46E5 0%,#7C3AED 100%);padding:36px 40px;text-align:center;">
            <div style="font-size:32px;font-weight:800;color:#fff;letter-spacing:-0.5px;">Buyntra</div>
            <div style="font-size:13px;color:rgba(255,255,255,0.75);margin-top:4px;">Your Local Commerce Partner</div>
            <div style="margin-top:20px;background:rgba(255,255,255,0.18);border-radius:50px;display:inline-block;padding:8px 24px;">
              <span style="font-size:15px;font-weight:700;color:#fff;">Payment Successful</span>
            </div>
          </div>
          <div style="padding:36px 40px;">
            <p style="font-size:16px;color:#374151;margin:0 0 6px;">Hi <strong>${order.customer?.fullName || 'there'}</strong>,</p>
            <p style="font-size:14px;color:#6B7280;margin:0 0 28px;line-height:1.6;">
              Your payment has been confirmed and your order is being processed.
              Please find your tax invoice attached to this email as a PDF.
            </p>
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
            <div style="border-top:2px solid #E5E7EB;padding-top:16px;text-align:right;">
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Subtotal: <strong style="color:#111827;margin-left:16px;">Rs ${Number(order.subtotal || 0).toFixed(2)}</strong>
              </div>
              ${Number(order.deliveryCharge || 0) > 0 ? `
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Delivery: <strong style="color:#111827;margin-left:16px;">Rs ${Number(order.deliveryCharge).toFixed(2)}</strong>
              </div>` : ''}
              ${Number(order.taxTotal || 0) > 0 ? `
              <div style="margin-bottom:6px;font-size:13px;color:#6B7280;">
                Tax: <strong style="color:#111827;margin-left:16px;">Rs ${Number(order.taxTotal).toFixed(2)}</strong>
              </div>` : ''}
              <div style="margin-top:10px;padding:12px 16px;background:linear-gradient(135deg,#4F46E5,#7C3AED);border-radius:8px;display:inline-block;">
                <span style="font-size:16px;font-weight:800;color:#fff;">Total Paid: Rs ${Number(order.totalAmount || 0).toFixed(2)}</span>
              </div>
            </div>
            <p style="font-size:13px;color:#9CA3AF;margin:28px 0 0;text-align:center;">
              Your detailed PDF invoice is attached to this email.<br>
              You can also download it anytime from your <strong>Order History</strong> in the Buyntra app.
            </p>
          </div>
          <div style="background:#F9FAFB;border-top:1px solid #E5E7EB;padding:20px 40px;text-align:center;">
            <p style="font-size:12px;color:#9CA3AF;margin:0;">
              &copy; ${new Date().getFullYear()} Buyntra. All rights reserved.<br>
              This is an automated email. Please do not reply.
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
