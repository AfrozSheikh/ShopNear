const nodemailer = require('nodemailer');
const logger = require('./logger');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

const sendEmail = async ({ to, subject, template, data }) => {
  try {
    let html = '';

    // Simple template rendering
    switch (template) {
      case 'email-verification':
        html = `
          <h1>Welcome to ShopNear!</h1>
          <p>Hi ${data.name},</p>
          <p>Please verify your email address by clicking the link below:</p>
          <a href="${process.env.FRONTEND_URL}/verify-email/${data.token}">
            Verify Email
          </a>
          <p>This link will expire in 24 hours.</p>
        `;
        break;

      case 'password-reset':
        html = `
          <h1>Password Reset Request</h1>
          <p>Hi ${data.name},</p>
          <p>You requested to reset your password. Click the link below to proceed:</p>
          <a href="${process.env.FRONTEND_URL}/reset-password/${data.token}">
            Reset Password
          </a>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this, please ignore this email.</p>
        `;
        break;

      case 'order-confirmation':
        html = `
          <h1>Order Confirmed!</h1>
          <p>Hi ${data.customerName},</p>
          <p>Your order <strong>${data.orderNumber}</strong> has been confirmed.</p>
          <h2>Order Details:</h2>
          <ul>
            ${data.items.map(item => `
              <li>${item.productName} x ${item.quantity} - ₹${item.totalPrice}</li>
            `).join('')}
          </ul>
          <p><strong>Total: ₹${data.total}</strong></p>
          <p>Shop: ${data.shop.name}</p>
          <p>We'll notify you when your order is ready.</p>
        `;
        break;

      case 'order-status-update':
        html = `
          <h1>Order Status Update</h1>
          <p>Hi ${data.customerName},</p>
          <p>Your order <strong>${data.orderNumber}</strong> status has been updated:</p>
          <p><strong>From:</strong> ${data.oldStatus}</p>
          <p><strong>To:</strong> ${data.newStatus}</p>
          <p>Thank you for shopping with ShopNear!</p>
        `;
        break;

      default:
        html = `<p>${JSON.stringify(data)}</p>`;
    }

    const mailOptions = {
      from: process.env.SMTP_FROM,
      to,
      subject,
      html
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error('Email sending error:', error);
    throw error;
  }
};

module.exports = { sendEmail };