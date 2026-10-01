import puppeteer from 'puppeteer';
import { execSync } from 'child_process';
import { existsSync } from 'fs';

// Shop images are often stored as data: URIs; anything bigger than this is
// skipped so a huge photo can't bloat every invoice PDF.
const MAX_LOGO_DATA_URI_LENGTH = 2 * 1024 * 1024;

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
 * Builds the invoice HTML for an order. The invoice is issued in the shop's
 * name; Buyntra only appears as the marketplace the order was placed through.
 * @param {Object} order - plain order object with customer and shop populated
 * @returns {string}
 */
export function renderInvoiceHTML(order) {
  return getInvoiceHTML({
    customer: order.customer || {},
    shop: order.shop || {},
    invoiceNumber: order.invoice?.number || `INV-${order.orderNumber}`,
    invoiceDate: order.invoice?.generatedAt || order.updatedAt || new Date(),
    orderDate: order.createdAt || new Date(),
    order,
    paymentReference: getPaymentReference(order),
    isPaid: order.paymentStatus === 'success',
  });
}

/**
 * Generates a PDF invoice for a Buyntra order using Puppeteer.
 * @param {Object} order
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function generateInvoicePDF(order) {
  const htmlContent = renderInvoiceHTML(order);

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
    // Make sure web fonts (incl. Devanagari) are applied before printing.
    await page.evaluate(() => document.fonts.ready);

    // Puppeteer >=21 returns Uint8Array — always normalise to Buffer
    const pdfRaw = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '28px',
        right: '28px',
        bottom: '28px',
        left: '28px',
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
  const shopName = cleanText(shop.name) || 'Seller';
  const shopNameHTML = escapeHtml(shopName);
  const gstNumber = cleanText(shop.gstNumber);
  const documentTitle = gstNumber ? 'Tax Invoice' : 'Invoice';

  // Seller block in the header
  const shopAddress = cleanText(shop.address?.fullAddress) || joinAddress(shop.address);
  const shopPhones = compactLines([shop.contactNumber, shop.alternateNumber]).join(' / ');
  const shopEmail = cleanText(shop.email);
  const shopDetailLines = [
    shopAddress ? `<p>${escapeHtml(shopAddress)}</p>` : '',
    shopPhones || shopEmail
      ? `<p>${[
          shopPhones ? `Phone: ${escapeHtml(shopPhones)}` : '',
          shopEmail ? `Email: ${escapeHtml(shopEmail)}` : '',
        ]
          .filter(Boolean)
          .join('<span class="sep">&middot;</span>')}</p>`
      : '',
    gstNumber ? `<p class="gstin">GSTIN: ${escapeHtml(gstNumber)}</p>` : '',
  ].join('');

  const logoUrl = getShopLogoUrl(shop);
  const monogram = `<div class="shop-monogram"${logoUrl ? ' style="display:none"' : ''}>${escapeHtml(getInitial(shopName))}</div>`;
  const logoHTML = logoUrl
    ? `<img class="shop-logo" src="${escapeHtml(logoUrl)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">${monogram}`
    : monogram;

  // Generate item rows
  const itemRowsHTML = items.length
    ? items
        .map((item, index) => {
          const itemName = escapeHtml(cleanText(item.name) || 'Order Item');
          const itemUnit = cleanText(item.unit) ? ` <span class="item-unit">(${escapeHtml(cleanText(item.unit))})</span>` : '';
          const itemVariants = Array.isArray(item.variants) && item.variants.length
            ? `<div class="item-variants">${item.variants
              .map((variant) => `${escapeHtml(cleanText(variant.label))}: ${escapeHtml(cleanText(variant.value))}`)
              .join(' &middot; ')}</div>`
            : '';
          const quantity = Number(item.quantity) || 1;
          const unitPrice = Number(item.price) || 0;
          const taxAmount = Number(item.taxAmount) || 0;
          const lineSubtotal = Number(item.totalPrice) || unitPrice * quantity;
          const lineTotal = lineSubtotal + taxAmount;

          return `
            <tr>
              <td class="col-index">${index + 1}</td>
              <td>
                <div class="item-name">${itemName}${itemUnit}</div>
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
        <td colspan="6" class="text-center text-muted">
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

  const statusLabel = escapeHtml((cleanText(order.paymentStatus) || 'pending').toUpperCase());

  // Payment Confirmation Box
  let paymentConfirmedBoxHTML = '';
  if (isPaid) {
    const refLine = paymentReference
      ? `<p>Reference ID: <strong>${escapeHtml(paymentReference)}</strong></p>`
      : '';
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

  const customerName = escapeHtml(cleanText(customer.fullName) || 'Customer');
  const customerLines = [
    cleanText(customer.email),
    cleanText(customer.phone),
  ]
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  const deliveryAddress = cleanText(order.deliveryDetails?.address?.fullAddress);
  const invoiceNumberHTML = escapeHtml(cleanText(invoiceNumber));
  const orderNumberHTML = escapeHtml(cleanText(order.orderNumber) || '-');

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${documentTitle} - ${invoiceNumberHTML}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap">
      <style>
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          font-family: 'Inter', 'Noto Sans', 'Noto Sans Devanagari', system-ui, -apple-system, 'Segoe UI', 'Nirmala UI', Roboto, Arial, sans-serif;
          color: #1f2937;
          background-color: #ffffff;
          line-height: 1.5;
          font-size: 11px;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        .invoice-container {
          max-width: 100%;
          margin: 0 auto;
        }

        .accent-bar {
          height: 4px;
          background-color: #1e3a8a;
          border-radius: 2px;
          margin-bottom: 20px;
        }

        /* Header */
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 24px;
          padding-bottom: 18px;
          border-bottom: 1px solid #e5e7eb;
        }

        .seller {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          min-width: 0;
          flex: 1;
        }

        .shop-logo {
          width: 60px;
          height: 60px;
          object-fit: cover;
          border-radius: 10px;
          border: 1px solid #e5e7eb;
          flex-shrink: 0;
        }

        .shop-monogram {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background-color: #1e3a8a;
          color: #ffffff;
          font-size: 26px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .seller-details h1 {
          font-size: 20px;
          font-weight: 700;
          color: #111827;
          line-height: 1.25;
          margin-bottom: 4px;
          word-break: break-word;
        }

        .seller-details p {
          color: #4b5563;
          font-size: 10.5px;
          margin-bottom: 1px;
        }

        .seller-details .gstin {
          color: #111827;
          font-weight: 600;
          margin-top: 3px;
        }

        .sep {
          color: #9ca3af;
          margin: 0 6px;
        }

        .doc-title {
          text-align: right;
          flex-shrink: 0;
        }

        .doc-title h2 {
          font-size: 22px;
          font-weight: 700;
          color: #1e3a8a;
          letter-spacing: 0.02em;
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .doc-title p {
          font-size: 10.5px;
          color: #4b5563;
        }

        .doc-title strong {
          color: #111827;
          font-weight: 600;
        }

        .sold-via {
          font-size: 10px;
          color: #6b7280;
          padding: 8px 0 18px;
        }

        .sold-via strong {
          color: #374151;
          font-weight: 600;
        }

        /* Info Grid */
        .info-grid {
          display: flex;
          gap: 16px;
          margin-bottom: 20px;
        }

        .info-card {
          flex: 1;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 14px 16px;
        }

        .info-card-title {
          font-size: 9px;
          font-weight: 700;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 8px;
        }

        .info-card-content {
          font-size: 10.5px;
          color: #374151;
        }

        .info-card-content h3 {
          font-size: 12.5px;
          font-weight: 600;
          color: #111827;
          margin-bottom: 3px;
        }

        .info-card-content p {
          margin-bottom: 1px;
        }

        .info-card-content .address {
          margin-top: 4px;
          color: #4b5563;
        }

        /* Meta List */
        .meta-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 2px 0;
        }

        .meta-label {
          color: #6b7280;
        }

        .meta-value {
          font-weight: 500;
          color: #111827;
          text-align: right;
        }

        /* Table */
        .table-container {
          margin-bottom: 20px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
        }

        thead {
          display: table-header-group;
        }

        tr {
          page-break-inside: avoid;
          break-inside: avoid;
        }

        th {
          background-color: #f3f4f6;
          color: #374151;
          font-weight: 600;
          text-transform: uppercase;
          font-size: 8.5px;
          letter-spacing: 0.06em;
          padding: 9px 10px;
          text-align: left;
          border-top: 1px solid #e5e7eb;
          border-bottom: 1px solid #d1d5db;
        }

        td {
          padding: 9px 10px;
          border-bottom: 1px solid #eef0f3;
          font-size: 10.5px;
          color: #374151;
          vertical-align: top;
        }

        tbody tr:nth-child(even) td {
          background-color: #fafafa;
        }

        .col-index {
          width: 5%;
          color: #9ca3af;
        }

        .text-center {
          text-align: center;
        }

        .text-right {
          text-align: right;
        }

        .text-muted {
          color: #6b7280;
          padding: 24px 10px;
        }

        .font-semibold {
          font-weight: 600;
          color: #111827;
        }

        .item-name {
          font-weight: 600;
          color: #111827;
        }

        .item-unit {
          font-weight: 400;
          color: #6b7280;
        }

        .item-variants {
          font-size: 9.5px;
          color: #6b7280;
          margin-top: 2px;
        }

        /* Totals & Payment Box */
        .summary-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 28px;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        .payment-confirmed-box {
          border: 1px solid #bbf7d0;
          background-color: #f0fdf4;
          border-radius: 8px;
          padding: 12px 14px;
          flex: 1;
          max-width: 300px;
        }

        .payment-confirmed-title {
          font-size: 9px;
          font-weight: 700;
          color: #166534;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 4px;
        }

        .payment-confirmed-text {
          font-size: 10px;
          color: #15803d;
        }

        .totals-box {
          width: 260px;
          margin-left: auto;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          overflow: hidden;
        }

        .totals-row {
          display: flex;
          justify-content: space-between;
          padding: 6px 14px;
          font-size: 10.5px;
          color: #4b5563;
        }

        .totals-row:first-child {
          padding-top: 10px;
        }

        .totals-row.grand-total {
          background-color: #1e3a8a;
          color: #ffffff;
          padding: 10px 14px;
          font-weight: 700;
          font-size: 12.5px;
          margin-top: 4px;
        }

        /* Footer */
        .footer {
          border-top: 1px solid #e5e7eb;
          padding-top: 14px;
          text-align: center;
          color: #6b7280;
          font-size: 9.5px;
          page-break-inside: avoid;
          break-inside: avoid;
        }

        .footer h4 {
          font-size: 11.5px;
          font-weight: 600;
          color: #111827;
          margin-bottom: 6px;
        }

        .footer p {
          margin-bottom: 3px;
        }

        .footer .powered-by {
          margin-top: 10px;
          font-size: 8.5px;
          color: #9ca3af;
          letter-spacing: 0.04em;
        }

        /* Badges */
        .badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 9999px;
          font-size: 8.5px;
          font-weight: 700;
          letter-spacing: 0.05em;
        }

        .badge-success {
          background-color: #dcfce7;
          color: #166534;
        }

        .badge-pending {
          background-color: #fef3c7;
          color: #92400e;
        }

        .badge-danger {
          background-color: #fee2e2;
          color: #991b1b;
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <div class="accent-bar"></div>

        <!-- Header: seller identity + document title -->
        <div class="header">
          <div class="seller">
            ${logoHTML}
            <div class="seller-details">
              <h1>${shopNameHTML}</h1>
              ${shopDetailLines}
            </div>
          </div>
          <div class="doc-title">
            <h2>${documentTitle}</h2>
            <p>No. <strong>${invoiceNumberHTML}</strong></p>
            <p>Date <strong>${formatDate(invoiceDate)}</strong></p>
          </div>
        </div>

        <div class="sold-via">
          Sold by <strong>${shopNameHTML}</strong><span class="sep">&middot;</span>Order placed via Buyntra
        </div>

        <!-- Bill To + Invoice Details -->
        <div class="info-grid">
          <div class="info-card">
            <div class="info-card-title">Bill To</div>
            <div class="info-card-content">
              <h3>${customerName}</h3>
              ${customerLines}
              ${deliveryAddress ? `<p class="address">${escapeHtml(deliveryAddress)}</p>` : ''}
            </div>
          </div>
          <div class="info-card">
            <div class="info-card-title">Invoice Details</div>
            <div class="info-card-content">
              <div class="meta-item">
                <span class="meta-label">Invoice Number</span>
                <span class="meta-value">${invoiceNumberHTML}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Invoice Date</span>
                <span class="meta-value">${formatDate(invoiceDate)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Order Number</span>
                <span class="meta-value">#${orderNumberHTML}</span>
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

        <!-- Items Table -->
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">#</th>
                <th style="width: 43%;">Item Description</th>
                <th style="width: 8%; text-align: center;">Qty</th>
                <th style="width: 14%; text-align: right;">Unit Price</th>
                <th style="width: 14%; text-align: right;">Tax</th>
                <th style="width: 16%; text-align: right;">Amount</th>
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
          <h4>Thank you for shopping at ${shopNameHTML}.</h4>
          <p>This order was placed through Buyntra, an online marketplace. ${shopNameHTML} is the seller of the goods listed on this invoice.</p>
          <p>This is a computer-generated invoice and does not require a signature.</p>
          <p class="powered-by">Powered by Buyntra</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Every interpolated string (customer, shop and order data) is escaped so
// nothing typed by a user or shop owner can inject markup into the page
// Puppeteer renders.
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Normalises whitespace only; Unicode (Hindi and other Indic scripts, ₹) is
// kept intact because the page loads fonts that render it.
function cleanText(value) {
  if (value == null) {
    return '';
  }
  return String(value)
    .replace(/ /g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function compactLines(lines) {
  return lines
    .map((line) => cleanText(line))
    .filter(Boolean);
}

function joinAddress(address = {}) {
  return compactLines([address.street, address.city, address.state, address.pincode]).join(', ');
}

function getShopLogoUrl(shop) {
  const images = Array.isArray(shop.images) ? shop.images : [];
  const image = images.find((img) => img?.isPrimary) || images[0];
  const url = typeof image?.url === 'string' ? image.url.trim() : '';
  if (!url) {
    return null;
  }
  if (url.startsWith('data:image/')) {
    return url.length <= MAX_LOGO_DATA_URI_LENGTH ? url : null;
  }
  return /^https?:\/\//i.test(url) ? url : null;
}

function getInitial(name) {
  const text = cleanText(name);
  if (!text) {
    return '?';
  }
  // Use the first grapheme so Indic names keep their combining marks.
  if (typeof Intl.Segmenter === 'function') {
    const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text);
    return (first?.segment || text[0]).toUpperCase();
  }
  return Array.from(text)[0].toUpperCase();
}

function formatCurrency(amount) {
  const value = Number(amount) || 0;
  const formatted = Math.abs(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${value < 0 ? '-' : ''}₹${formatted}`;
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
