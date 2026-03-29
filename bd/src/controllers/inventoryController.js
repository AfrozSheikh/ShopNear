import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import InventoryService from '../services/inventoryService.js';

export const getInventory = catchAsync(async (req, res, next) => {
  const { shopId, productId } = req.params;
  
  const inventory = await InventoryService.getInventory(shopId, productId);

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const getShopInventory = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  
  const result = await InventoryService.getShopInventory(shopId, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const updateInventory = catchAsync(async (req, res, next) => {
  const { shopId, productId } = req.params;
  const { quantity, adjustmentType = 'set', reason } = req.body;

  if (quantity === undefined || isNaN(parseInt(quantity)) || parseInt(quantity) < 0) {
    return next(new AppError('Please provide a valid non-negative quantity', 400));
  }

  const validTypes = ['set', 'add', 'remove'];
  if (!validTypes.includes(adjustmentType)) {
    return next(new AppError('adjustmentType must be set, add, or remove', 400));
  }

  const inventory = await InventoryService.updateInventory(
    shopId,
    productId,
    req.user.id,
    parseInt(quantity),
    adjustmentType,
    reason || null
  );

  res.status(200).json({
    status: 'success',
    message: 'Inventory updated successfully',
    data: { inventory },
  });
});

export const bulkUpdateInventory = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { updates } = req.body;

  if (!updates || !Array.isArray(updates)) {
    return next(new AppError('Please provide an array of updates', 400));
  }

  const results = await InventoryService.bulkUpdateInventory(
    shopId,
    req.user.id,
    updates
  );

  res.status(200).json({
    status: 'success',
    message: 'Bulk inventory update completed',
    data: results,
  });
});

export const getLowStockAlerts = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  
  const alerts = await InventoryService.getLowStockAlerts(shopId);

  res.status(200).json({
    status: 'success',
    data: { alerts },
  });
});

export const getInventoryValue = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  
  const value = await InventoryService.getInventoryValue(shopId);

  res.status(200).json({
    status: 'success',
    data: { value },
  });
});

export const setLowStockThreshold = catchAsync(async (req, res, next) => {
  const { shopId, productId } = req.params;
  const { threshold } = req.body;

  if (!threshold || threshold < 0) {
    return next(new AppError('Please provide a valid threshold', 400));
  }

  const inventory = await InventoryService.setLowStockThreshold(
    shopId,
    productId,
    req.user.id,
    parseInt(threshold)
  );

  res.status(200).json({
    status: 'success',
    message: 'Low stock threshold updated',
    data: { inventory },
  });
});

export const transferInventory = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const { fromProductId, toProductId, quantity } = req.body;

  if (!fromProductId || !toProductId || !quantity || quantity <= 0) {
    return next(new AppError('Please provide valid transfer details', 400));
  }

  const result = await InventoryService.transferInventory(
    fromProductId,
    toProductId,
    shopId,
    req.user.id,
    parseInt(quantity)
  );

  res.status(200).json({
    status: 'success',
    message: 'Inventory transferred successfully',
    data: result,
  });
});