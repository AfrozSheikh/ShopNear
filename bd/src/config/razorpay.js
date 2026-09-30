import Razorpay from 'razorpay';
import dotenv from 'dotenv';
import crypto from 'crypto';
import axios from 'axios';

dotenv.config();

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v2';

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

export const createRazorpayOrder = async (amount, currency = 'INR', extra = {}) => {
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

    // Razorpay Route: when the paying shop has an activated linked account, we pass
    // a `transfers` array so the captured money is split straight to the shopkeeper's
    // bank account instead of settling to the single platform account. Omitting it
    // keeps the legacy single-account behaviour untouched.
    if (Array.isArray(extra.transfers) && extra.transfers.length > 0) {
      options.transfers = extra.transfers;
    }

    const order = await razorpayInstance.orders.create(options);
    return order;
  } catch (error) {
    // The SDK rejects with { statusCode, error: { description } }, not an Error.
    const reason = error?.error?.description || error?.message || 'Unknown error';
    throw new Error(`Razorpay order creation failed: ${reason}`);
  }
};

/* -------------------------------------------------------------------------- */
/*                          Razorpay Route (marketplace)                      */
/* -------------------------------------------------------------------------- */
/*
 * These wrap the Route account/stakeholder/product/transfer APIs used to onboard
 * each shopkeeper as a "linked account" under the platform account, so a customer
 * payment settles directly to the shop's own bank account. Every call reuses the
 * SAME key pair as the rest of the integration — Route needs no separate key, only
 * that Route is enabled on the platform account in the Razorpay dashboard.
 */

const assertConfigured = () => {
  if (!razorpayInstance) {
    throw new Error('Razorpay is not configured (missing env variables)');
  }
};

// Create a linked account (the shopkeeper) — POST /v2/accounts.
export const createLinkedAccount = async (payload) => {
  assertConfigured();
  return razorpayInstance.accounts.create(payload);
};

// Fetch a linked account's current state — GET /v2/accounts/:id.
export const fetchLinkedAccount = async (accountId) => {
  assertConfigured();
  return razorpayInstance.accounts.fetch(accountId);
};

// Create the stakeholder (owner/signatory) on a linked account.
export const createStakeholder = async (accountId, payload) => {
  assertConfigured();
  return razorpayInstance.stakeholders.create(accountId, payload);
};

// Request the "route" product configuration on a linked account.
export const requestRouteProduct = async (accountId, tncAccepted = true) => {
  assertConfigured();
  return razorpayInstance.products.requestProductConfiguration(accountId, {
    product_name: 'route',
    tnc_accepted: tncAccepted,
  });
};

// Fetch a product configuration (to read the latest activation_status/requirements).
export const fetchRouteProduct = async (accountId, productId) => {
  assertConfigured();
  return razorpayInstance.products.fetch(accountId, productId);
};

// Update the product configuration — used to submit the settlement bank account.
export const updateRouteProduct = async (accountId, productId, payload) => {
  assertConfigured();
  return razorpayInstance.products.edit(accountId, productId, payload);
};

// Upload a document to a Route document endpoint. Done with a direct multipart call
// (not the SDK) because the SDK forwards a bare Buffer with no filename, which
// Razorpay's document API rejects. Node's global FormData/Blob (Node >= 20) let
// axios set the boundary and filename correctly.
const uploadRouteDocument = async (url, { buffer, fileName, mimeType, documentType }) => {
  assertConfigured();
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mimeType || 'application/octet-stream' }), fileName);
  form.append('document_type', documentType);

  const { data } = await axios.post(url, form, {
    auth: {
      username: process.env.RAZORPAY_KEY_ID,
      password: process.env.RAZORPAY_KEY_SECRET,
    },
  });
  return data;
};

// Upload a KYC document against the linked account.
export const uploadLinkedAccountDocument = async (accountId, doc) =>
  uploadRouteDocument(`${RAZORPAY_API_BASE}/accounts/${accountId}/documents`, doc);

// Upload a KYC document against a stakeholder (e.g. owner PAN / address proof).
export const uploadStakeholderDocument = async (accountId, stakeholderId, doc) =>
  uploadRouteDocument(
    `${RAZORPAY_API_BASE}/accounts/${accountId}/stakeholders/${stakeholderId}/documents`,
    doc
  );

// List the transfers created from a captured payment (so we can record their ids).
export const fetchPaymentTransfers = async (paymentId) => {
  assertConfigured();
  const result = await razorpayInstance.transfers.all({ payment_id: paymentId });
  return result?.items || [];
};

// List the transfers attached to an order (GET /orders/:id?expand[]=transfers).
// Order transfers are created asynchronously after capture, so this is the second
// place to look when the payment's own transfer list is still empty.
export const fetchOrderTransfers = async (orderId) => {
  assertConfigured();
  const order = await razorpayInstance.orders.fetchTransferOrder(orderId);
  const transfers = order?.transfers;
  if (Array.isArray(transfers)) return transfers;
  return transfers?.items || [];
};

// Refund a captured payment back to the customer (POST /payments/:id/refund).
// With reverseAll, Razorpay first recovers the amount from every Linked Account the
// payment was transferred to, then refunds — so a routed payment is refunded
// without the platform funding it. `amountPaise` is required by the API.
export const refundRazorpayPayment = async (paymentId, amountPaise, { reverseAll = false, notes } = {}) => {
  assertConfigured();
  return razorpayInstance.payments.refund(paymentId, {
    amount: Math.round(amountPaise),
    ...(reverseAll ? { reverse_all: true } : {}),
    ...(notes ? { notes } : {}),
  });
};

// Release a held transfer so Razorpay settles it to the shopkeeper — PATCH transfer.
export const releaseTransfer = async (transferId) => {
  assertConfigured();
  return razorpayInstance.transfers.edit(transferId, { on_hold: false });
};

// Reverse a transfer, pulling the money back from the shopkeeper's linked account to
// the platform (used when an order is rejected/cancelled and must be refunded).
export const reverseTransfer = async (transferId, amount = null) => {
  assertConfigured();
  const payload = amount ? { amount: Math.round(amount) } : {};
  return razorpayInstance.transfers.reverse(transferId, payload);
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