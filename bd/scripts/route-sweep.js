/**
 * Catch up Razorpay Route state that webhooks would normally keep current.
 *
 * Why this exists: RAZORPAY_WEBHOOK_SECRET may not be configured, and even when it
 * is, a webhook can be missed. Without webhooks nothing tells us when Razorpay
 * finishes creating a transfer, so a completed order's money could stay on hold.
 * This sweep:
 *   1. records transfers that are still unknown, and releases the held money of
 *      orders that have completed;
 *   2. re-syncs the activation status of shops still waiting on Razorpay's review;
 *   3. retries customer refunds that failed or never reached Razorpay.
 *
 * Usage:
 *   npm run route-sweep              # dry run, reports only
 *   npm run route-sweep -- --apply   # actually release / sync / refund
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const apply = process.argv.slice(2).includes('--apply');

const run = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';
  await mongoose.connect(mongoURI);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  // Register every model before touching the services (see reconcile-razorpay-orders.js).
  for (const model of [
    'User', 'Shop', 'Product', 'Order', 'Payment', 'Inventory',
    'Notification', 'AuditLog', 'CreditAccount', 'Service', 'Appointment',
  ]) {
    await import(`../src/models/${model}.js`);
  }

  const { default: Payment } = await import('../src/models/Payment.js');
  const { default: Shop } = await import('../src/models/Shop.js');
  const { default: RouteService } = await import('../src/services/routeService.js');
  const { default: PaymentService } = await import('../src/services/paymentService.js');
  const { isRazorpayConfigured } = await import('../src/config/razorpay.js');
  const { PAYMENT_METHODS, PAYMENT_STATUS, ROUTE_ACTIVATION_STATUS } = await import(
    '../src/config/constants.js'
  );

  if (!isRazorpayConfigured()) {
    console.error('Razorpay keys are missing from the environment — nothing to sweep against.');
    process.exit(1);
  }

  const pendingTransfers = await Payment.countDocuments({
    method: PAYMENT_METHODS.RAZORPAY,
    status: PAYMENT_STATUS.SUCCESS,
    'gatewayDetails.routeAccountId': { $exists: true, $ne: null },
    'gatewayDetails.routeTransferStatus': { $nin: ['released', 'reversed', 'failed'] },
  });
  const failedTransfers = await Payment.countDocuments({
    'gatewayDetails.routeTransferStatus': 'failed',
  });
  const shopsInReview = await Shop.find({
    'razorpayRoute.accountId': { $exists: true, $ne: null },
    'razorpayRoute.productId': { $exists: true, $ne: null },
    'razorpayRoute.activationStatus': { $ne: ROUTE_ACTIVATION_STATUS.ACTIVATED },
  });
  const unsentRefunds = await Payment.find({
    method: PAYMENT_METHODS.RAZORPAY,
    status: PAYMENT_STATUS.REFUNDED,
    'gatewayDetails.razorpayPaymentId': { $exists: true, $ne: null },
    'refundDetails.razorpayRefundId': { $exists: false },
  }).select('_id paymentNumber refundDetails.status');

  console.log(`\n${apply ? 'APPLY' : 'DRY RUN'}`);
  console.log(`  routed payments not yet released : ${pendingTransfers}`);
  console.log(`  transfers FAILED (need a person)  : ${failedTransfers}`);
  console.log(`  shops awaiting Razorpay review    : ${shopsInReview.length}`);
  console.log(`  refunds not yet sent to Razorpay  : ${unsentRefunds.length}\n`);

  if (!apply) {
    await mongoose.disconnect();
    return;
  }

  // 1) Transfers — sweep in batches until a pass makes no progress.
  let totalReleased = 0;
  for (let pass = 0; pass < 40; pass += 1) {
    const { checked, released } = await RouteService.sweepPendingTransfers({ limit: 50 });
    totalReleased += released;
    if (checked < 50 || released === 0) break;
  }
  console.log(`Released ${totalReleased} held transfer(s).`);

  // 2) Activation status.
  for (const shop of shopsInReview) {
    const before = shop.razorpayRoute.activationStatus;
    await RouteService.refreshStatus(shop);
    console.log(`  ${shop.name}: ${before} -> ${shop.razorpayRoute.activationStatus}`);
  }

  // 3) Refunds.
  for (const payment of unsentRefunds) {
    const result = await PaymentService.issueGatewayRefund(payment._id);
    console.log(`  refund ${payment.paymentNumber}: ${result?.refundDetails?.status || 'unknown'}`);
  }

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Route sweep failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
