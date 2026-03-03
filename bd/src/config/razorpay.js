import Razorpay from 'razorpay';
import dotenv from 'dotenv';

dotenv.config();

const razorpayInstance = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  : null;

if (!razorpayInstance) {
  console.warn('⚠️ Razorpay keys not found in environment variables. Payment functionality will be disabled.');
}

export const createRazorpayOrder = async (amount, currency = 'INR') => {
  try {
    if (!razorpayInstance) {
      throw new Error('Razorpay is not configured (missing env variables)');
    }
    const options = {
      amount: amount * 100, // Razorpay expects amount in paise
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
  const crypto = require('crypto');
  const body = orderId + '|' + paymentId;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body.toString())
    .digest('hex');

  return expectedSignature === signature;
};

export default razorpayInstance;