import { body, param, query } from 'express-validator';
import {
  CATALOG_UNIT_TYPES,
  INVENTORY_AVAILABILITY_STATUSES,
  INVENTORY_MOVEMENT_TYPES,
} from '../config/catalogConstants.js';
import { MAX_SHOP_SPECIFICATIONS } from '../utils/catalog.js';
import {
  MAX_OPTION_VALUES,
  MAX_PRODUCT_OPTIONS,
  MAX_VARIANT_COMBINATIONS,
} from '../utils/productOptions.js';

const optionalIdField = (field) =>
  body(field)
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage(`${field} must be a valid ID`);

const disallowNestedCategoryField = (field) =>
  body(field).custom((value) => {
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === 'null'
    ) {
      return true;
    }

    throw new Error(
      'Nested categories are not allowed. Create a subcategory instead.'
    );
  });

export const categoryIdParamValidation = [
  param('categoryId').isMongoId().withMessage('Invalid category ID format'),
];

export const subcategoryIdParamValidation = [
  param('subcategoryId')
    .isMongoId()
    .withMessage('Invalid subcategory ID format'),
];

export const brandIdParamValidation = [
  param('brandId').isMongoId().withMessage('Invalid brand ID format'),
];

export const masterProductIdParamValidation = [
  param('productId').isMongoId().withMessage('Invalid product ID format'),
];

export const productTypeIdParamValidation = [
  param('productTypeId').isMongoId().withMessage('Invalid product type ID format'),
];

export const attributeDefinitionIdParamValidation = [
  param('attributeId').isMongoId().withMessage('Invalid attribute ID format'),
];

export const productVariantIdParamValidation = [
  param('variantId').isMongoId().withMessage('Invalid variant ID format'),
];

export const inventoryIdParamValidation = [
  param('inventoryId').isMongoId().withMessage('Invalid inventory ID format'),
];

export const catalogListValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('page').optional().toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('limit').optional().toInt(),
  query('search').optional().trim(),
  query('q').optional().trim(),
  query('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
  query('isActive').optional().toBoolean(),
  query('parentId').optional({ checkFalsy: true }),
  query('ancestorId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('ancestorId must be a valid ID'),
  query('level').optional().isInt({ min: 0 }).withMessage('level must be 0 or more'),
  query('level').optional().toInt(),
  query('productTypeId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('productTypeId must be a valid ID'),
  query('catalogStatus').optional({ checkFalsy: true }).trim(),
];

export const categoryCreateValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Category name must be between 2 and 100 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
  disallowNestedCategoryField('parentId'),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Image URL is too long'),
];

export const categoryUpdateValidation = [
  body('name')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Category name must be between 2 and 100 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
  disallowNestedCategoryField('parentId'),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Image URL is too long'),
];

export const subcategoryCreateValidation = [
  body('categoryId').isMongoId().withMessage('categoryId must be a valid ID'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Subcategory name must be between 2 and 100 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Image URL is too long'),
];

export const subcategoryUpdateValidation = [
  optionalIdField('categoryId'),
  body('name')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Subcategory name must be between 2 and 100 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Image URL is too long'),
];

export const brandCreateValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Brand name must be between 2 and 120 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('logoUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Logo URL is too long'),
];

export const brandUpdateValidation = [
  body('name')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Brand name must be between 2 and 120 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('logoUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Logo URL is too long'),
];

export const productTypeCreateValidation = [
  body('categoryId').isMongoId().withMessage('categoryId must be a valid ID'),
  optionalIdField('subcategoryId'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Product type name must be between 2 and 120 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
];

export const productTypeUpdateValidation = [
  optionalIdField('categoryId'),
  optionalIdField('subcategoryId'),
  body('name')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Product type name must be between 2 and 120 characters'),
  body('slug')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Slug must be between 2 and 120 characters'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
];

export const attributeDefinitionCreateValidation = [
  body('productTypeId').isMongoId().withMessage('productTypeId must be a valid ID'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Attribute name must be between 2 and 120 characters'),
  body('key')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Attribute key must be between 2 and 120 characters'),
  body('dataType')
    .optional({ checkFalsy: true })
    .isIn(['text', 'number', 'boolean', 'select', 'multiselect', 'date'])
    .withMessage('dataType is invalid'),
  body('unit').optional({ checkFalsy: true }).trim(),
  body('options').optional(),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('isRequired').optional().toBoolean(),
  body('isFilterable').optional().isBoolean().withMessage('isFilterable must be boolean'),
  body('isFilterable').optional().toBoolean(),
  body('isVariantAttribute')
    .optional()
    .isBoolean()
    .withMessage('isVariantAttribute must be boolean'),
  body('isVariantAttribute').optional().toBoolean(),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
];

export const attributeDefinitionUpdateValidation = [
  optionalIdField('productTypeId'),
  body('name')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Attribute name must be between 2 and 120 characters'),
  body('key')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Attribute key must be between 2 and 120 characters'),
  body('dataType')
    .optional({ checkFalsy: true })
    .isIn(['text', 'number', 'boolean', 'select', 'multiselect', 'date'])
    .withMessage('dataType is invalid'),
  body('unit').optional({ checkFalsy: true }).trim(),
  body('options').optional(),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('isRequired').optional().toBoolean(),
  body('isFilterable').optional().isBoolean().withMessage('isFilterable must be boolean'),
  body('isFilterable').optional().toBoolean(),
  body('isVariantAttribute')
    .optional()
    .isBoolean()
    .withMessage('isVariantAttribute must be boolean'),
  body('isVariantAttribute').optional().toBoolean(),
  body('sortOrder')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sort order must be a non-negative integer'),
  body('sortOrder').optional().toInt(),
];

export const masterProductCreateValidation = [
  body('productName')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Product name must be between 2 and 200 characters'),
  body('categoryId').isMongoId().withMessage('categoryId must be a valid ID'),
  body('subcategoryId').isMongoId().withMessage('subcategoryId must be a valid ID'),
  optionalIdField('productTypeId'),
  optionalIdField('brandId'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('unitType')
    .trim()
    .isIn(CATALOG_UNIT_TYPES)
    .withMessage('unitType must be a supported unit'),
  body('unitValue')
    .isFloat({ min: 0.01 })
    .withMessage('unitValue must be greater than 0'),
  body('unitValue').toFloat(),
  body('defaultPrice')
    .notEmpty()
    .withMessage('Default price is required')
    .bail()
    .isFloat({ min: 0 })
    .withMessage('Default price must be 0 or more'),
  body('defaultPrice').toFloat(),
  body('currency')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code'),
  body('taxInclusive')
    .optional()
    .isBoolean()
    .withMessage('taxInclusive must be true or false'),
  body('taxInclusive').optional().toBoolean(),
  body('mrp')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('MRP cannot be negative'),
  body('mrp').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('barcode')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('Barcode cannot exceed 64 characters'),
  body('sku')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('SKU cannot exceed 64 characters'),
  body('tags').optional(),
  body('aliases').optional(),
  body('searchKeywords').optional(),
  body('attributes').optional(),
  body('catalogStatus')
    .optional({ checkFalsy: true })
    .isIn(['draft', 'pending_review', 'approved', 'rejected', 'needs_fix'])
    .withMessage('catalogStatus is invalid'),
  body('qualityNotes').optional({ checkFalsy: true }).trim(),
];

export const masterProductUpdateValidation = [
  body('productName')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Product name must be between 2 and 200 characters'),
  optionalIdField('categoryId'),
  optionalIdField('subcategoryId'),
  optionalIdField('productTypeId'),
  optionalIdField('brandId'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('unitType')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(CATALOG_UNIT_TYPES)
    .withMessage('unitType must be a supported unit'),
  body('unitValue')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0.01 })
    .withMessage('unitValue must be greater than 0'),
  body('unitValue').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('defaultPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('defaultPrice cannot be negative'),
  body('defaultPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('currency')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code'),
  body('taxInclusive')
    .optional()
    .isBoolean()
    .withMessage('taxInclusive must be true or false'),
  body('taxInclusive').optional().toBoolean(),
  body('mrp')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('MRP cannot be negative'),
  body('mrp').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('barcode')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('Barcode cannot exceed 64 characters'),
  body('sku')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('SKU cannot exceed 64 characters'),
  body('tags').optional(),
  body('aliases').optional(),
  body('searchKeywords').optional(),
  body('attributes').optional(),
  body('catalogStatus')
    .optional({ checkFalsy: true })
    .isIn(['draft', 'pending_review', 'approved', 'rejected', 'needs_fix'])
    .withMessage('catalogStatus is invalid'),
  body('qualityNotes').optional({ checkFalsy: true }).trim(),
];

export const productVariantCreateValidation = [
  body('masterProductId')
    .isMongoId()
    .withMessage('masterProductId must be a valid ID'),
  optionalIdField('productVariantId'),
  body('variantName')
    .trim()
    .isLength({ min: 1, max: 160 })
    .withMessage('Variant name must be between 1 and 160 characters'),
  body('attributes').optional(),
  body('unitType')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(CATALOG_UNIT_TYPES)
    .withMessage('unitType must be a supported unit'),
  body('unitValue')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0.01 })
    .withMessage('unitValue must be greater than 0'),
  body('unitValue').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('defaultPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('defaultPrice cannot be negative'),
  body('defaultPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('currency')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code'),
  body('taxInclusive')
    .optional()
    .isBoolean()
    .withMessage('taxInclusive must be true or false'),
  body('taxInclusive').optional().toBoolean(),
  body('mrp')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('MRP cannot be negative'),
  body('mrp').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('barcode')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('Barcode cannot exceed 64 characters'),
  body('sku')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('SKU cannot exceed 64 characters'),
  body('imageUrl').optional({ checkFalsy: true }).trim(),
];

export const productVariantUpdateValidation = [
  optionalIdField('masterProductId'),
  body('variantName')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 160 })
    .withMessage('Variant name must be between 1 and 160 characters'),
  body('attributes').optional(),
  body('unitType')
    .optional({ checkFalsy: true })
    .trim()
    .isIn(CATALOG_UNIT_TYPES)
    .withMessage('unitType must be a supported unit'),
  body('unitValue')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0.01 })
    .withMessage('unitValue must be greater than 0'),
  body('unitValue').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('defaultPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('defaultPrice cannot be negative'),
  body('defaultPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('currency')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 3 })
    .withMessage('currency must be a 3-letter code'),
  body('taxInclusive')
    .optional()
    .isBoolean()
    .withMessage('taxInclusive must be true or false'),
  body('taxInclusive').optional().toBoolean(),
  body('mrp')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('MRP cannot be negative'),
  body('mrp').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('barcode')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('Barcode cannot exceed 64 characters'),
  body('sku')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 64 })
    .withMessage('SKU cannot exceed 64 characters'),
  body('imageUrl').optional({ checkFalsy: true }).trim(),
];

export const masterProductImportValidation = [
  body('rows')
    .isArray({ min: 1, max: 1000 })
    .withMessage('rows must be an array with 1 to 1000 items'),
  body('mode')
    .optional({ checkFalsy: true })
    .isIn(['create_only', 'upsert'])
    .withMessage('mode must be create_only or upsert'),
];

export const masterProductMergeValidation = [
  body('targetProductId')
    .isMongoId()
    .withMessage('targetProductId must be a valid product ID'),
];

export const statusUpdateValidation = [
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be true or false'),
  body('isActive').toBoolean(),
];

export const shopCatalogBrowseValidation = [
  ...catalogListValidation,
  query('categoryId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('categoryId must be a valid ID'),
  query('subcategoryId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('subcategoryId must be a valid ID'),
  query('masterProductId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('masterProductId must be a valid ID'),
  query('productVariantId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('productVariantId must be a valid ID'),
  query('productTypeId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('productTypeId must be a valid ID'),
  query('brandId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('brandId must be a valid ID'),
];

const shopSpecificationsValidation = [
  body('specifications')
    .optional({ nullable: true })
    .isArray({ max: MAX_SHOP_SPECIFICATIONS })
    .withMessage(
      `specifications must be an array of at most ${MAX_SHOP_SPECIFICATIONS} entries`
    ),
  body('specifications.*.label')
    .if(body('specifications').exists({ checkNull: true }))
    .trim()
    .notEmpty()
    .withMessage('Every specification needs a label')
    .isLength({ max: 60 })
    .withMessage('Specification label cannot exceed 60 characters'),
  body('specifications.*.value')
    .if(body('specifications').exists({ checkNull: true }))
    .trim()
    .notEmpty()
    .withMessage('Every specification needs a value')
    .isLength({ max: 200 })
    .withMessage('Specification value cannot exceed 200 characters'),
  body('specifications.*.hidden')
    .optional({ nullable: true })
    .isBoolean()
    .withMessage('Specification hidden must be true or false')
    .toBoolean(),
  body('options')
    .optional({ nullable: true })
    .isArray({ max: MAX_PRODUCT_OPTIONS })
    .withMessage(`options must be an array of at most ${MAX_PRODUCT_OPTIONS} entries`),
  body('options.*.label')
    .if(body('options').exists({ checkNull: true }))
    .trim()
    .notEmpty()
    .withMessage('Every option needs a name, e.g. Size or Color')
    .isLength({ max: 40 })
    .withMessage('Option name cannot exceed 40 characters'),
  body('options.*.values')
    .if(body('options').exists({ checkNull: true }))
    .isArray({ min: 1, max: MAX_OPTION_VALUES })
    .withMessage(`Every option needs between 1 and ${MAX_OPTION_VALUES} choices`),
  body('options.*.values.*')
    .if(body('options').exists({ checkNull: true }))
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage('Option choices must be 1 to 60 characters'),
  body('options.*.required')
    .optional()
    .isBoolean()
    .withMessage('Option required must be true or false'),
  body('trackVariantStock')
    .optional()
    .isBoolean()
    .withMessage('trackVariantStock must be true or false'),
  body('variantStock')
    .optional({ nullable: true })
    .isArray({ max: MAX_VARIANT_COMBINATIONS })
    .withMessage(`variantStock must be an array of at most ${MAX_VARIANT_COMBINATIONS} entries`),
  body('variantStock.*.stockQuantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Combination stock must be a non-negative integer'),
  body('variantStock.*.price')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Combination price cannot be negative'),
  body('variantStock.*.isActive')
    .optional()
    .isBoolean()
    .withMessage('Combination isActive must be true or false'),
  body('listingDescription')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  body('listingImageIds')
    .optional()
    .isArray({ max: 6 })
    .withMessage('listingImageIds must be an array of at most 6 ids'),
  body('listingImageIds.*')
    .optional()
    .isMongoId()
    .withMessage('listingImageIds must contain valid IDs'),
];

export const shopInventoryCreateValidation = [
  body('masterProductId')
    .isMongoId()
    .withMessage('masterProductId must be a valid ID'),
  optionalIdField('productVariantId'),
  body('useDefaultPrice')
    .optional()
    .isBoolean()
    .withMessage('useDefaultPrice must be true or false'),
  body('useDefaultPrice').optional().toBoolean(),
  body('customPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('customPrice cannot be negative'),
  body('customPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('discountPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('discountPrice cannot be negative'),
  body('discountPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('stockQuantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('stockQuantity must be a non-negative integer'),
  body('stockQuantity').optional().toInt(),
  body('minimumStockAlert')
    .optional()
    .isInt({ min: 0 })
    .withMessage('minimumStockAlert must be a non-negative integer'),
  body('minimumStockAlert').optional().toInt(),
  body('reorderPoint')
    .optional()
    .isInt({ min: 0 })
    .withMessage('reorderPoint must be a non-negative integer'),
  body('reorderPoint').optional().toInt(),
  body('maxStockLevel')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 0 })
    .withMessage('maxStockLevel must be a non-negative integer'),
  body('maxStockLevel').optional({ nullable: true, checkFalsy: true }).toInt(),
  body('availabilityStatus')
    .optional({ checkFalsy: true })
    .isIn(Object.values(INVENTORY_AVAILABILITY_STATUSES))
    .withMessage('availabilityStatus is invalid'),
  body('featuredRank')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 0 })
    .withMessage('featuredRank must be a non-negative integer'),
  body('featuredRank').optional({ nullable: true, checkFalsy: true }).toInt(),
  ...shopSpecificationsValidation,
];

export const shopInventoryUpdateValidation = [
  body('useDefaultPrice')
    .optional()
    .isBoolean()
    .withMessage('useDefaultPrice must be true or false'),
  body('useDefaultPrice').optional().toBoolean(),
  body('customPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('customPrice cannot be negative'),
  body('customPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('discountPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('discountPrice cannot be negative'),
  body('discountPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('stockQuantity')
    .optional()
    .isInt({ min: 0 })
    .withMessage('stockQuantity must be a non-negative integer'),
  body('stockQuantity').optional().toInt(),
  body('minimumStockAlert')
    .optional()
    .isInt({ min: 0 })
    .withMessage('minimumStockAlert must be a non-negative integer'),
  body('minimumStockAlert').optional().toInt(),
  body('reorderPoint')
    .optional()
    .isInt({ min: 0 })
    .withMessage('reorderPoint must be a non-negative integer'),
  body('reorderPoint').optional().toInt(),
  body('maxStockLevel')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 0 })
    .withMessage('maxStockLevel must be a non-negative integer'),
  body('maxStockLevel').optional({ nullable: true, checkFalsy: true }).toInt(),
  body('availabilityStatus')
    .optional({ checkFalsy: true })
    .isIn(Object.values(INVENTORY_AVAILABILITY_STATUSES))
    .withMessage('availabilityStatus is invalid'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be true or false'),
  body('isActive').optional().toBoolean(),
  body('featuredRank')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 0 })
    .withMessage('featuredRank must be a non-negative integer'),
  body('featuredRank').optional({ nullable: true, checkFalsy: true }).toInt(),
  ...shopSpecificationsValidation,
];

export const shopInventoryStockValidation = [
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('quantity must be a non-negative integer'),
  body('quantity').toInt(),
  body('adjustmentType')
    .optional({ checkFalsy: true })
    .isIn([
      INVENTORY_MOVEMENT_TYPES.SET,
      INVENTORY_MOVEMENT_TYPES.ADD,
      INVENTORY_MOVEMENT_TYPES.REMOVE,
      INVENTORY_MOVEMENT_TYPES.CORRECTION,
    ])
    .withMessage('adjustmentType must be set, add, remove, or correction'),
];

export const shopInventoryPricingValidation = [
  body('useDefaultPrice')
    .isBoolean()
    .withMessage('useDefaultPrice must be true or false'),
  body('useDefaultPrice').toBoolean(),
  body('customPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('customPrice cannot be negative'),
  body('customPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
  body('discountPrice')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('discountPrice cannot be negative'),
  body('discountPrice').optional({ nullable: true, checkFalsy: true }).toFloat(),
];

export const shopInventoryStatusValidation = [
  body('availabilityStatus')
    .optional({ checkFalsy: true })
    .isIn(Object.values(INVENTORY_AVAILABILITY_STATUSES))
    .withMessage('availabilityStatus is invalid'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be true or false'),
  body('isActive').optional().toBoolean(),
];

export const shopInventoryBulkValidation = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('items must be a non-empty array'),
];

export const shopInventoryListValidation = [
  ...catalogListValidation,
  query('categoryId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('categoryId must be a valid ID'),
  query('subcategoryId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('subcategoryId must be a valid ID'),
  query('brandId')
    .optional({ checkFalsy: true })
    .isMongoId()
    .withMessage('brandId must be a valid ID'),
  query('lowStock')
    .optional()
    .isBoolean()
    .withMessage('lowStock must be true or false'),
  query('outOfStock')
    .optional()
    .isBoolean()
    .withMessage('outOfStock must be true or false'),
  query('lowStock').optional().toBoolean(),
  query('outOfStock').optional().toBoolean(),
];
