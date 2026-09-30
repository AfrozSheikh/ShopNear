import express from 'express';
import {
  checkShopOwnership,
  protect,
  restrictToShopOwner,
} from '../../middleware/auth.js';
import { validate, shopIdValidation } from '../../middleware/validation.js';
import { upload } from '../../middleware/upload.js';
import {
  inventoryIdParamValidation,
  shopInventoryBulkValidation,
  shopInventoryCreateValidation,
  shopInventoryListValidation,
  shopInventoryPricingValidation,
  shopInventoryStatusValidation,
  shopInventoryStockValidation,
  shopInventoryUpdateValidation,
} from '../../middleware/catalogValidation.js';
import {
  addShopInventoryImagesV2,
  bulkUpsertInventoryV2,
  createShopInventoryV2,
  deleteShopInventoryV2,
  getLowStockAlertsV2,
  getShopInventoryItemV2,
  listShopInventoryV2,
  updateShopInventoryPricingV2,
  updateShopInventoryStatusV2,
  updateShopInventoryStockV2,
  updateShopInventoryV2,
} from '../../controllers/inventory/shopInventoryV2Controller.js';

const router = express.Router({ mergeParams: true });

router.use(protect);
router.use(restrictToShopOwner);
router.use(validate(shopIdValidation));
router.use(checkShopOwnership);

router
  .route('/')
  .get(validate(shopInventoryListValidation), listShopInventoryV2)
  .post(validate(shopInventoryCreateValidation), createShopInventoryV2);

router.get('/alerts/low-stock', getLowStockAlertsV2);
router.post('/bulk', validate(shopInventoryBulkValidation), bulkUpsertInventoryV2);

router
  .route('/:inventoryId')
  .get(validate(inventoryIdParamValidation), getShopInventoryItemV2)
  .patch(
    validate([...inventoryIdParamValidation, ...shopInventoryUpdateValidation]),
    updateShopInventoryV2
  )
  .delete(validate(inventoryIdParamValidation), deleteShopInventoryV2);

router.post(
  '/:inventoryId/images',
  validate(inventoryIdParamValidation),
  upload.array('images', 6),
  addShopInventoryImagesV2
);

router.patch(
  '/:inventoryId/stock',
  validate([...inventoryIdParamValidation, ...shopInventoryStockValidation]),
  updateShopInventoryStockV2
);

router.patch(
  '/:inventoryId/pricing',
  validate([...inventoryIdParamValidation, ...shopInventoryPricingValidation]),
  updateShopInventoryPricingV2
);

router.patch(
  '/:inventoryId/status',
  validate([...inventoryIdParamValidation, ...shopInventoryStatusValidation]),
  updateShopInventoryStatusV2
);

export default router;
