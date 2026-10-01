/**
 * Reconcile online orders against Razorpay.
 *
 * Why this exists: an order is only marked paid by the browser's verify call after
 * checkout. If that never lands — tab closed, network drop, or the live/test key
 * mismatch that broke checkout on 2026-09-17 — the money is captured at the gateway
 * but our order stays at paymentStatus 'pending'. The shop owner then cannot accept
 * it. The webhook would normally catch this, but RAZORPAY_WEBHOOK_SECRET is not
 * configured, so we poll the orders API instead.
 *
 * Usage:
 *   npm run reconcile-razorpay                 # dry run, reports only
 *   npm run reconcile-razorpay -- --apply      # actually settle the orders
 *   npm run reconcile-razorpay -- --since=2026-09-17 --apply
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const sinceArg = args.find((arg) => arg.startsWith('--since='));

// Default window: the day the live Razorpay keys went in (commit b2eea1c).
const since = sinceArg ? new Date(sinceArg.split('=')[1]) : new Date('2026-09-17T00:00:00.000Z');

if (Number.isNaN(since.getTime())) {
  console.error('Invalid --since date. Use YYYY-MM-DD.');
  process.exit(1);
}

const run = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';
  await mongoose.connect(mongoURI);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  // Register every model before touching the services. Settling an order kicks off
  // confirmation email + invoice generation, both of which populate('customer') and
  // populate('shop') — those throw "Schema hasn't been registered" in a bare script
  // process, which silently swallows the customer's confirmation.
  for (const model of [
    'User', 'Shop', 'Product', 'Order', 'Payment', 'Inventory',
    'Notification', 'AuditLog', 'CreditAccount', 'Service', 'Appointment',
  ]) {
    await import(`../src/models/${model}.js`);
  }

  const { default: Order } = await import('../src/models/Order.js');
  const { default: PaymentService } = await import('../src/services/paymentService.js');
  const { isRazorpayConfigured } = await import('../src/config/razorpay.js');
  const { PAYMENT_METHODS, PAYMENT_STATUS } = await import('../src/config/constants.js');

  if (!isRazorpayConfigured()) {
    console.error('Razorpay keys are missing from the environment — nothing to reconcile against.');
    process.exit(1);
  }

  const candidates = await Order.find({
    paymentMethod: PAYMENT_METHODS.RAZORPAY,
    paymentStatus: { $ne: PAYMENT_STATUS.SUCCESS },
    createdAt: { $gte: since },
  }).sort({ createdAt: 1 });

  console.log(
    `\n${apply ? 'APPLY' : 'DRY RUN'} — ${candidates.length} unpaid online order(s) since ${since.toISOString().slice(0, 10)}\n`
  );

  if (!candidates.length) {
    await mongoose.disconnect();
    return;
  }

  const rows = [];
  let settled = 0;

  for (const order of candidates) {
    const before = `${order.status}/${order.paymentStatus}`;
    const razorpayOrderId = order.paymentDetails?.razorpayOrderId || '(none on order)';

    if (!apply) {
      // Report what the gateway thinks without writing anything.
      let verdict = 'no razorpay order id';
      if (order.paymentDetails?.razorpayOrderId) {
        try {
          const { fetchRazorpayOrderPayments } = await import('../src/config/razorpay.js');
          const payments = await fetchRazorpayOrderPayments(order.paymentDetails.razorpayOrderId);
          const captured = payments.find((entry) => entry.status === 'captured');
          verdict = captured ? `CAPTURED ${captured.id}` : `not captured (${payments.length} attempt(s))`;
          if (captured) settled += 1;
        } catch (error) {
          verdict = `lookup failed: ${error.message}`;
        }
      }
      rows.push({ order: order.orderNumber, before, razorpayOrderId, verdict });
      continue;
    }

    try {
      const ok = await PaymentService.reconcileRazorpayOrder(order);
      const fresh = await Order.findById(order._id).select('status paymentStatus').lean();
      rows.push({
        order: order.orderNumber,
        before,
        razorpayOrderId,
        verdict: ok ? `SETTLED -> ${fresh.status}/${fresh.paymentStatus}` : 'no captured payment',
      });
      if (ok) settled += 1;
    } catch (error) {
      rows.push({ order: order.orderNumber, before, razorpayOrderId, verdict: `ERROR: ${error.message}` });
    }
  }

  console.table(rows);
  console.log(
    apply
      ? `\n${settled} order(s) settled.\n`
      : `\n${settled} order(s) have a captured payment at Razorpay and would be settled. Re-run with --apply.\n`
  );

  await mongoose.disconnect();
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Reconciliation failed:', error);
    process.exit(1);
  });
