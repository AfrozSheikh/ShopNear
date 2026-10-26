import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import logger from '../utils/logger.js';
// Never FRONTEND_URL — that is localhost in development, and these links are
// read by customers. See config/appUrl.js.
import { APP_PUBLIC_URL as APP_URL } from '../config/appUrl.js';

dotenv.config();

const SUPPORT_EMAIL = process.env.EMAIL_REPLY_TO || 'support@buyntra.in';

// Every order on the platform is copied here so operations sees it without
// logging into any shop. Overridable so staging does not mail the real inbox.
export const PLATFORM_ALERT_EMAIL =
  process.env.PLATFORM_ALERT_EMAIL || 'nachiketshinde2004@gmail.com';

// Shop names, product names and delivery instructions are user-supplied and go
// straight into markup. Without escaping, an ampersand or angle bracket in a
// product name silently breaks the surrounding element.
const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const amount = (value) =>
  Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const money = (value) => `&#8377;${amount(value)}`;

// Preheaders are plain text, so the rupee entity would show up literally there.
const moneyPlain = (value) => `Rs ${amount(value)}`;

const PAYMENT_METHOD_LABEL = {
  razorpay: 'Online payment',
  pay_later: 'Pay later (shop credit)',
  cash: 'Cash on delivery',
  upi: 'UPI',
  card: 'Card',
  bank_transfer: 'Bank transfer',
};

// The raw enum values used to be printed straight into the email, so customers
// were shown "pending" and "success" rather than what they mean.
const PAYMENT_STATUS_LABEL = {
  pending: 'Payment pending',
  partial: 'Partially paid',
  success: 'Paid',
  failed: 'Payment failed',
  refunded: 'Refunded',
};

const FULFILLMENT_LABEL = {
  delivery: 'Home delivery',
  pickup: 'Pickup from shop',
};

const getPaymentMethodLabel = (order) =>
  PAYMENT_METHOD_LABEL[order?.paymentMethod] || 'Payment pending';

const getPaymentStatusLabel = (order) =>
  PAYMENT_STATUS_LABEL[order?.paymentStatus] || 'Payment pending';

const formatAddress = (address) => {
  if (!address) return '';

  const raw =
    address.fullAddress ||
    [address.street, address.city, address.state, address.pincode].filter(Boolean).join(', ');

  // Shop records saved before the address builder was fixed contain the literal
  // string "undefined" where a field was empty. Stripping it here keeps that
  // stored data out of customer-facing mail without a migration.
  return String(raw)
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && part !== 'undefined' && part !== 'null')
    .join(', ')
    .replace(/\s*-\s*(undefined|null)\b/gi, '')
    .trim();
};

const FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const ACCENT = {
  blue: '#2563eb',
  green: '#059669',
  teal: '#0f766e',
  violet: '#6d28d9',
  amber: '#b45309',
  slate: '#334155',
};

// ── Building blocks ────────────────────────────────────────────────────────
// Everything below is table-based on purpose. The previous templates laid out
// their label/value rows with `display:flex`, which Gmail strips entirely — the
// label and its value collapsed onto separate lines in the client most
// customers actually read their mail in.

const detailRows = (rows) => {
  const visible = rows.filter(
    (row) => row && row[1] !== '' && row[1] !== null && row[1] !== undefined
  );

  if (!visible.length) return '';

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;border-collapse:separate;">
    ${visible
      .map(([label, value], index) => {
        const divider = index < visible.length - 1 ? 'border-bottom:1px solid #eef0f3;' : '';
        return `
      <tr>
        <td style="padding:12px 18px;${divider}font-family:${FONT};font-size:14px;color:#6b7280;">${esc(label)}</td>
        <td align="right" style="padding:12px 18px;${divider}font-family:${FONT};font-size:14px;font-weight:600;color:#111827;">${value}</td>
      </tr>`;
      })
      .join('')}
  </table>`;
};

const itemsTable = (items = []) => {
  if (!items.length) return '';

  const th = `padding:10px 12px;background:#f3f4f6;font-family:${FONT};font-size:12px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:.4px;`;
  const td = `padding:12px;border-bottom:1px solid #e5e7eb;font-family:${FONT};font-size:14px;`;

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
    <tr>
      <th align="left" style="${th}border-radius:8px 0 0 0;">Item</th>
      <th align="center" style="${th}">Qty</th>
      <th align="right" style="${th}">Price</th>
      <th align="right" style="${th}border-radius:0 8px 0 0;">Total</th>
    </tr>
    ${items
      .map(
        (item) => `
    <tr>
      <td style="${td}color:#111827;">
        ${esc(item.name)}${item.unit ? `<span style="color:#6b7280;font-size:12px;"> (${esc(item.unit)})</span>` : ''}
        ${item.variants?.length ? `<div style="color:#6b7280;font-size:12px;margin-top:2px;">${item.variants.map((variant) => `${esc(variant.label)}: ${esc(variant.value)}`).join(' · ')}</div>` : ''}
      </td>
      <td align="center" style="${td}color:#374151;">${Number(item.quantity || 0)}</td>
      <td align="right" style="${td}color:#374151;">${money(item.price)}</td>
      <td align="right" style="${td}font-weight:600;color:#111827;">${money(item.totalPrice)}</td>
    </tr>`
      )
      .join('')}
  </table>`;
};

const totalsBlock = (order) => {
  const lines = [
    ['Subtotal', money(order.subtotal)],
    Number(order.taxTotal || 0) > 0 ? ['Tax', money(order.taxTotal)] : null,
    Number(order.deliveryCharge || 0) > 0
      ? [order.deliveryDistanceKm ? `Delivery (${order.deliveryDistanceKm} km)` : 'Delivery', money(order.deliveryCharge)]
      : null,
    Number(order.discountAmount || 0) > 0 ? ['Discount', `- ${money(order.discountAmount)}`] : null,
  ].filter(Boolean);

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
    ${lines
      .map(
        ([label, value]) => `
    <tr>
      <td align="right" style="padding:3px 12px;font-family:${FONT};font-size:14px;color:#6b7280;">${label}</td>
      <td align="right" width="120" style="padding:3px 12px;font-family:${FONT};font-size:14px;color:#374151;">${value}</td>
    </tr>`
      )
      .join('')}
    <tr>
      <td align="right" style="padding:10px 12px 0;border-top:2px solid #e5e7eb;font-family:${FONT};font-size:16px;font-weight:700;color:#111827;">Total</td>
      <td align="right" width="120" style="padding:10px 12px 0;border-top:2px solid #e5e7eb;font-family:${FONT};font-size:16px;font-weight:800;color:#111827;">${money(order.totalAmount)}</td>
    </tr>
  </table>`;
};

// A single-cell table, which Outlook renders where an anchor with padding
// collapses to plain text.
const button = (href, label, color = ACCENT.blue) => `
  <table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0 4px;">
    <tr>
      <td align="center" style="border-radius:10px;background:${color};">
        <a href="${esc(href)}" style="display:inline-block;padding:13px 30px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(label)}</a>
      </td>
    </tr>
  </table>`;

const sectionTitle = (text) => `
  <p style="margin:26px 0 10px;font-family:${FONT};font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.6px;">${esc(text)}</p>`;

const paragraph = (html, { muted = false } = {}) => `
  <p style="margin:0 0 14px;font-family:${FONT};font-size:15px;line-height:1.65;color:${muted ? '#6b7280' : '#374151'};">${html}</p>`;

/**
 * The single shell every message uses. Having one place for the header,
 * footer, width and background is what keeps nine templates looking like one
 * product rather than nine.
 *
 * `preheader` is the grey line the inbox shows next to the subject. Without
 * one, clients pull the first words of the body, so every Buyntra email used
 * to preview as the word "Buyntra".
 */
const layout = ({ title, preheader, accent = ACCENT.blue, heading, body, footerNote }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(preheader || '')}</div>
  <div style="display:none;max-height:0;overflow:hidden;">&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;&#8203;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;border-collapse:separate;overflow:hidden;">
          <tr>
            <td style="background:${accent};padding:26px 32px;text-align:center;">
              <div style="font-family:${FONT};font-size:14px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.72);">Buyntra</div>
              <div style="font-family:${FONT};font-size:25px;font-weight:700;color:#ffffff;margin-top:8px;line-height:1.3;">${esc(heading)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 32px;">${body}</td>
          </tr>
          <tr>
            <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 32px;text-align:center;">
              ${footerNote ? `<p style="margin:0 0 8px;font-family:${FONT};font-size:13px;color:#6b7280;line-height:1.6;">${footerNote}</p>` : ''}
              <p style="margin:0;font-family:${FONT};font-size:12px;color:#9ca3af;line-height:1.7;">
                Need help? Write to <a href="mailto:${SUPPORT_EMAIL}" style="color:#6b7280;">${SUPPORT_EMAIL}</a><br>
                &copy; ${new Date().getFullYear()} Buyntra. This is an automated message &mdash; please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const otpBlock = (otp, color) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:6px 0 4px;">
        <div style="display:inline-block;padding:18px 34px;background:#f8fafc;border:2px dashed ${color};border-radius:12px;font-family:${FONT};font-size:34px;font-weight:800;letter-spacing:10px;text-indent:10px;color:${color};">${esc(otp)}</div>
      </td>
    </tr>
  </table>`;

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

// Every template is HTML-only, and a message with no text/plain alternative
// scores badly with spam filters. Deriving one from the markup keeps that fix
// in a single place instead of duplicating nine bodies.
export const htmlToText = (html) =>
  String(html || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<\/(td|th)>/gi, '  ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#8377;/gi, 'Rs ')
    .replace(/&#8203;/gi, '')
    .replace(/&copy;/gi, '(c)')
    .replace(/&mdash;/gi, '-')
    .replace(/&rsquo;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/[ \t]+/g, ' ')
    // Stripping an inline tag leaves a space before the punctuation that
    // followed it, so "for Rs 100 ." reads as a typo in the plain-text part.
    .replace(/ +([.,;:!?])/g, '$1')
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
      replyTo: SUPPORT_EMAIL,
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

  // ── Account emails ───────────────────────────────────────────────────────

  async sendOTPEmail(email, otp) {
    // Leading with the code lets the recipient read it off the notification
    // banner without opening anything.
    const subject = `${otp} is your Buyntra verification code`;

    const html = layout({
      title: 'Verify your email',
      preheader: `Your verification code is ${otp}. It expires in 10 minutes.`,
      accent: ACCENT.blue,
      heading: 'Verify your email',
      body: `
        ${paragraph('Welcome to Buyntra. Enter this code to confirm your email address and finish setting up your account.')}
        ${otpBlock(otp, ACCENT.blue)}
        ${paragraph('This code expires in <strong>10 minutes</strong>.', { muted: true })}
      `,
      footerNote:
        'Buyntra will never ask you for this code. If you did not sign up, you can safely ignore this email.',
    });

    return this.sendEmail({ to: email, subject, html });
  }

  async sendPasswordResetOTPEmail(email, otp) {
    const subject = `${otp} is your Buyntra password reset code`;

    const html = layout({
      title: 'Reset your password',
      preheader: `Your password reset code is ${otp}. It expires in 10 minutes.`,
      accent: ACCENT.slate,
      heading: 'Reset your password',
      body: `
        ${paragraph('Use the code below to set a new password for your Buyntra account.')}
        ${otpBlock(otp, ACCENT.slate)}
        ${paragraph('This code expires in <strong>10 minutes</strong>.', { muted: true })}
      `,
      footerNote:
        'If you did not ask to reset your password, ignore this email — your current password still works.',
    });

    return this.sendEmail({ to: email, subject, html });
  }

  async sendWelcomeEmail(email, name) {
    const subject = 'Your Buyntra account is ready';

    const html = layout({
      title: 'Welcome to Buyntra',
      preheader: 'Your email is verified. Start discovering shops near you.',
      accent: ACCENT.violet,
      heading: `Welcome, ${name || 'there'}`,
      body: `
        ${paragraph('Your email is verified and your account is ready to use.')}
        ${paragraph('Buyntra shows you what is actually in stock at shops around you — so you can check availability, compare prices and order without a wasted trip.')}
        ${sectionTitle('What you can do now')}
        ${detailRows([
          ['Discover', 'Shops and services near your location'],
          ['Check stock', 'Live availability before you travel'],
          ['Order', 'Delivery to your door, or pickup in store'],
          ['Track', 'Every order from placed to delivered'],
        ])}
        ${button(`${APP_URL}/shops`, 'Explore shops near you', ACCENT.violet)}
      `,
    });

    return this.sendEmail({ to: email, subject, html });
  }

  async sendPasswordChangeConfirmation(email) {
    const subject = 'Your Buyntra password was changed';
    const changedAt = new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    });

    const html = layout({
      title: 'Password changed',
      preheader: `Your Buyntra password was changed on ${changedAt}.`,
      accent: ACCENT.green,
      heading: 'Password changed',
      body: `
        ${paragraph('The password on your Buyntra account was changed successfully.')}
        ${detailRows([
          ['Account', esc(email)],
          ['Changed on', esc(changedAt)],
        ])}
        ${paragraph('If this was you, nothing further is needed.', { muted: true })}
      `,
      footerNote: `<strong style="color:#b45309;">If you did not make this change</strong>, reset your password immediately and contact ${SUPPORT_EMAIL}.`,
    });

    return this.sendEmail({ to: email, subject, html });
  }

  // ── Order emails ─────────────────────────────────────────────────────────

  async sendOrderPlacedEmail(email, order) {
    const shopName = order.shop?.name || 'the shop';
    const isOnlinePending = order.paymentMethod === 'razorpay' && order.paymentStatus !== 'success';

    const subject = isOnlinePending
      ? `Payment pending for order ${order.orderNumber}`
      : `Order placed with ${shopName} — ${order.orderNumber}`;

    const intro = isOnlinePending
      ? `Your order with <strong>${esc(shopName)}</strong> has been created, but it is not confirmed yet. We will confirm it as soon as your payment is verified.`
      : order.placedWhileShopClosed
        ? `Thanks for your order. <strong>${esc(shopName)}</strong> is closed right now, so this is a pre-order: the shop will confirm it when it opens.`
        : `Thanks for your order. <strong>${esc(shopName)}</strong> has been notified and will confirm it shortly.`;

    const deliveryAddress = formatAddress(order.deliveryDetails?.address);

    const html = layout({
      title: 'Order placed',
      preheader: `${order.orderNumber} · ${shopName} · ${moneyPlain(order.totalAmount)}`,
      accent: isOnlinePending ? ACCENT.amber : ACCENT.blue,
      heading: isOnlinePending ? 'Payment pending' : 'Order placed',
      body: `
        ${paragraph(intro)}
        ${detailRows([
          ['Order number', esc(order.orderNumber)],
          ['Shop', esc(shopName)],
          ['Fulfilment', esc(FULFILLMENT_LABEL[order.fulfillmentType] || 'Home delivery')],
          ['Payment method', esc(getPaymentMethodLabel(order))],
          ['Payment status', esc(getPaymentStatusLabel(order))],
        ])}
        ${sectionTitle('Your items')}
        ${itemsTable(order.items)}
        ${totalsBlock(order)}
        ${deliveryAddress ? sectionTitle('Delivering to') + paragraph(esc(deliveryAddress), { muted: true }) : ''}
        ${button(`${APP_URL}/orders/${order._id}`, 'Track your order', isOnlinePending ? ACCENT.amber : ACCENT.blue)}
      `,
      footerNote: isOnlinePending
        ? 'Nothing is charged until the payment completes. If it failed, you can retry from the order page.'
        : 'You will get another email as soon as the shop accepts your order.',
    });

    return this.sendEmail({ to: email, subject, html });
  }

  async sendOrderConfirmationEmail(email, order) {
    const shopName = order.shop?.name || 'the shop';
    const subject = `Order confirmed with ${shopName} — ${order.orderNumber}`;
    const deliveryAddress = formatAddress(order.deliveryDetails?.address);

    const html = layout({
      title: 'Order confirmed',
      preheader: `${order.orderNumber} · ${shopName} · ${moneyPlain(order.totalAmount)} · payment verified`,
      accent: ACCENT.green,
      heading: 'Order confirmed',
      body: `
        ${paragraph(order.placedWhileShopClosed
          ? `Your payment has been verified. <strong>${esc(shopName)}</strong> is closed right now and will take up your pre-order when it opens.`
          : `Your payment has been verified and <strong>${esc(shopName)}</strong> is preparing your order.`)}
        ${detailRows([
          ['Order number', esc(order.orderNumber)],
          ['Shop', esc(shopName)],
          ['Fulfilment', esc(FULFILLMENT_LABEL[order.fulfillmentType] || 'Home delivery')],
          ['Payment method', esc(getPaymentMethodLabel(order))],
          ['Payment status', esc(getPaymentStatusLabel(order))],
        ])}
        ${sectionTitle('Your items')}
        ${itemsTable(order.items)}
        ${totalsBlock(order)}
        ${deliveryAddress ? sectionTitle('Delivering to') + paragraph(esc(deliveryAddress), { muted: true }) : ''}
        ${button(`${APP_URL}/orders/${order._id}`, 'Track your order', ACCENT.green)}
      `,
      footerNote: 'Your invoice will arrive in a separate email once the order is settled.',
    });

    return this.sendEmail({ to: email, subject, html });
  }

  async sendShopOrderNotificationEmail(email, order, options = {}) {
    const { confirmed = false } = options;
    const customerName = order.customer?.fullName || 'A customer';
    const shopId = order.shop?._id || order.shop;

    const preOrder = Boolean(order.placedWhileShopClosed);
    const subject = confirmed
      ? `Paid ${preOrder ? 'pre-order' : 'order'} ready to process — ${order.orderNumber}`
      : `New ${preOrder ? 'pre-order' : 'order'} from ${customerName} — ${order.orderNumber}`;

    const intro = (confirmed
      ? 'The customer&rsquo;s payment has been verified. You can safely start processing this order.'
      : 'A new order has come in. Review it and accept or reject it from your dashboard.')
      + (preOrder ? ' It was placed while your shop was closed, so the customer expects it to be handled when you open.' : '');

    const deliveryAddress = formatAddress(order.deliveryDetails?.address);
    const contactNumber = order.deliveryDetails?.contactNumber || order.customer?.phone;

    const html = layout({
      title: subject,
      preheader: `${order.orderNumber} · ${customerName} · ${moneyPlain(order.totalAmount)}`,
      accent: confirmed ? ACCENT.green : ACCENT.teal,
      heading: confirmed ? 'Paid order ready' : 'New order received',
      body: `
        ${paragraph(intro)}
        ${detailRows([
          ['Order number', esc(order.orderNumber)],
          ['Customer', esc(customerName)],
          ['Contact', contactNumber ? esc(contactNumber) : ''],
          ['Fulfilment', esc(FULFILLMENT_LABEL[order.fulfillmentType] || 'Home delivery')],
          ['Payment method', esc(getPaymentMethodLabel(order))],
          ['Payment status', esc(getPaymentStatusLabel(order))],
        ])}
        ${sectionTitle('Items to prepare')}
        ${itemsTable(order.items)}
        ${totalsBlock(order)}
        ${deliveryAddress ? sectionTitle('Deliver to') + paragraph(esc(deliveryAddress), { muted: true }) : ''}
        ${order.deliveryDetails?.instructions ? sectionTitle('Customer note') + paragraph(esc(order.deliveryDetails.instructions), { muted: true }) : ''}
        ${button(`${APP_URL}/dashboard/shop/${shopId}/orders/${order._id}`, confirmed ? 'Process this order' : 'Review this order', confirmed ? ACCENT.green : ACCENT.teal)}
      `,
      footerNote: confirmed
        ? ''
        : 'A quick accept or reject keeps customers coming back — unanswered orders are the most common reason they do not.',
    });

    return this.sendEmail({ to: email, subject, html });
  }

  /**
   * Operations copy of every order placed anywhere on the platform. Unlike the
   * shop and customer emails it deliberately carries the full picture — both
   * sides' contact details and every line item — because whoever reads it has
   * no shop dashboard to fall back on.
   */
  async sendPlatformOrderAlertEmail(order, options = {}) {
    const { confirmed = false, to = PLATFORM_ALERT_EMAIL } = options;

    const shopName = order.shop?.name || 'Unknown shop';
    const customerName = order.customer?.fullName || 'Unknown customer';
    const itemCount = (order.items || []).reduce(
      (sum, item) => sum + Number(item.quantity || 0),
      0
    );

    const subject = `[Buyntra] New order — ${shopName} — ${order.orderNumber}`;

    const placedAt = new Date(order.createdAt || Date.now()).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    });

    const deliveryAddress = formatAddress(order.deliveryDetails?.address);
    const shopAddress = formatAddress(order.shop?.address);

    const html = layout({
      title: subject,
      preheader: `${customerName} → ${shopName} · ${moneyPlain(order.totalAmount)} · ${itemCount} item(s)`,
      accent: ACCENT.violet,
      heading: 'New order on Buyntra',
      body: `
        ${paragraph(`<strong>${esc(customerName)}</strong> placed an order with <strong>${esc(shopName)}</strong> for <strong>${money(order.totalAmount)}</strong>.`)}
        ${sectionTitle('Order')}
        ${detailRows([
          ['Order number', esc(order.orderNumber)],
          ['Placed at', esc(placedAt)],
          ['Stage', confirmed ? 'Payment verified' : 'Awaiting shop action'],
          ['Fulfilment', esc(FULFILLMENT_LABEL[order.fulfillmentType] || 'Home delivery')],
          ['Payment method', esc(getPaymentMethodLabel(order))],
          ['Payment status', esc(getPaymentStatusLabel(order))],
          ['Order value', money(order.totalAmount)],
        ])}
        ${sectionTitle('Customer')}
        ${detailRows([
          ['Name', esc(customerName)],
          ['Email', order.customer?.email ? esc(order.customer.email) : ''],
          ['Phone', order.customer?.phone ? esc(order.customer.phone) : ''],
          ['Delivery address', deliveryAddress ? esc(deliveryAddress) : ''],
          ['Delivery contact', order.deliveryDetails?.contactNumber ? esc(order.deliveryDetails.contactNumber) : ''],
          ['Instructions', order.deliveryDetails?.instructions ? esc(order.deliveryDetails.instructions) : ''],
        ])}
        ${sectionTitle('Shop')}
        ${detailRows([
          ['Name', esc(shopName)],
          ['Owner', order.shop?.owner?.fullName ? esc(order.shop.owner.fullName) : ''],
          ['Shop email', order.shop?.email ? esc(order.shop.email) : ''],
          ['Owner email', order.shop?.owner?.email ? esc(order.shop.owner.email) : ''],
          ['Shop phone', order.shop?.contactNumber ? esc(order.shop.contactNumber) : ''],
          ['Shop address', shopAddress ? esc(shopAddress) : ''],
        ])}
        ${sectionTitle(`Products — ${itemCount} item${itemCount === 1 ? '' : 's'}`)}
        ${itemsTable(order.items)}
        ${totalsBlock(order)}
        ${button(`${APP_URL}/delivery-dashboard`, 'Open delivery dashboard', ACCENT.violet)}
      `,
      footerNote: 'Internal operations alert — sent for every order placed on Buyntra.',
    });

    return this.sendEmail({ to, subject, html });
  }

  async sendInvoiceEmail(email, order, pdfBuffer, filename) {
    const shopName = order.shop?.name || 'Buyntra';
    const subject = `Invoice INV-${order.orderNumber} from ${shopName}`;

    const html = layout({
      title: 'Your invoice',
      preheader: `Invoice INV-${order.orderNumber} · ${moneyPlain(order.totalAmount)} · PDF attached`,
      accent: ACCENT.violet,
      heading: 'Your invoice',
      body: `
        ${paragraph(`Hi <strong>${esc(order.customer?.fullName || 'there')}</strong>, here is your invoice for order ${esc(order.orderNumber)}. The full tax invoice is attached to this email as a PDF.`)}
        ${detailRows([
          ['Invoice number', `INV-${esc(order.orderNumber)}`],
          ['Order number', esc(order.orderNumber)],
          ['Shop', esc(shopName)],
          ['Payment method', esc(getPaymentMethodLabel(order))],
          ['Payment status', esc(getPaymentStatusLabel(order))],
        ])}
        ${sectionTitle('Items')}
        ${itemsTable(order.items)}
        ${totalsBlock(order)}
        ${button(`${APP_URL}/orders/${order._id}`, 'View order', ACCENT.violet)}
      `,
      footerNote: 'You can download this invoice again any time from your order history.',
    });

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

  /**
   * One template for every appointment (service booking) email.
   *   audience: 'owner'  → the service provider (links to the bookings dashboard)
   *             'customer' → the person who booked (links to My Bookings)
   *   event:    'booked' | 'confirmed' | 'cancelled' | 'completed'
   * `appointment` must have customer/shop/service populated
   * (AppointmentNotificationService.getAppointmentForNotifications).
   */
  async sendAppointmentEmail(email, appointment, { audience, event, cancelledBy } = {}) {
    const serviceName = appointment.serviceSnapshot?.name || appointment.service?.name || 'Service';
    const customerName = appointment.customer?.fullName || 'A customer';
    const providerName =
      appointment.shop?.name || appointment.service?.owner?.fullName || 'your service provider';
    const ref = appointment.appointmentNumber || String(appointment._id);
    const when = `${formatAppointmentDate(appointment.scheduledDate)}, ${esc(appointment.scheduledTime)}${
      appointment.endTime ? ` – ${esc(appointment.endTime)}` : ''
    }`;
    const whenPlain = `${formatAppointmentDate(appointment.scheduledDate)} ${appointment.scheduledTime}`;
    const isOwner = audience === 'owner';
    const cancelledByCustomer = cancelledBy === 'customer';

    const copy = {
      booked: isOwner
        ? {
            subject: `New booking request — ${serviceName} on ${whenPlain}`,
            heading: 'New booking request',
            intro: `${esc(customerName)} wants to book <strong>${esc(serviceName)}</strong>. Accept or decline it from your dashboard.`,
            accent: ACCENT.teal,
            cta: 'Review this booking',
          }
        : {
            subject: `Booking request sent — ${serviceName}`,
            heading: 'Booking request sent',
            intro: `Your request for <strong>${esc(serviceName)}</strong> has been sent to ${esc(providerName)}. We&rsquo;ll email you as soon as they confirm it.`,
            accent: ACCENT.blue,
            cta: 'View my bookings',
          },
      confirmed: {
        subject: `Booking confirmed — ${serviceName} on ${whenPlain}`,
        heading: 'Your booking is confirmed',
        intro: `${esc(providerName)} has confirmed your booking for <strong>${esc(serviceName)}</strong>.`,
        accent: ACCENT.green,
        cta: 'View my bookings',
      },
      cancelled: isOwner
        ? {
            subject: `Booking cancelled — ${serviceName} on ${whenPlain}`,
            heading: 'A booking was cancelled',
            intro: `${esc(customerName)} cancelled their booking for <strong>${esc(serviceName)}</strong>.`,
            accent: ACCENT.amber,
            cta: 'Open bookings',
          }
        : {
            subject: cancelledByCustomer
              ? `Booking cancelled — ${serviceName}`
              : `Booking declined — ${serviceName}`,
            heading: cancelledByCustomer ? 'Your booking was cancelled' : 'Your booking could not be accepted',
            intro: cancelledByCustomer
              ? `Your booking for <strong>${esc(serviceName)}</strong> has been cancelled.`
              : `${esc(providerName)} could not take your booking for <strong>${esc(serviceName)}</strong>. You can pick another time or another provider.`,
            accent: ACCENT.amber,
            cta: 'View my bookings',
          },
      completed: {
        subject: `Thanks for booking — ${serviceName}`,
        heading: 'Service completed',
        intro: `${esc(providerName)} marked <strong>${esc(serviceName)}</strong> as completed. You can rate it from My Bookings.`,
        accent: ACCENT.violet,
        cta: 'Rate your experience',
      },
    }[event];

    if (!copy) throw new Error(`Unknown appointment email event: ${event}`);

    const address = formatAddress(appointment.serviceAddress);
    const phone = appointment.customerPhone || appointment.customer?.phone;
    const link = isOwner ? `${APP_URL}/dashboard/my-appointments` : `${APP_URL}/my-bookings`;

    const html = layout({
      title: copy.subject,
      preheader: `${ref} · ${serviceName} · ${whenPlain}`,
      accent: copy.accent,
      heading: copy.heading,
      body: `
        ${paragraph(copy.intro)}
        ${detailRows([
          ['Booking', esc(ref)],
          ['Service', esc(serviceName)],
          ['When', when],
          [isOwner ? 'Customer' : 'Provider', esc(isOwner ? customerName : providerName)],
          ['Contact', isOwner && phone ? esc(phone) : ''],
          ['Amount', typeof appointment.totalAmount === 'number' ? money(appointment.totalAmount) : ''],
          ['Reason', event === 'cancelled' && appointment.cancellationReason ? esc(appointment.cancellationReason) : ''],
        ])}
        ${address ? sectionTitle('Service address') + paragraph(esc(address), { muted: true }) : ''}
        ${appointment.notes ? sectionTitle('Customer note') + paragraph(esc(appointment.notes), { muted: true }) : ''}
        ${button(link, copy.cta, copy.accent)}
      `,
      footerNote:
        isOwner && event === 'booked'
          ? 'A quick answer keeps customers coming back — unanswered requests are the most common reason they do not.'
          : '',
    });

    return this.sendEmail({ to: email, subject: copy.subject, html });
  }
}

// 'YYYY-MM-DD' → 'Mon, 28 Sep 2026'. Read in UTC so the server timezone can't
// shift the calendar day.
const formatAppointmentDate = (date) => {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return esc(date || '');
  return parsed.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default new EmailService();
