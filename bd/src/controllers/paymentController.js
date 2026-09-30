import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import PaymentService from '../services/paymentService.js';
import crypto from 'crypto';

export const verifyPayment = catchAsync(async (req, res, next) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return next(new AppError('Please provide all payment details', 400));
  }

  const payment = await PaymentService.verifyPayment(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    req.user.id
  );

  res.status(200).json({
    status: 'success',
    message: 'Payment verified successfully',
    data: { payment },
  });
});

export const abandonPayment = catchAsync(async (req, res) => {
  const { orderId, reason } = req.body;

  if (!orderId) {
    throw new AppError('Please provide the order ID', 400);
  }

  const order = await PaymentService.abandonPendingCheckout(
    orderId,
    req.user.id,
    reason || 'Checkout closed before payment confirmation'
  );

  res.status(200).json({
    status: 'success',
    message: 'Pending checkout closed successfully',
    data: { order },
  });
});

export const handleWebhook = catchAsync(async (req, res, next) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return next(new AppError('Webhook is not configured', 503));
  }

  // Verify webhook signature over the raw bytes Razorpay signed (captured in app.js).
  // Re-stringifying req.body is not equivalent: sanitizers rewrite it first.
  const shasum = crypto.createHmac('sha256', webhookSecret);
  shasum.update(req.rawBody || JSON.stringify(req.body));
  const digest = shasum.digest('hex');

  // Constant-time comparison to avoid leaking the signature via response timing.
  const provided = req.headers['x-razorpay-signature'] || '';
  const digestBuf = Buffer.from(digest);
  const providedBuf = Buffer.from(provided);
  const signatureValid =
    digestBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(digestBuf, providedBuf);

  if (!signatureValid) {
    return next(new AppError('Invalid webhook signature', 400));
  }

  // Hand over the whole event body: payment/refund entities sit at
  // body.payload.<entity>.entity, and Route events carry account_id at the top level.
  const { event } = req.body;

  await PaymentService.handleWebhook(event, req.body);

  res.status(200).json({ status: 'ok' });
});

export const getPayment = catchAsync(async (req, res, next) => {
  const payment = await PaymentService.getPaymentById(req.params.id, {
    userId: req.user.id,
    role: req.user.role,
  });

  res.status(200).json({
    status: 'success',
    data: { payment },
  });
});

export const getMyPayments = catchAsync(async (req, res, next) => {
  const result = await PaymentService.getUserPayments(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getPaymentStatistics = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { period } = req.query;
  
  const statistics = await PaymentService.getPaymentStatistics(shopId, period);

  res.status(200).json({
    status: 'success',
    data: { statistics },
  });
});

export const processRefund = catchAsync(async (req, res, next) => {
  const { paymentId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return next(new AppError('Please provide refund reason', 400));
  }
  
  const payment = await PaymentService.processRefund(
    paymentId,
    req.user.id,
    reason
  );

  // processRefund only updates our ledger — send the money back through Razorpay.
  setImmediate(() => {
    PaymentService.issueGatewayRefund(payment._id).catch((error) =>
      console.error('[PaymentController] Gateway refund error:', error.message)
    );
  });

  res.status(200).json({
    status: 'success',
    message: 'Refund initiated successfully',
    data: { payment },
  });
});
