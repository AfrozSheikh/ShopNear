import puppeteer from 'puppeteer';
import { execSync } from 'child_process';
import { existsSync } from 'fs';

/**
 * Resolves a usable Chrome/Chromium executable path.
 * Puppeteer's bundled browser is tried first; falls back to system installs.
 */
function resolveChromePath() {
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/snap/bin/chromium',
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  try {
    const found = execSync(
      'which google-chrome || which chromium-browser || which chromium',
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    if (found && existsSync(found)) return found;
  } catch {
    // ignore
  }
  return null; // let puppeteer use its own bundled binary
}


/**
 * Generates a PDF invoice for a Buyntra order using Puppeteer.
 * @param {Object} order
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function generateInvoicePDF(order) {
  const customer = order.customer || {};
  const shop = order.shop || {};
  const invoiceNumber = order.invoice?.number || `INV-${order.orderNumber}`;
  const invoiceDate = order.invoice?.generatedAt || order.updatedAt || new Date();
  const orderDate = order.createdAt || new Date();
  const paymentReference = getPaymentReference(order);
  const isPaid = safeText(order.paymentStatus) === 'success';

  const htmlContent = getInvoiceHTML({
    customer,
    shop,
    invoiceNumber,
    invoiceDate,
    orderDate,
    order,
    paymentReference,
    isPaid,
  });

  let browser;
  try {
    const executablePath = resolveChromePath();
    browser = await puppeteer.launch({
      headless: 'new',
      ...(executablePath ? { executablePath } : {}),
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
    
    // Puppeteer >=21 returns Uint8Array — always normalise to Buffer
    const pdfRaw = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '30px',
        right: '30px',
        bottom: '30px',
        left: '30px',
      },
    });
    const buffer = Buffer.isBuffer(pdfRaw) ? pdfRaw : Buffer.from(pdfRaw);

    return {
      buffer,
      filename: `invoice-${order.orderNumber}.pdf`,
    };
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Generates the HTML template string for the invoice.
 */
function getInvoiceHTML({
  customer,
  shop,
  invoiceNumber,
  invoiceDate,
  orderDate,
  order,
  paymentReference,
  isPaid,
}) {
  const items = Array.isArray(order.items) && order.items.length ? order.items : [];

  // Generate item rows
  const itemRowsHTML = items.length
    ? items
        .map((item, index) => {
          const itemName = safeText(item.name, 'Order Item');
          const itemUnit = item.unit ? ` (${safeText(item.unit)})` : '';
          const itemLabel = `${itemName}${itemUnit}`;
          const itemVariants = Array.isArray(item.variants) && item.variants.length
            ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${item.variants
              .map((variant) => `${escapeHtml(safeText(variant.label))}: ${escapeHtml(safeText(variant.value))}`)
              .join(' &middot; ')}</div>`
            : '';
          const quantity = Number(item.quantity) || 1;
          const unitPrice = Number(item.price) || 0;
          const taxAmount = Number(item.taxAmount) || 0;
          const lineSubtotal = Number(item.totalPrice) || unitPrice * quantity;
          const lineTotal = lineSubtotal + taxAmount;

          return `
            <tr>
              <td>
                <div class="item-name">${itemLabel}</div>
                ${itemVariants}
              </td>
              <td class="text-center">${quantity}</td>
              <td class="text-right">${formatCurrency(unitPrice)}</td>
              <td class="text-right">${formatCurrency(taxAmount)}</td>
              <td class="text-right font-semibold">${formatCurrency(lineTotal)}</td>
            </tr>
          `;
        })
        .join('')
    : `
      <tr>
        <td colspan="5" class="text-center text-muted py-8">
          No line items were recorded for this order.
        </td>
      </tr>
    `;

  // Determine payment status badge class
  const statusBadgeClass = isPaid
    ? 'badge-success'
    : order.paymentStatus === 'failed'
    ? 'badge-danger'
    : 'badge-pending';

  const statusLabel = safeText(order.paymentStatus, 'pending').toUpperCase();

  // Payment Confirmation Box
  let paymentConfirmedBoxHTML = '';
  if (isPaid) {
    const refLine = paymentReference ? `<p>Reference ID: <strong>${paymentReference}</strong></p>` : '';
    const dateLine = order.paymentSummary?.lastPaymentAt
      ? `<p>Paid On: <strong>${formatDate(order.paymentSummary.lastPaymentAt)}</strong></p>`
      : '';
    paymentConfirmedBoxHTML = `
      <div class="payment-confirmed-box">
        <div class="payment-confirmed-title">Payment Confirmed</div>
        <div class="payment-confirmed-text">
          ${refLine || dateLine ? `${refLine}${dateLine}` : '<p>Payment received successfully.</p>'}
        </div>
      </div>
    `;
  }

  // Discount row HTML
  const discountAmount = Number(order.discountAmount) || 0;
  const discountRowHTML = discountAmount > 0
    ? `
      <div class="totals-row">
        <span>Discount</span>
        <span>-${formatCurrency(discountAmount)}</span>
      </div>
    `
    : '';

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Tax Invoice - ${invoiceNumber}</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        
        body {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          color: #1e293b;
          background-color: #ffffff;
          line-height: 1.5;
          font-size: 12px;
          padding: 10px;
        }

        .invoice-container {
          max-width: 100%;
          margin: 0 auto;
        }

        /* Header Banner */
        .header-banner {
          background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%);
          color: #ffffff;
          padding: 24px 30px;
          border-radius: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .brand-section h1 {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.025em;
        }

        .brand-section p {
          font-size: 11px;
          color: #e0e7ff;
          margin-top: 2px;
          font-weight: 500;
          letter-spacing: 0.05em;
        }

        .title-section {
          text-align: right;
        }

        .title-section h2 {
          font-size: 18px;
          font-weight: 800;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        /* Info Grid */
        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 24px;
        }

        .info-card {
          background: #f8fafc;
          border: 1px solid #f1f5f9;
          border-radius: 12px;
          padding: 16px;
          display: flex;
          flex-direction: column;
        }

        .info-card-title {
          font-size: 10px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 8px;
        }

        .info-card-content {
          font-size: 11px;
          color: #334155;
        }

        .info-card-content h3 {
          font-size: 13px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 4px;
        }

        .info-card-content p {
          margin-bottom: 2px;
        }

        /* Meta List */
        .meta-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .meta-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
        }

        .meta-label {
          font-weight: 600;
          color: #64748b;
        }

        .meta-value {
          font-weight: 500;
          color: #0f172a;
          text-align: right;
        }

        /* Table */
        .table-container {
          margin-bottom: 24px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        th {
          background-color: #f1f5f9;
          color: #475569;
          font-weight: 700;
          text-transform: uppercase;
          font-size: 9px;
          letter-spacing: 0.05em;
          padding: 10px 14px;
          text-align: left;
          border-bottom: 2px solid #e2e8f0;
        }

        th:first-child {
          border-top-left-radius: 8px;
          border-bottom-left-radius: 8px;
        }

        th:last-child {
          border-top-right-radius: 8px;
          border-bottom-right-radius: 8px;
          text-align: right;
        }

        td {
          padding: 10px 14px;
          border-bottom: 1px solid #f1f5f9;
          font-size: 11px;
          color: #334155;
          vertical-align: middle;
        }

        td.text-center {
          text-align: center;
        }

        td.text-right {
          text-align: right;
        }

        tr:nth-child(even) td {
          background-color: #fafbfc;
        }

        .item-name {
          font-weight: 600;
          color: #0f172a;
        }

        /* Totals & Payment Box */
        .summary-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 30px;
        }

        .payment-confirmed-box {
          background-color: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 12px;
          padding: 14px 16px;
          flex: 1;
          max-width: 320px;
        }

        .payment-confirmed-title {
          font-size: 10px;
          font-weight: 700;
          color: #166534;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 6px;
        }

        .payment-confirmed-text {
          font-size: 10px;
          color: #15803d;
        }

        .payment-confirmed-text p {
          margin-bottom: 2px;
        }

        .totals-box {
          width: 280px;
          background: #f8fafc;
          border: 1px solid #f1f5f9;
          border-radius: 12px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-left: auto;
        }

        .totals-row {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: #64748b;
        }

        .totals-row.grand-total {
          background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%);
          color: #ffffff;
          padding: 10px 12px;
          border-radius: 8px;
          font-weight: 700;
          font-size: 13px;
          margin-top: 4px;
        }

        /* Footer */
        .footer {
          border-top: 1px solid #e2e8f0;
          padding-top: 16px;
          text-align: center;
          color: #64748b;
          font-size: 9px;
        }

        .footer h4 {
          font-size: 11px;
          font-weight: 700;
          color: #4f46e5;
          margin-bottom: 4px;
        }

        /* Utilities */
        .badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 9999px;
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .badge-success {
          background-color: #dcfce7;
          color: #166534;
          border: 1px solid #bbf7d0;
        }

        .badge-pending {
          background-color: #fef3c7;
          color: #92400e;
          border: 1px solid #fde68a;
        }

        .badge-danger {
          background-color: #fee2e2;
          color: #991b1b;
          border: 1px solid #fca5a5;
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <!-- Header Banner -->
        <div class="header-banner">
          <div class="brand-section">
            <h1>Buyntra</h1>
            <p>Your local commerce partner</p>
          </div>
          <div class="title-section">
            <h2>Tax Invoice</h2>
          </div>
        </div>

        <!-- Info Cards Grid -->
        <div class="info-grid">
          <div class="info-card">
            <div class="info-card-title">Bill To</div>
            <div class="info-card-content">
              <h3>${safeText(customer.fullName, 'Customer')}</h3>
              <p>${safeText(customer.email, '-')}</p>
              <p>${safeText(customer.phone, '-')}</p>
              <p style="margin-top: 4px; color: #475569;">
                ${safeText(order.deliveryDetails?.address?.fullAddress, '-')}
              </p>
            </div>
          </div>
          <div class="info-card">
            <div class="info-card-title">Invoice Details</div>
            <div class="info-card-content">
              <div class="meta-list">
                <div class="meta-item">
                  <span class="meta-label">Invoice Number</span>
                  <span class="meta-value font-semibold">${invoiceNumber}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Invoice Date</span>
                  <span class="meta-value">${formatDate(invoiceDate)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Order Number</span>
                  <span class="meta-value">#${safeText(order.orderNumber)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Order Date</span>
                  <span class="meta-value">${formatDate(orderDate)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Payment Method</span>
                  <span class="meta-value">${getPaymentMethodLabel(order.paymentMethod)}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Payment Status</span>
                  <span class="meta-value">
                    <span class="badge ${statusBadgeClass}">${statusLabel}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="info-grid" style="grid-template-columns: 1fr; margin-top: -12px;">
          <div class="info-card">
            <div class="info-card-title">Sold By</div>
            <div class="info-card-content">
              <h3>${safeText(shop.name, 'Buyntra Partner Shop')}</h3>
              <p style="color: #475569;">
                ${shop.address?.fullAddress || joinAddress(shop.address)}
              </p>
              ${shop.contactNumber ? `<p style="margin-top: 4px;">Phone: <strong>${shop.contactNumber}</strong></p>` : ''}
            </div>
          </div>
        </div>

        <!-- Items Table -->
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th style="width: 45%;">Item Description</th>
                <th style="width: 10%; text-align: center;">Qty</th>
                <th style="width: 15%; text-align: right;">Unit Price</th>
                <th style="width: 15%; text-align: right;">Tax</th>
                <th style="width: 15%; text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemRowsHTML}
            </tbody>
          </table>
        </div>

        <!-- Totals & Payment Confirmation -->
        <div class="summary-section">
          ${paymentConfirmedBoxHTML}
          
          <div class="totals-box">
            <div class="totals-row">
              <span>Subtotal</span>
              <span>${formatCurrency(Number(order.subtotal) || 0)}</span>
            </div>
            <div class="totals-row">
              <span>Delivery Charge</span>
              <span>${formatCurrency(Number(order.deliveryCharge) || 0)}</span>
            </div>
            <div class="totals-row">
              <span>Tax</span>
              <span>${formatCurrency(Number(order.taxTotal) || 0)}</span>
            </div>
            ${discountRowHTML}
            <div class="totals-row grand-total">
              <span>Grand Total</span>
              <span>${formatCurrency(Number(order.totalAmount) || 0)}</span>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="footer">
          <h4>Thank you for shopping with Buyntra.</h4>
          <p>This is a computer-generated invoice and does not require a signature.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Option labels and values are typed by shop owners, so they must not be able
// to inject markup into the rendered invoice.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeText(value, fallback = '-') {
  if (value == null) {
    return fallback;
  }

  const normalized = String(value)
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201C\u201D\u2033]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\x20-\x7E\r\n\t]/g, '?')
    .replace(/[ \t]+/g, ' ')
    .trim();

  return normalized || fallback;
}

function compactLines(lines) {
  return lines
    .map((line) => safeText(line, ''))
    .filter(Boolean);
}

function joinAddress(address = {}) {
  return compactLines([address.street, address.city, address.state, address.pincode]).join(', ');
}

function formatCurrency(amount) {
  const value = Number(amount) || 0;
  const prefix = value < 0 ? '-Rs. ' : 'Rs. ';
  return `${prefix}${Math.abs(value).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-IN', { month: 'short' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function getPaymentMethodLabel(method) {
  switch (method) {
    case 'razorpay':
      return 'Online';
    case 'pay_later':
      return 'Pay Later';
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'cash':
    default:
      return 'Cash';
  }
}

function getPaymentReference(order) {
  return (
    order.paymentDetails?.razorpayPaymentId ||
    order.paymentDetails?.razorpayOrderId ||
    null
  );
}
