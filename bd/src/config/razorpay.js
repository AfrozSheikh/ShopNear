import Razorpay from 'razorpay';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const razorpayInstance = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

if (!razorpayInstance) {
  console.warn('⚠️ Razorpay keys not found in environment variables. Payment functionality will be disabled.');
} else if (process.env.RAZORPAY_KEY_ID.startsWith('rzp_live_')) {
  // Live mode moves real money. Say so at boot so nobody discovers it from a
  // customer's bank statement — and so a live/test key mix-up is obvious in the logs.
  console.warn(`⚠️ Razorpay is in LIVE mode (${process.env.RAZORPAY_KEY_ID}). Real payments will be captured.`);
}

export const isRazorpayConfigured = () => Boolean(razorpayInstance);

export const createRazorpayOrder = async (amount, currency = 'INR') => {
  try {
    if (!razorpayInstance) {
      throw new Error('Razorpay is not configured (missing env variables)');
    }
    const options = {
      // Razorpay expects paise as an integer. Order totals carry float error from
      // percentage tax (₹1.00 at 12% -> 112.00000000000001 paise), and sub-paise
      // fractions are possible outright (₹1.05 at 5% -> 110.25 paise), so round.
      amount: Math.round(amount * 100),
      currency,
      receipt: `receipt_${Date.now()}`,
      payment_capture: 1,
    };

    const order = await razorpayInstance.orders.create(options);
    return order;
  } catch (error) {
    throw new Error(`Razorpay order creation failed: ${error.message}`);
  }
};

export const verifyRazorpayPayment = (orderId, paymentId, signature) => {
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body.toString())
    .digest('hex');

  // Constant-time comparison, matching the webhook handler — a plain === leaks the
  // expected signature through response timing.
  const expectedBuf = Buffer.from(expectedSignature);
  const providedBuf = Buffer.from(signature || '');

  return (
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf)
  );
};

/**
 * Ask Razorpay what actually happened to an order.
 *
 * This is the recovery path for payments the browser never confirmed (tab closed,
 * network drop) — the webhook would normally cover it, but it needs a configured
 * webhook secret. Polling the API needs nothing beyond the keys we already have.
 */
export const fetchRazorpayOrderPayments = async (razorpayOrderId) => {
  if (!razorpayInstance) {
    throw new Error('Razorpay is not configured (missing env variables)');
  }

  const result = await razorpayInstance.orders.fetchPayments(razorpayOrderId);
  return result?.items || [];
};

export default razorpayInstance;