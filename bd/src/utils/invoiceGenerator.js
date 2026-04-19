import PDFDocument from 'pdfkit';

/**
 * Generates a professional PDF invoice for a ShopNear order.
 * @param {Object} order - Fully populated order document
 * @returns {Promise<{ buffer: Buffer, filename: string }>}
 */
export async function generateInvoicePDF(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const filename = `invoice-${order.orderNumber}.pdf`;
        resolve({ buffer, filename });
      });
      doc.on('error', reject);

      // ─── Color Palette ───────────────────────────────────────────────────────
      const PRIMARY   = '#4F46E5'; // indigo-600
      const SECONDARY = '#6B7280'; // gray-500
      const LIGHT_BG  = '#F9FAFB'; // gray-50
      const DARK_TEXT = '#111827'; // gray-900
      const BORDER    = '#E5E7EB'; // gray-200
      const SUCCESS   = '#059669'; // emerald-600

      const pageWidth = doc.page.width - 100; // 50px margin on each side

      // ─── HEADER BANNER ───────────────────────────────────────────────────────
      doc.rect(0, 0, doc.page.width, 120).fill(PRIMARY);

      // Brand name
      doc
        .font('Helvetica-Bold')
        .fontSize(28)
        .fillColor('#FFFFFF')
        .text('ShopNear', 50, 35);

      // Tagline
      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('rgba(255,255,255,0.8)')
        .text('Your Local Commerce Partner', 50, 68);

      // TAX INVOICE label - right aligned
      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#FFFFFF')
        .text('TAX INVOICE', 0, 42, { align: 'right', width: doc.page.width - 50 });

      doc.fillColor(DARK_TEXT);
      doc.moveDown(0);
      doc.y = 140;

      // ─── INVOICE META + BILL TO (two-column layout) ───────────────────────────
      const col1X = 50;
      const col2X = 320;
      const metaY = 145;

      // Left column — Bill To
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(SECONDARY)
        .text('BILL TO', col1X, metaY);

      const customer = order.customer || {};
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor(DARK_TEXT)
        .text(customer.fullName || 'Customer', col1X, metaY + 14);

      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor(SECONDARY)
        .text(customer.email || '', col1X, metaY + 30)
        .text(customer.phone || '', col1X, metaY + 44);

      if (order.deliveryDetails?.address?.fullAddress) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(SECONDARY)
          .text(order.deliveryDetails.address.fullAddress, col1X, metaY + 58, {
            width: 220,
            lineGap: 2,
          });
      }

      // Right column — Invoice details
      const invoiceNumber = order.invoice?.number || `INV-${order.orderNumber}`;
      const invoiceDate   = order.invoice?.generatedAt || order.updatedAt || new Date();
      const orderDate     = order.createdAt ? new Date(order.createdAt) : new Date();

      const paymentMethodLabel =
        order.paymentMethod === 'razorpay'
          ? 'Online (Razorpay)'
          : order.paymentMethod === 'pay_later'
            ? 'Pay Later (Shop Credit)'
            : 'Cash';

      const metaRows = [
        ['Invoice Number',   invoiceNumber],
        ['Invoice Date',     formatDate(invoiceDate)],
        ['Order Number',     `#${order.orderNumber}`],
        ['Order Date',       formatDate(orderDate)],
        ['Payment Method',   paymentMethodLabel],
        ['Payment Status',   (order.paymentStatus || 'pending').toUpperCase()],
      ];

      let rowY = metaY;
      metaRows.forEach(([label, value]) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(SECONDARY)
          .text(label, col2X, rowY, { width: 130 });
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(DARK_TEXT)
          .text(String(value), col2X + 135, rowY, { width: 160 });
        rowY += 16;
      });

      // ─── FROM SHOP ─────────────────────────────────────────────────────────
      const shop = order.shop || {};
      const soldByY = rowY + 6;
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(SECONDARY)
        .text('SOLD BY', col2X, soldByY);
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor(DARK_TEXT)
        .text(shop.name || 'Shop', col2X, soldByY + 14);
      if (shop.address?.fullAddress || shop.address?.street) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(SECONDARY)
          .text(
            shop.address?.fullAddress || `${shop.address?.street || ''}, ${shop.address?.city || ''}`,
            col2X,
            soldByY + 28,
            { width: 220 }
          );
      }
      if (shop.contactNumber) {
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(SECONDARY)
          .text(`Tel: ${shop.contactNumber}`, col2X, soldByY + 42);
      }

      // ─── DIVIDER ─────────────────────────────────────────────────────────────
      doc.y = Math.max(doc.y, soldByY + 60) + 10;
      doc
        .moveTo(50, doc.y)
        .lineTo(50 + pageWidth, doc.y)
        .strokeColor(BORDER)
        .lineWidth(1)
        .stroke();

      doc.y += 16;

      // ─── ITEMS TABLE HEADER ───────────────────────────────────────────────────
      const tableTop = doc.y;
      const colWidths = { item: 210, qty: 50, price: 80, tax: 70, total: 90 };
      const colX = {
        item:  50,
        qty:   260,
        price: 310,
        tax:   390,
        total: 460,
      };

      // Header background
      doc.rect(50, tableTop, pageWidth, 24).fill(PRIMARY);

      const headers = [
        { text: 'Item',       x: colX.item,  align: 'left' },
        { text: 'Qty',        x: colX.qty,   align: 'center' },
        { text: 'Unit Price', x: colX.price, align: 'right' },
        { text: 'Tax',        x: colX.tax,   align: 'right' },
        { text: 'Total',      x: colX.total, align: 'right' },
      ];

      headers.forEach(({ text, x, align }) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#FFFFFF')
          .text(text, x, tableTop + 7, {
            width: align === 'right' ? 80 : 200,
            align,
          });
      });

      // ─── ITEMS ROWS ───────────────────────────────────────────────────────────
      let rowYItems = tableTop + 28;
      const items = order.items || [];

      items.forEach((item, idx) => {
        // Alternating row background
        if (idx % 2 === 0) {
          doc.rect(50, rowYItems - 4, pageWidth, 22).fill(LIGHT_BG);
        }

        const itemName = item.name || 'Product';
        const unitStr  = item.unit ? ` (${item.unit})` : '';

        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor(DARK_TEXT)
          .text(`${itemName}${unitStr}`, colX.item, rowYItems, { width: 200 })
          .text(String(item.quantity || 1), colX.qty, rowYItems, { width: 50, align: 'center' })
          .text(formatCurrency(item.price), colX.price, rowYItems, { width: 75, align: 'right' })
          .text(formatCurrency(item.taxAmount || 0), colX.tax, rowYItems, { width: 65, align: 'right' })
          .text(formatCurrency(item.totalPrice), colX.total, rowYItems, { width: 85, align: 'right' });

        rowYItems += 22;
      });

      // Bottom border of table
      doc
        .moveTo(50, rowYItems + 4)
        .lineTo(50 + pageWidth, rowYItems + 4)
        .strokeColor(BORDER)
        .lineWidth(1)
        .stroke();

      // ─── TOTALS SECTION ───────────────────────────────────────────────────────
      const totalsX    = 370;
      const totalsValX = 460;
      let totalsY      = rowYItems + 18;

      const totalRows = [
        { label: 'Subtotal',         value: order.subtotal || 0,        bold: false },
        { label: 'Delivery Charge',  value: order.deliveryCharge || 0,  bold: false },
        { label: 'Tax',              value: order.taxTotal || 0,        bold: false },
      ];

      if ((order.discountAmount || 0) > 0) {
        totalRows.push({ label: 'Discount', value: -(order.discountAmount), bold: false });
      }

      totalRows.forEach(({ label, value, bold }) => {
        doc
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(10)
          .fillColor(SECONDARY)
          .text(label, totalsX, totalsY, { width: 85, align: 'right' });
        doc
          .font(bold ? 'Helvetica-Bold' : 'Helvetica')
          .fontSize(10)
          .fillColor(DARK_TEXT)
          .text(formatCurrency(value), totalsValX, totalsY, { width: 90, align: 'right' });
        totalsY += 18;
      });

      // Grand total row
      doc.rect(totalsX - 10, totalsY - 4, 160, 28).fill(PRIMARY);
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#FFFFFF')
        .text('GRAND TOTAL', totalsX, totalsY + 4, { width: 85, align: 'right' });
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#FFFFFF')
        .text(formatCurrency(order.totalAmount || 0), totalsValX, totalsY + 4, { width: 90, align: 'right' });

      totalsY += 40;

      // ─── PAYMENT CONFIRMATION ─────────────────────────────────────────────────
      if (order.paymentStatus === 'success' && order.paymentDetails?.razorpayPaymentId) {
        doc.y = totalsY + 10;
        doc
          .rect(50, doc.y, pageWidth, 36)
          .fill('#D1FAE5'); // emerald-100

        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(SUCCESS)
          .text('✓  Payment Confirmed', 65, doc.y - 33);

        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor(SUCCESS)
          .text(
            `Transaction ID: ${order.paymentDetails.razorpayPaymentId}`,
            65,
            doc.y - 17
          );

        doc.y += 10;
      }

      // ─── FOOTER ──────────────────────────────────────────────────────────────
      const footerY = doc.page.height - 80;

      doc
        .moveTo(50, footerY)
        .lineTo(50 + pageWidth, footerY)
        .strokeColor(BORDER)
        .lineWidth(1)
        .stroke();

      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor(PRIMARY)
        .text('Thank you for shopping with ShopNear! 🛍️', 50, footerY + 12, {
          align: 'center',
          width: pageWidth,
        });

      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(SECONDARY)
        .text(
          'This is a computer-generated invoice and does not require a signature.',
          50,
          footerY + 30,
          { align: 'center', width: pageWidth }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toFixed(2)}`;
}

function formatDate(date) {
  if (!date) return 'N/A';
  const d = new Date(date);
  const day   = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-IN', { month: 'short' });
  const year  = d.getFullYear();
  return `${day} ${month} ${year}`;
}
