import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import Shop from '../models/Shop.js';
import RouteService from '../services/routeService.js';

// checkShopOwnership already loaded and authorised the shop onto req.shop for a shop
// owner; for an admin it does not, so fall back to a direct lookup.
const loadShop = async (req) => {
  let shop = req.shop;
  if (!shop) {
    shop = await Shop.findById(req.params.id || req.params.shopId);
  }
  if (!shop) {
    throw new AppError('Shop not found', 404);
  }
  return shop;
};

// GET /shops/:id/account — current Route onboarding / payout status
export const getAccount = catchAsync(async (req, res) => {
  const shop = await loadShop(req);
  res.status(200).json({
    status: 'success',
    data: { account: RouteService.toPublic(shop) },
  });
});

// POST /shops/:id/account/onboard — create the linked account + stakeholder + product
export const onboardAccount = catchAsync(async (req, res) => {
  const shop = await loadShop(req);
  const account = await RouteService.onboard(shop, req.body || {});
  res.status(200).json({
    status: 'success',
    message: 'Onboarding started with Razorpay',
    data: { account },
  });
});

// PATCH /shops/:id/account/bank — submit / update the settlement bank account
export const updateBankAccount = catchAsync(async (req, res) => {
  const shop = await loadShop(req);
  const account = await RouteService.updateBankAccount(shop, req.body || {});
  res.status(200).json({
    status: 'success',
    message: 'Bank account submitted for verification',
    data: { account },
  });
});

// POST /shops/:id/account/documents — upload a KYC / business document
export const uploadAccountDocument = catchAsync(async (req, res, next) => {
  const shop = await loadShop(req);
  if (!req.file) {
    return next(new AppError('Please attach a document file', 400));
  }
  const { documentType } = req.body || {};
  const account = await RouteService.uploadDocument(shop, req.file, documentType);
  res.status(200).json({
    status: 'success',
    message: 'Document uploaded',
    data: { account },
  });
});

// POST /shops/:id/account/refresh — re-sync status from Razorpay
export const refreshAccount = catchAsync(async (req, res) => {
  const shop = await loadShop(req);
  const account = await RouteService.refreshStatus(shop);
  res.status(200).json({
    status: 'success',
    data: { account },
  });
});

// GET /shops/:id/account/transactions — routed payments / settlements for this shop
export const getAccountTransactions = catchAsync(async (req, res) => {
  const shop = await loadShop(req);
  const transactions = await RouteService.listTransactions(shop._id, { limit: req.query.limit });
  res.status(200).json({
    status: 'success',
    data: { transactions },
  });
});
