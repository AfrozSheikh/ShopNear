import catchAsync from '../utils/catchAsync.js';
import CreditAccountService from '../services/creditAccountService.js';
import AuditLog from '../models/AuditLog.js';

export const requestCreditAccount = catchAsync(async (req, res) => {
  const account = await CreditAccountService.requestCreditAccount(req.user.id, req.body);

  await AuditLog.log({
    user: { _id: req.user.id, email: req.user.email, role: req.user.role },
    action: 'create',
    entityType: 'CreditAccount',
    entityId: account._id,
    changes: { after: req.body },
    metadata: { method: 'requestCreditAccount' },
    shop: account.shop?._id || req.body.shopId,
  });

  res.status(201).json({
    status: 'success',
    message: 'Credit request submitted successfully',
    data: { account },
  });
});

export const getMyCreditAccounts = catchAsync(async (req, res) => {
  const result = await CreditAccountService.getMyAccounts(req.user.id, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getMyShopCreditAccount = catchAsync(async (req, res) => {
  const result = await CreditAccountService.getCustomerAccountForShop(req.user.id, req.params.shopId);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getShopCreditAccounts = catchAsync(async (req, res) => {
  const result = await CreditAccountService.getShopAccounts(req.params.shopId, req.query);

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const approveCreditAccount = catchAsync(async (req, res) => {
  const account = await CreditAccountService.approveCreditAccount(
    req.params.accountId,
    req.params.shopId,
    req.user.id,
    req.body
  );

  await AuditLog.log({
    user: { _id: req.user.id, email: req.user.email, role: req.user.role },
    action: 'approve',
    entityType: 'CreditAccount',
    entityId: account._id,
    changes: { after: req.body },
    metadata: { method: 'approveCreditAccount' },
    shop: req.params.shopId,
  });

  res.status(200).json({
    status: 'success',
    message: 'Credit account approved successfully',
    data: { account },
  });
});

export const rejectCreditAccount = catchAsync(async (req, res) => {
  const account = await CreditAccountService.rejectCreditAccount(
    req.params.accountId,
    req.params.shopId,
    req.user.id,
    req.body.reason
  );

  await AuditLog.log({
    user: { _id: req.user.id, email: req.user.email, role: req.user.role },
    action: 'reject',
    entityType: 'CreditAccount',
    entityId: account._id,
    changes: { after: { reason: req.body.reason } },
    metadata: { method: 'rejectCreditAccount' },
    shop: req.params.shopId,
  });

  res.status(200).json({
    status: 'success',
    message: 'Credit request rejected',
    data: { account },
  });
});

export const suspendCreditAccount = catchAsync(async (req, res) => {
  const account = await CreditAccountService.suspendCreditAccount(
    req.params.accountId,
    req.params.shopId,
    req.user.id,
    req.body.reason
  );

  await AuditLog.log({
    user: { _id: req.user.id, email: req.user.email, role: req.user.role },
    action: 'suspend',
    entityType: 'CreditAccount',
    entityId: account._id,
    changes: { after: { reason: req.body.reason } },
    metadata: { method: 'suspendCreditAccount' },
    shop: req.params.shopId,
  });

  res.status(200).json({
    status: 'success',
    message: 'Credit account suspended',
    data: { account },
  });
});

export const updateCreditAccountSettings = catchAsync(async (req, res) => {
  const account = await CreditAccountService.updateCreditAccountSettings(
    req.params.accountId,
    req.params.shopId,
    req.body
  );

  await AuditLog.log({
    user: { _id: req.user.id, email: req.user.email, role: req.user.role },
    action: 'update',
    entityType: 'CreditAccount',
    entityId: account._id,
    changes: { after: req.body },
    metadata: { method: 'updateCreditAccountSettings' },
    shop: req.params.shopId,
  });

  res.status(200).json({
    status: 'success',
    message: 'Credit account updated',
    data: { account },
  });
});
