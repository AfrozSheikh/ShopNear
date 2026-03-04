import express from 'express';
import {
  getInventory,
  getShopInventory,
  updateInventory,
  bulkUpdateInventory,
  getLowStockAlerts,
  getInventoryValue,
  setLowStockThreshold,
  transferInventory,
} from '../../controllers/inventoryController.js';
import { protect, restrictTo, checkShopOwnership } from '../../middleware/auth.js';
import { USER_ROLES } from '../../config/constants.js';
import {
  validate,
  objectIdValidation,
  shopIdValidation,
  productIdValidation,
  updateInventoryValidation,
} from '../../middleware/validation.js';

const router = express.Router();

// Protected routes
router.use(protect);
router.use(restrictTo(USER_ROLES.SHOP_OWNER));

// Shop inventory routes
router.get(
  '/shop/:shopId',
  validate(shopIdValidation),
  checkShopOwnership,
  getShopInventory
);

router.get(
  '/shop/:shopId/low-stock',
  validate(shopIdValidation),
  checkShopOwnership,
  getLowStockAlerts
);

router.get(
  '/shop/:shopId/value',
  validate(shopIdValidation),
  checkShopOwnership,
  getInventoryValue
);

router.post(
  '/shop/:shopId/bulk',
  validate(shopIdValidation),
  checkShopOwnership,
  bulkUpdateInventory
);

router.post(
  '/shop/:shopId/transfer',
  validate(shopIdValidation),
  checkShopOwnership,
  transferInventory
);

// Individual inventory routes
router.get(
  '/shop/:shopId/product/:productId',
  validate(shopIdValidation),
  validate(productIdValidation),
  checkShopOwnership,
  getInventory
);

router.patch(
  '/shop/:shopId/product/:productId',
  validate(shopIdValidation),
  validate(productIdValidation),
  checkShopOwnership,
  validate(updateInventoryValidation),
  updateInventory
);

router.patch(
  '/shop/:shopId/product/:productId/threshold',
  validate(shopIdValidation),
  validate(productIdValidation),
  checkShopOwnership,
  setLowStockThreshold
);

export default router;