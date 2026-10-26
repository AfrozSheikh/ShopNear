import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import OrderService from '../services/orderService.js';
import { sanitizeObject } from '../utils/validators.js';

export const createOrder = catchAsync(async (req, res, next) => {
  const orderData = sanitizeObject(req.body);
  
  const result = await OrderService.createOrder(req.user.id, orderData);

  res.status(201).json({
    status: 'success',
    message: 'Order created successfully',
    data: result,
  });
});

// Checkout preview: what the order would cost and whether the shop takes it now.
export const quoteOrder = catchAsync(async (req, res, next) => {
  const quote = await OrderService.quoteOrder(req.user.id, sanitizeObject(req.body));

  res.status(200).json({
    status: 'success',
    data: { quote },
  });
});

export const getMyOrders = catchAsync(async (req, res, next) => {
  const result = await OrderService.getCustomerOrders(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getShopOrders = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  
  const result = await OrderService.getShopOrders(shopId, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getOrder = catchAsync(async (req, res, next) => {
  const order = await OrderService.getOrderById(
    req.params.id,
    req.user.id,
    req.user.role
  );

  res.status(200).json({
    status: 'success',
    data: { order },
  });
});

export const acceptOrder = catchAsync(async (req, res, next) => {
  const { orderId, shopId } = req.params;
  
  const order = await OrderService.acceptOrder(orderId, shopId, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Order accepted successfully',
    data: { order },
  });
});

export const rejectOrder = catchAsync(async (req, res, next) => {
  const { orderId, shopId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return next(new AppError('Please provide rejection reason', 400));
  }
  
  const order = await OrderService.rejectOrder(orderId, shopId, req.user.id, reason);

  res.status(200).json({
    status: 'success',
    message: 'Order rejected',
    data: { order },
  });
});

export const completeOrder = catchAsync(async (req, res, next) => {
  const { orderId, shopId } = req.params;
  
  const order = await OrderService.completeOrder(orderId, shopId, req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Order completed successfully',
    data: { order },
  });
});

export const cancelOrder = catchAsync(async (req, res, next) => {
  const { orderId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return next(new AppError('Please provide cancellation reason', 400));
  }
  
  const order = await OrderService.cancelOrder(orderId, req.user.id, reason);

  res.status(200).json({
    status: 'success',
    message: 'Order cancelled successfully',
    data: { order },
  });
});

export const getOrderStatistics = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { period } = req.query;
  
  const statistics = await OrderService.getOrderStatistics(shopId, period);

  res.status(200).json({
    status: 'success',
    data: { statistics },
  });
});

export const rateOrder = catchAsync(async (req, res, next) => {
  const { orderId } = req.params;
  const { rating, review } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return next(new AppError('Please provide a valid rating between 1 and 5', 400));
  }
  
  const order = await OrderService.rateOrder(orderId, req.user.id, rating, review);

  res.status(200).json({
    status: 'success',
    message: 'Order rated successfully',
    data: { order },
  });
});

export const updateFulfillmentStatus = catchAsync(async (req, res, next) => {
  const { orderId, shopId } = req.params;
  const { status } = req.body;

  if (!status) {
    return next(new AppError('Please provide the new status', 400));
  }

  const order = await OrderService.updateFulfillmentStatus(orderId, shopId, req.user.id, status);

  res.status(200).json({
    status: 'success',
    message: `Order status updated to '${status}'`,
    data: { order },
  });
});

export const setDeliveryEstimate = catchAsync(async (req, res) => {
  const { orderId, shopId } = req.params;
  // Only these two fields are read; anything else in the body is ignored.
  const { estimatedMinutes, expectedAt } = req.body;

  const order = await OrderService.setDeliveryEstimate(orderId, shopId, req.user.id, {
    estimatedMinutes,
    expectedAt,
  });

  res.status(200).json({
    status: 'success',
    message: 'Delivery time updated',
    data: { order },
  });
});

export const recordOrderPayment = catchAsync(async (req, res, next) => {
  const { orderId, shopId } = req.params;
  const result = await OrderService.recordManualPayment(orderId, shopId, req.user.id, req.body);

  res.status(201).json({
    status: 'success',
    message: 'Payment recorded successfully',
    data: result,
  });
});
