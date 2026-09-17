import catchAsync from '../../utils/catchAsync.js';
import shopInventoryV2Service from '../../services/inventory/shopInventoryV2Service.js';

export const listShopInventoryV2 = catchAsync(async (req, res) => {
  const result = await shopInventoryV2Service.listInventory(
    req.params.shopId,
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const createShopInventoryV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.createInventory(
    req.params.shopId,
    req.body,
    req.user
  );

  res.status(201).json({
    status: 'success',
    data: { inventory },
  });
});

export const getShopInventoryItemV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.getInventoryById(
    req.params.shopId,
    req.params.inventoryId
  );

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const updateShopInventoryV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.updateInventory(
    req.params.shopId,
    req.params.inventoryId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const updateShopInventoryStockV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.updateStock(
    req.params.shopId,
    req.params.inventoryId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const updateShopInventoryPricingV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.updatePricing(
    req.params.shopId,
    req.params.inventoryId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const updateShopInventoryStatusV2 = catchAsync(async (req, res) => {
  const inventory = await shopInventoryV2Service.updateStatus(
    req.params.shopId,
    req.params.inventoryId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: { inventory },
  });
});

export const deleteShopInventoryV2 = catchAsync(async (req, res) => {
  await shopInventoryV2Service.removeInventory(
    req.params.shopId,
    req.params.inventoryId,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: null,
  });
});

export const getLowStockAlertsV2 = catchAsync(async (req, res) => {
  const alerts = await shopInventoryV2Service.getLowStockAlerts(req.params.shopId);
  res.status(200).json({
    status: 'success',
    data: { alerts },
  });
});

export const bulkUpsertInventoryV2 = catchAsync(async (req, res) => {
  const result = await shopInventoryV2Service.bulkUpsertInventory(
    req.params.shopId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});
