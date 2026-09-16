/**
 * Renders every email template to tmp/email-preview/ with realistic sample
 * data, without sending anything or touching the database.
 *
 * Usage:
 *   node scripts/previewEmails.js            # write HTML files
 *   node scripts/previewEmails.js --send me@example.com
 *
 * Open the generated files in a browser to check layout, or use --send to put
 * the real thing in a real inbox — which is the only way to catch what Gmail
 * strips.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'tmp', 'email-preview');

const sendIndex = process.argv.indexOf('--send');
const sendTo = sendIndex !== -1 ? process.argv[sendIndex + 1] : null;

const sampleOrder = {
  _id: '65f1a2b3c4d5e6f7a8b9c0d1',
  orderNumber: 'ORD-K3M9XQ7P2B',
  createdAt: new Date(),
  fulfillmentType: 'delivery',
  paymentMethod: 'razorpay',
  paymentStatus: 'success',
  subtotal: 1284.5,
  taxTotal: 64.23,
  deliveryCharge: 40,
  discountAmount: 50,
  totalAmount: 1338.73,
  items: [
    { name: 'Aashirvaad Whole Wheat Atta', unit: '5 kg', quantity: 2, price: 285, totalPrice: 570 },
    { name: 'Amul Gold Milk', unit: '1 L', quantity: 3, price: 68, totalPrice: 204 },
    { name: 'Tata Salt & Spices Combo', unit: '1 pack', quantity: 1, price: 510.5, totalPrice: 510.5 },
  ],
  customer: {
    _id: 'cust1',
    fullName: 'Nachiket Shinde',
    email: 'nachiketshinde2004@gmail.com',
    phone: '+91 98765 43210',
  },
  shop: {
    _id: '65f1a2b3c4d5e6f7a8b9c0ff',
    name: 'Shree Ganesh Supermarket',
    email: 'shop@example.com',
    contactNumber: '+91 91234 56780',
    address: { fullAddress: 'Shop 14, Laxmi Road, Shivajinagar, Pune, Maharashtra 411005' },
    owner: { fullName: 'Ramesh Patil', email: 'owner@example.com' },
  },
  deliveryDetails: {
    address: { fullAddress: 'Flat 302, Sunrise Residency, Baner Road, Pune, Maharashtra 411045' },
    contactNumber: '+91 98765 43210',
    instructions: 'Ring the bell twice. Leave with the security guard if nobody answers.',
  },
};

const pendingOrder = {
  ...sampleOrder,
  paymentStatus: 'pending',
  orderNumber: 'ORD-P7N2VL4K9D',
};

const codOrder = {
  ...sampleOrder,
  paymentMethod: 'cash',
  paymentStatus: 'pending',
  orderNumber: 'ORD-C4X8HT1M6R',
};

const run = async () => {
  const { default: EmailService, htmlToText } = await import('../src/services/emailService.js');

  // Capture what sendEmail would have sent instead of opening a connection.
  // The text/plain part is derived inside sendEmail, so the stub has to run the
  // same derivation or the preview would not exercise it at all.
  const captured = [];
  const realSend = EmailService.sendEmail.bind(EmailService);
  EmailService.sendEmail = async (options) => {
    captured.push({ ...options, text: options.text || htmlToText(options.html) });
    return { accepted: [options.to], rejected: [], response: 'captured' };
  };

  const cases = [
    ['01-verify-email', () => EmailService.sendOTPEmail('user@example.com', '481920')],
    ['02-password-reset', () => EmailService.sendPasswordResetOTPEmail('user@example.com', '735164')],
    ['03-welcome', () => EmailService.sendWelcomeEmail('user@example.com', 'Nachiket Shinde')],
    ['04-password-changed', () => EmailService.sendPasswordChangeConfirmation('user@example.com')],
    ['05-order-placed-cod', () => EmailService.sendOrderPlacedEmail('user@example.com', codOrder)],
    ['06-order-placed-online-pending', () => EmailService.sendOrderPlacedEmail('user@example.com', pendingOrder)],
    ['07-order-confirmed', () => EmailService.sendOrderConfirmationEmail('user@example.com', sampleOrder)],
    ['08-shop-new-order', () => EmailService.sendShopOrderNotificationEmail('shop@example.com', codOrder, { confirmed: false })],
    ['09-shop-paid-order', () => EmailService.sendShopOrderNotificationEmail('shop@example.com', sampleOrder, { confirmed: true })],
    ['10-platform-alert', () => EmailService.sendPlatformOrderAlertEmail(sampleOrder, { confirmed: false })],
    ['11-invoice', () => EmailService.sendInvoiceEmail('user@example.com', sampleOrder, Buffer.from('%PDF-1.4 fake'), 'invoice-sample.pdf')],
  ];

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const problems = [];

  for (const [name, fn] of cases) {
    captured.length = 0;
    await fn();
    const mail = captured[0];

    fs.writeFileSync(path.join(OUT_DIR, `${name}.html`), mail.html, 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, `${name}.txt`), mail.text, 'utf8');

    // These are the failure modes that survive a casual look at the markup.
    if (/display\s*:\s*flex/i.test(mail.html)) {
      problems.push(`${name}: uses display:flex, which Gmail strips`);
    }
    if (/undefined|\[object Object\]|NaN/.test(mail.html)) {
      problems.push(`${name}: rendered a placeholder value (undefined/NaN/[object Object])`);
    }
    if (!mail.text || mail.text.length < 40) {
      problems.push(`${name}: plain-text alternative is empty or too short`);
    }
    if (!/<title>/.test(mail.html)) {
      problems.push(`${name}: no <title>`);
    }
    // A localhost link is dead for everyone who receives the mail, and it is
    // the kind of thing that only shows up once it is already in an inbox.
    const badLinks = (mail.html.match(/href="[^"]*"/g) || []).filter((href) =>
      /localhost|127\.0\.0\.1|0\.0\.0\.0|undefined|\/\/\//.test(href)
    );
    if (badLinks.length) {
      problems.push(`${name}: unreachable link(s) ${badLinks.join(', ')}`);
    }

    const subjectLen = mail.subject.length;
    const flag = subjectLen > 78 ? '  <-- subject over 78 chars, will truncate' : '';
    console.log(`${name.padEnd(32)} ${String(subjectLen).padStart(3)}ch  ${mail.subject}${flag}`);
  }

  EmailService.sendEmail = realSend;

  console.log(`\nWrote ${cases.length} previews to ${OUT_DIR}`);

  if (problems.length) {
    console.log('\nPROBLEMS:');
    problems.forEach((p) => console.log(`  - ${p}`));
    process.exitCode = 1;
  } else {
    console.log('No rendering problems detected.');
  }

  if (sendTo) {
    console.log(`\nSending all ${cases.length} templates to ${sendTo} ...`);
    for (const [name, fn] of cases) {
      captured.length = 0;
      const patched = EmailService.sendEmail;
      EmailService.sendEmail = async (options) => realSend({ ...options, to: sendTo });
      try {
        await fn();
        console.log(`  sent ${name}`);
      } catch (error) {
        console.log(`  FAILED ${name}: ${error.message}`);
      }
      EmailService.sendEmail = patched;
    }
    process.exit(0);
  }
};

run().catch((error) => {
  console.error('Preview failed:', error);
  process.exit(1);
});
