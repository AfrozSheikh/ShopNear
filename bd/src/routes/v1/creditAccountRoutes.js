import express from 'express';
import {
  approveCreditAccount,
  getMyCreditAccounts,
  getMyShopCreditAccount,
  getShopCreditAccounts,
  rejectCreditAccount,
  requestCreditAccount,
  suspendCreditAccount,
  updateCreditAccountSettings,
} from '../../controllers/creditAccountController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  accountIdValidation,
  creditAccountApprovalValidation,
  creditAccountReasonValidation,
  creditAccountRequestValidation,
  creditAccountUpdateValidation,
  shopIdValidation,
  validate,
} from '../../middleware/validation.js';

const router = express.Router();

router.use(protect);

router.post(
  '/request',
  restrictTo(USER_ROLES.CUSTOMER),
  validate(creditAccountRequestValidation),
  requestCreditAccount
);

router.get(
  '/my-accounts',
  restrictTo(USER_ROLES.CUSTOMER),
  getMyCreditAccounts
);

router.get(
  '/my-accounts/shop/:shopId',
  restrictTo(USER_ROLES.CUSTOMER),
  validate(shopIdValidation),
  getMyShopCreditAccount
);

router.get(
  '/shop/:shopId',
  restrictTo(USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN),
  validate(shopIdValidation),
  checkShopOwnership,
  getShopCreditAccounts
);

router.patch(
  '/:accountId/shop/:shopId/approve',
  restrictTo(USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN),
  validate([...accountIdValidation, ...shopIdValidation, ...creditAccountApprovalValidation]),
  checkShopOwnership,
  approveCreditAccount
);

router.patch(
  '/:accountId/shop/:shopId/reject',
  restrictTo(USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN),
  validate([...accountIdValidation, ...shopIdValidation, ...creditAccountReasonValidation]),
  checkShopOwnership,
  rejectCreditAccount
);

router.patch(
  '/:accountId/shop/:shopId/suspend',
  restrictTo(USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN),
  validate([...accountIdValidation, ...shopIdValidation, ...creditAccountReasonValidation]),
  checkShopOwnership,
  suspendCreditAccount
);

router.patch(
  '/:accountId/shop/:shopId',
  restrictTo(USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN),
  validate([...accountIdValidation, ...shopIdValidation, ...creditAccountUpdateValidation]),
  checkShopOwnership,
  updateCreditAccountSettings
);

export default router;
