import PDFDocument from 'pdfkit';

const MARGIN = 50;
const FOOTER_HEIGHT = 70;
const COLORS = {
  primary: '#1D4ED8',
  secondary: '#6B7280',
  text: '#111827',
  border: '#D1D5DB',
  light: '#F8FAFC',
  successBg: '#DCFCE7',
  successText: '#166534',
};

const TABLE = {
  item: { x: MARGIN, width: 210, align: 'left' },
  qty: { x: 260, width: 45, align: 'center' },
  price: { x: 305, width: 80, align: 'right' },
  tax: { x: 385, width: 65, align: 'right' },
  total: { x: 450, width: 95, align: 'right' },
};

/**
 * Generates a PDF invoice for a ShopNear order.
 * @param {Object} order
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function generateInvoicePDF(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: MARGIN, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        resolve({
          buffer: Buffer.concat(chunks),
          filename: `invoice-${order.orderNumber}.pdf`,
        });
      });
      doc.on('error', reject);

      const customer = order.customer || {};
      const shop = order.shop || {};
      const invoiceNumber = order.invoice?.number || `INV-${order.orderNumber}`;
      const invoiceDate = order.invoice?.generatedAt || order.updatedAt || new Date();
      const orderDate = order.createdAt || new Date();
      const paymentReference = getPaymentReference(order);

      drawHeader(doc);
      drawOverview(doc, {
        customer,
        shop,
        invoiceNumber,
        invoiceDate,
        orderDate,
        order,
      });

      doc.y += 8;
      drawSectionDivider(doc);
      doc.y += 16;

      drawItemsTableHeader(doc);

      const items = Array.isArray(order.items) && order.items.length ? order.items : [];
      if (!items.length) {
        ensureSpace(doc, 36, () => drawItemsTableHeader(doc));
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor(COLORS.secondary)
          .text('No line items were recorded for this order.', MARGIN, doc.y + 8);
        doc.y += 28;
      } else {
        items.forEach((item, index) => {
          drawItemRow(doc, item, index, () => drawItemsTableHeader(doc));
        });
      }

      doc
        .moveTo(MARGIN, doc.y + 4)
        .lineTo(doc.page.width - MARGIN, doc.y + 4)
        .strokeColor(COLORS.border)
        .lineWidth(1)
        .stroke();
      doc.y += 18;

      drawTotals(doc, order);
      drawPaymentSummary(doc, order, paymentReference);
      drawFooter(doc);

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

function drawHeader(doc) {
  doc.rect(0, 0, doc.page.width, 110).fill(COLORS.primary);

  doc
    .font('Helvetica-Bold')
    .fontSize(28)
    .fillColor('#FFFFFF')
    .text('ShopNear', MARGIN, 32);

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#E5EDFF')
    .text('Your local commerce partner', MARGIN, 65);

  doc
    .font('Helvetica-Bold')
    .fontSize(22)
    .fillColor('#FFFFFF')
    .text('TAX INVOICE', 0, 40, {
      align: 'right',
      width: doc.page.width - MARGIN,
    });

  doc.fillColor(COLORS.text);
  doc.y = 132;
}

function drawOverview(doc, { customer, shop, invoiceNumber, invoiceDate, orderDate, order }) {
  const leftX = MARGIN;
  const rightX = 315;
  const topY = doc.y;

  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(COLORS.secondary)
    .text('BILL TO', leftX, topY);

  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor(COLORS.text)
    .text(safeText(customer.fullName, 'Customer'), leftX, topY + 14);

  const billLines = compactLines([
    customer.email,
    customer.phone,
    order.deliveryDetails?.address?.fullAddress,
  ]);

  let billY = topY + 32;
  billLines.forEach((line) => {
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(COLORS.secondary)
      .text(line, leftX, billY, { width: 225 });
    billY = doc.y + 2;
  });

  const metaRows = [
    ['Invoice Number', invoiceNumber],
    ['Invoice Date', formatDate(invoiceDate)],
    ['Order Number', `#${safeText(order.orderNumber)}`],
    ['Order Date', formatDate(orderDate)],
    ['Payment Method', getPaymentMethodLabel(order.paymentMethod)],
    ['Payment Status', safeText(order.paymentStatus, 'pending').toUpperCase()],
  ];

  let metaY = topY;
  metaRows.forEach(([label, value]) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(COLORS.secondary)
      .text(label, rightX, metaY, { width: 120 });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(COLORS.text)
      .text(safeText(value), rightX + 125, metaY, { width: 105, align: 'right' });
    metaY += 16;
  });

  const soldByY = Math.max(metaY + 4, billY + 8);
  doc
    .font('Helvetica-Bold')
    .fontSize(9)
    .fillColor(COLORS.secondary)
    .text('SOLD BY', rightX, soldByY);

  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor(COLORS.text)
    .text(safeText(shop.name, 'ShopNear Partner Shop'), rightX, soldByY + 14, { width: 180 });

  const shopLines = compactLines([
    shop.address?.fullAddress || joinAddress(shop.address),
    shop.contactNumber ? `Phone: ${shop.contactNumber}` : null,
  ]);

  let shopY = soldByY + 30;
  shopLines.forEach((line) => {
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(COLORS.secondary)
      .text(line, rightX, shopY, { width: 180 });
    shopY = doc.y + 2;
  });

  doc.y = Math.max(billY, shopY, soldByY + 36);
}

function drawSectionDivider(doc) {
  doc
    .moveTo(MARGIN, doc.y)
    .lineTo(doc.page.width - MARGIN, doc.y)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();
}

function drawItemsTableHeader(doc) {
  ensureSpace(doc, 30);

  doc.rect(MARGIN, doc.y, doc.page.width - MARGIN * 2, 24).fill(COLORS.primary);

  [
    ['Item', TABLE.item],
    ['Qty', TABLE.qty],
    ['Unit Price', TABLE.price],
    ['Tax', TABLE.tax],
    ['Line Total', TABLE.total],
  ].forEach(([label, config]) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#FFFFFF')
      .text(label, config.x, doc.y + 7, {
        width: config.width,
        align: config.align,
      });
  });

  doc.y += 28;
}

function drawItemRow(doc, item, index, onPageBreak) {
  const itemName = safeText(item.name, 'Order Item');
  const itemUnit = item.unit ? ` (${safeText(item.unit)})` : '';
  const itemLabel = `${itemName}${itemUnit}`;
  const quantity = Number(item.quantity) || 1;
  const unitPrice = Number(item.price) || 0;
  const taxAmount = Number(item.taxAmount) || 0;
  const lineSubtotal = Number(item.totalPrice) || unitPrice * quantity;
  const lineTotal = lineSubtotal + taxAmount;

  const itemHeight = doc.heightOfString(itemLabel, {
    width: TABLE.item.width,
    align: TABLE.item.align,
  });
  const rowHeight = Math.max(itemHeight, 12) + 10;

  ensureSpace(doc, rowHeight + 12, onPageBreak);

  if (index % 2 === 0) {
    doc.rect(MARGIN, doc.y - 2, doc.page.width - MARGIN * 2, rowHeight).fill(COLORS.light);
  }

  const rowTop = doc.y + 3;

  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor(COLORS.text)
    .text(itemLabel, TABLE.item.x, rowTop, {
      width: TABLE.item.width,
      align: TABLE.item.align,
    })
    .text(String(quantity), TABLE.qty.x, rowTop, {
      width: TABLE.qty.width,
      align: TABLE.qty.align,
    })
    .text(formatCurrency(unitPrice), TABLE.price.x, rowTop, {
      width: TABLE.price.width,
      align: TABLE.price.align,
    })
    .text(formatCurrency(taxAmount), TABLE.tax.x, rowTop, {
      width: TABLE.tax.width,
      align: TABLE.tax.align,
    })
    .text(formatCurrency(lineTotal), TABLE.total.x, rowTop, {
      width: TABLE.total.width,
      align: TABLE.total.align,
    });

  doc.y += rowHeight;
}

function drawTotals(doc, order) {
  const totalRows = [
    ['Subtotal', Number(order.subtotal) || 0],
    ['Delivery Charge', Number(order.deliveryCharge) || 0],
    ['Tax', Number(order.taxTotal) || 0],
  ];

  if ((Number(order.discountAmount) || 0) > 0) {
    totalRows.push(['Discount', -(Number(order.discountAmount) || 0)]);
  }

  const boxX = 350;
  const boxWidth = 195;
  const contentHeight = totalRows.length * 18 + 34;

  ensureSpace(doc, contentHeight + 18);

  let y = doc.y;
  totalRows.forEach(([label, value]) => {
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(COLORS.secondary)
      .text(label, boxX, y, { width: 90, align: 'right' });
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(COLORS.text)
      .text(formatCurrency(value), boxX + 95, y, { width: 100, align: 'right' });
    y += 18;
  });

  doc.rect(boxX - 8, y - 2, boxWidth, 28).fill(COLORS.primary);
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#FFFFFF')
    .text('GRAND TOTAL', boxX, y + 6, { width: 90, align: 'right' })
    .text(formatCurrency(Number(order.totalAmount) || 0), boxX + 95, y + 6, {
      width: 100,
      align: 'right',
    });

  doc.y = y + 40;
}

function drawPaymentSummary(doc, order, paymentReference) {
  const hasSuccessPayment = safeText(order.paymentStatus) === 'success';
  const lines = [];

  if (!hasSuccessPayment) {
    return;
  }

  if (paymentReference) {
    lines.push(`Reference: ${paymentReference}`);
  }

  if (order.paymentSummary?.lastPaymentAt) {
    lines.push(`Last payment recorded: ${formatDate(order.paymentSummary.lastPaymentAt)}`);
  }

  if (!lines.length) {
    lines.push('Payment received successfully.');
  }

  const height = 24 + lines.length * 14;
  ensureSpace(doc, height + 12);

  doc.rect(MARGIN, doc.y, doc.page.width - MARGIN * 2, height).fill(COLORS.successBg);
  doc
    .font('Helvetica-Bold')
    .fontSize(10)
    .fillColor(COLORS.successText)
    .text('PAYMENT CONFIRMED', MARGIN + 12, doc.y + 10);

  let lineY = doc.y + 26;
  lines.forEach((line) => {
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(COLORS.successText)
      .text(line, MARGIN + 12, lineY);
    lineY += 14;
  });

  doc.y += height + 12;
}

function drawFooter(doc) {
  ensureSpace(doc, FOOTER_HEIGHT);

  drawSectionDivider(doc);
  doc.y += 12;

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(COLORS.primary)
    .text('Thank you for shopping with ShopNear.', MARGIN, doc.y, {
      width: doc.page.width - MARGIN * 2,
      align: 'center',
    });

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(COLORS.secondary)
    .text(
      'This is a computer-generated invoice and does not require a signature.',
      MARGIN,
      doc.y + 18,
      {
        width: doc.page.width - MARGIN * 2,
        align: 'center',
      }
    );
}

function ensureSpace(doc, heightNeeded, onAddPage) {
  const limit = doc.page.height - MARGIN - FOOTER_HEIGHT;
  if (doc.y + heightNeeded <= limit) {
    return;
  }

  doc.addPage();
  doc.y = MARGIN;

  if (typeof onAddPage === 'function') {
    onAddPage();
  }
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
