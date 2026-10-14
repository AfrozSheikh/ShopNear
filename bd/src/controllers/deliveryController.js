import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import DeliveryService from '../services/deliveryService.js';

export const getOrders = catchAsync(async (req, res) => {
  const result = await DeliveryService.listOrders(req.query);

  res.status(200).json({
    status: 'success',
    data: {
      ...result,
      // The console renders its action buttons from this rather than
      // reimplementing the transition rules in the browser.
      orders: result.orders.map((order) => ({
        ...order,
        allowedTransitions: DeliveryService.allowedTransitionsFor(order),
      })),
    },
  });
});

export const getStats = catchAsync(async (req, res) => {
  const stats = await DeliveryService.getStats();

  res.status(200).json({
    status: 'success',
    data: { stats },
  });
});

export const getOrder = catchAsync(async (req, res) => {
  const order = await DeliveryService.getOrder(req.params.orderId);

  res.status(200).json({
    status: 'success',
    data: {
      order: {
        ...order,
        allowedTransitions: DeliveryService.allowedTransitionsFor(order),
      },
    },
  });
});

export const updateOrderStatus = catchAsync(async (req, res, next) => {
  const { status } = req.body;

  if (!status) {
    return next(new AppError('A status is required', 400));
  }

  const order = await DeliveryService.updateOrderStatus(
    req.params.orderId,
    req.user.id,
    status
  );

  res.status(200).json({
    status: 'success',
    message: `Order moved to ${status.replace(/_/g, ' ')}`,
    data: {
      order: {
        ...order,
        allowedTransitions: DeliveryService.allowedTransitionsFor(order),
      },
    },
  });
});

export const getPublicOrder = catchAsync(async (req, res) => {
  const order = await DeliveryService.getOrderByDeliveryToken(req.params.token);

  res.status(200).json({
    status: 'success',
    data: { order },
  });
});

export const verifyPublicDeliveryOtp = catchAsync(async (req, res, next) => {
  const { otp } = req.body;

  if (!otp) {
    return next(new AppError('OTP is required to verify delivery', 400));
  }

  const order = await DeliveryService.verifyDeliveryOtpByToken(req.params.token, otp);

  res.status(200).json({
    status: 'success',
    message: 'Delivery verified and completed successfully',
    data: { order },
  });
});

