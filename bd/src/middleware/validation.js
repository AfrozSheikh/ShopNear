import { body, validationResult, param, query } from 'express-validator';
import AppError from '../utils/AppError.js';

export const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return next(new AppError(JSON.stringify(extractedErrors), 400));
  };
};

// Auth validations
export const registerValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain at least one special character'),
  body('fullName')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters')
    .trim()
    .escape(),
  body('phone')
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Please provide a valid phone number (10-15 digits, optional +)'),
  body('role')
    .optional()
    .isIn(['customer', 'shop_owner'])
    .withMessage('Role must be either customer or shop_owner'),
];

export const loginValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

export const verifyOTPValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number'),
];

export const forgotPasswordValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
];

export const verifyPasswordResetOTPValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .isNumeric()
    .withMessage('OTP must be a 6-digit number'),
];

export const resetPasswordValidation = [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number')
    .matches(/[!@#$%^&*(),.?":{}|<>]/)
    .withMessage('Password must contain at least one special character'),
];

// Shop validations
export const createShopValidation = [
  body('name')
    .isLength({ min: 3, max: 100 })
    .withMessage('Shop name must be between 3 and 100 characters')
    .trim()
    .escape(),
  body('description')
    .optional({ checkFalsy: true })
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
    .trim()
    .escape(),
  body('address.street')
    .notEmpty()
    .withMessage('Street address is required')
    .trim()
    .escape(),
  body('address.city').notEmpty().withMessage('City is required').trim().escape(),
  body('address.state').notEmpty().withMessage('State is required').trim().escape(),
  body('address.pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid 6-digit pincode'),
  body('contactNumber')
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Please provide a valid phone number (10-15 digits, optional +)'),
  body('alternateNumber')
    .optional({ checkFalsy: true })
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Please provide a valid phone number (10-15 digits, optional +)'),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('gstNumber')
    .customSanitizer((value) => {
      if (typeof value !== 'string') return value;
      const upper = value.trim().toUpperCase();
      if (!upper || upper === 'NULL' || upper === 'UNDEFINED') return '';
      return upper;
    })
    .optional({ checkFalsy: true })
    .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/)
    .withMessage('Please provide a valid GST number'),
  body('businessCategory')
    .isIn([
      'grocery', 'dairy', 'electronics', 'mobile_accessories', 'fashion', 'textile',
      'footwear', 'pharmacy', 'ayurveda', 'health_fitness', 'baby_products',
      'personal_care', 'restaurant', 'bakery', 'paan_tobacco', 'stationery',
      'hardware', 'furniture', 'jewellery', 'vegetables_fruits', 'meat_seafood',
      'salon', 'other',
    ])
    .withMessage('Please select a valid business category'),
  body('location.latitude')
    .optional({ checkFalsy: true })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid latitude'),
  body('location.longitude')
    .optional({ checkFalsy: true })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid longitude'),
];

// Delivery settings a shop owner can change. Used on create and update.
export const shopDeliveryValidation = [
  body('isDeliveryAvailable')
    .optional({ checkFalsy: true })
    .isBoolean()
    .withMessage('Delivery availability must be true or false'),
  body('deliveryRadius')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 25 })
    .withMessage('Delivery radius must be between 0 and 25 km'),
  body('deliveryCharge')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Delivery charge cannot be negative'),
  body('deliveryBaseDistance')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 25 })
    .withMessage('Distance covered by the base charge must be between 0 and 25 km'),
  body('deliveryChargePerKm')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Charge per km cannot be negative'),
  body('maxDeliveryCharge')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Maximum delivery charge cannot be negative'),
  body('freeDeliveryAbove')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Free delivery threshold cannot be negative'),
  body('minOrderAmount')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Minimum order amount cannot be negative'),
  // A shop that delivers must set its radius, minimum order and per-km pricing.
  body('isDeliveryAvailable').custom((value, { req }) => {
    if (String(value) !== 'true') return true;
    const has = (key) => !['', 'null', 'undefined'].includes(String(req.body[key] ?? '').trim());
    const atLeastOne = (key) => has(key) && Number(req.body[key]) >= 1;
    if (!has('deliveryRadius') || Number(req.body.deliveryRadius) < 1) throw new Error('Delivery radius must be at least 1 km');
    if (!has('minOrderAmount')) throw new Error('Minimum order amount is required');
    if (!atLeastOne('deliveryChargePerKm')) throw new Error('Charge per km must be at least ₹1');
    if (!atLeastOne('maxDeliveryCharge')) throw new Error('Maximum delivery charge must be at least ₹1');
    if (!atLeastOne('freeDeliveryAbove')) throw new Error('Free delivery amount must be at least ₹1');
    return true;
  }),
];

// Service validations
const hasServiceItems = (items) => {
  if (Array.isArray(items)) return items.length > 0;
  if (typeof items !== 'string' || !items.trim()) return false;
  try {
    const parsed = JSON.parse(items);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
};

export const createServiceValidation = [
  body('name')
    .isLength({ min: 3, max: 100 })
    .withMessage('Service name must be between 3 and 100 characters')
    .trim(),
  body('category')
    .notEmpty()
    .withMessage('Service category is required')
    .trim(),
  body('serviceType')
    .optional({ checkFalsy: true })
    .isIn(['visit_shop', 'home_service', 'both'])
    .withMessage('Service type must be visit_shop, home_service, or both'),
  // A service with a menu of options takes its duration/price from them.
  body('durationMinutes')
    .if((value, { req }) => !hasServiceItems(req.body.items))
    .isFloat({ min: 5, max: 480 })
    .withMessage('Duration must be between 5 and 480 minutes'),
  body('basePrice')
    .if((value, { req }) => !hasServiceItems(req.body.items))
    .isFloat({ min: 0 })
    .withMessage('Base price must be a non-negative number'),
  body('discountPrice')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Discount price must be a non-negative number'),
  body('description')
    .optional({ checkFalsy: true })
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
    .trim(),
  body('contactNumber')
    .optional({ checkFalsy: true })
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Please provide a valid phone number'),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage('Please provide a valid email'),
  body('location.lat')
    .optional({ checkFalsy: true })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid latitude'),
  body('location.lng')
    .optional({ checkFalsy: true })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid longitude'),
];

// Same rules as create, but every field is optional (PATCH sends only what the
// form has). Empty strings are allowed through — they mean "clear this field".
export const updateServiceValidation = [
  body('name')
    .optional()
    .isLength({ min: 3, max: 100 })
    .withMessage('Service name must be between 3 and 100 characters')
    .trim(),
  body('category')
    .optional()
    .notEmpty()
    .withMessage('Service category is required')
    .trim(),
  body('serviceType')
    .optional({ checkFalsy: true })
    .isIn(['visit_shop', 'home_service', 'both'])
    .withMessage('Service type must be visit_shop, home_service, or both'),
  body('durationMinutes')
    .optional()
    .isFloat({ min: 5, max: 480 })
    .withMessage('Duration must be between 5 and 480 minutes'),
  body('basePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base price must be a non-negative number'),
  body('discountPrice')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Discount price must be a non-negative number'),
  body('description')
    .optional({ checkFalsy: true })
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
    .trim(),
  body('contactNumber')
    .optional({ checkFalsy: true })
    .matches(/^\+?[0-9]{10,15}$/)
    .withMessage('Please provide a valid phone number'),
  body('email')
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage('Please provide a valid email'),
];

// Product validations
export const createProductValidation = [
  body('name')
    .isLength({ min: 2, max: 200 })
    .withMessage('Product name must be between 2 and 200 characters')
    .trim()
    .escape(),
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters')
    .trim()
    .escape(),
  body('category').notEmpty().withMessage('Category is required').trim().escape(),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('mrp')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('MRP must be a positive number'),
  body('unit')
    .isIn(['piece', 'kg', 'g', 'liter', 'ml', 'dozen', 'box', 'packet', 'bottle'])
    .withMessage('Please select a valid unit'),
  body('quantity')
    .isFloat({ min: 0.01 })
    .withMessage('Quantity must be greater than 0'),
];

// Inventory validations
export const updateInventoryValidation = [
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('Quantity must be a non-negative integer'),
];

// Search validations
export const searchValidation = [
  query('q').optional().trim().escape(),
  query('lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid latitude'),
  query('lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid longitude'),
  query('radius')
    .optional()
    .isFloat({ min: 0.1, max: 200 })
    .withMessage('Radius must be between 0.1 and 200 km'),
  query('category').optional().trim().escape(),
  query('categoryGroup').optional().trim().escape(),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
];

// Order validations
export const createOrderValidation = [
  body('shopId')
    .isMongoId()
    .withMessage('Invalid shop ID'),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('An order needs between 1 and 50 items'),
  body('items.*.productId')
    .isMongoId()
    .withMessage('Invalid product ID'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 999 })
    .withMessage('Quantity must be between 1 and 999'),
  // Selected options, e.g. { size: 'XL', color: 'White' }. The values are
  // checked against the product's own options in OrderService.
  body('items.*.variants')
    .optional({ nullable: true })
    .custom((value) => {
      if (typeof value !== 'object' || Array.isArray(value)) return false;
      const entries = Object.entries(value);
      return entries.length <= 10
        && entries.every(([key, choice]) => key.length <= 60
          && (typeof choice === 'string' || typeof choice === 'number')
          && String(choice).length <= 60);
    })
    .withMessage('Invalid product options selected'),
  body('deliveryDetails.address.area')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .isLength({ max: 200 })
    .withMessage('Area cannot exceed 200 characters'),
  body('deliveryDetails.address.location.lat')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid delivery location'),
  body('deliveryDetails.address.location.lng')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid delivery location'),
  body('paymentMethod')
    .isIn(['razorpay', 'cash', 'pay_later'])
    .withMessage('Invalid payment method'),
  body('deliveryDetails.address')
    .if((value, { req }) => req.body.fulfillmentType === 'delivery')
    .notEmpty()
    .withMessage('Delivery address is required for delivery orders'),
  body('deliveryDetails.contactNumber')
    .if((value, { req }) => req.body.fulfillmentType === 'delivery' || req.body.fulfillmentType === 'pickup')
    .isMobilePhone('en-IN')
    .withMessage('Please provide a valid contact number'),
];

// Checkout preview: the cart and where it is going. Options and the address
// itself are checked by OrderService, the same as for a real order.
export const quoteOrderValidation = [
  body('shopId')
    .isMongoId()
    .withMessage('Invalid shop ID'),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('An order needs between 1 and 50 items'),
  body('items.*.productId')
    .isMongoId()
    .withMessage('Invalid product ID'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 999 })
    .withMessage('Quantity must be between 1 and 999'),
  body('fulfillmentType')
    .optional({ nullable: true })
    .isIn(['delivery', 'pickup'])
    .withMessage('Invalid fulfilment type'),
  body('deliveryDetails.address.location.lat')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Invalid delivery location'),
  body('deliveryDetails.address.location.lng')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Invalid delivery location'),
];

export const deliveryEstimateValidation = [
  body('estimatedMinutes')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 5, max: 10080 })
    .withMessage('Estimated time must be between 5 minutes and 7 days'),
  body('expectedAt')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Expected delivery time must be a valid date'),
  body().custom((value) => {
    const hasMinutes = value?.estimatedMinutes !== undefined && value?.estimatedMinutes !== null && value?.estimatedMinutes !== '';
    const hasExpectedAt = Boolean(value?.expectedAt);
    if (hasMinutes === hasExpectedAt) {
      throw new Error('Provide either estimated minutes or an expected delivery time');
    }
    return true;
  }),
];

export const recordOrderPaymentValidation = [
  body('amount')
    .isFloat({ min: 0.01 })
    .withMessage('Payment amount must be greater than zero'),
  body('method')
    .isIn(['cash', 'upi', 'card', 'bank_transfer', 'razorpay'])
    .withMessage('Invalid payment method'),
  body('notes')
    .optional({ checkFalsy: true })
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters')
    .trim(),
  body('referenceNumber')
    .optional({ checkFalsy: true })
    .isLength({ max: 100 })
    .withMessage('Reference number cannot exceed 100 characters')
    .trim(),
];

export const abandonPaymentValidation = [
  body('orderId')
    .isMongoId()
    .withMessage('Invalid order ID'),
  body('reason')
    .optional({ checkFalsy: true })
    .isLength({ max: 200 })
    .withMessage('Reason cannot exceed 200 characters')
    .trim(),
];

export const creditAccountRequestValidation = [
  body('shopId')
    .isMongoId()
    .withMessage('Invalid shop ID'),
  body('requestedLimit')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0 })
    .withMessage('Requested limit must be a non-negative number'),
  body('notes')
    .optional({ checkFalsy: true })
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters')
    .trim(),
];

export const creditAccountApprovalValidation = [
  body('creditLimit')
    .isFloat({ min: 1 })
    .withMessage('Credit limit must be at least 1'),
  body('notes')
    .optional({ checkFalsy: true })
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters')
    .trim(),
];

export const creditAccountUpdateValidation = [
  body('creditLimit')
    .optional({ checkFalsy: true })
    .isFloat({ min: 1 })
    .withMessage('Credit limit must be at least 1'),
  body('notes')
    .optional({ checkFalsy: true })
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters')
    .trim(),
];

export const creditAccountReasonValidation = [
  body('reason')
    .notEmpty()
    .withMessage('Reason is required')
    .isLength({ max: 300 })
    .withMessage('Reason cannot exceed 300 characters')
    .trim(),
];

// Common validations
export const objectIdValidation = [
  param('id').isMongoId().withMessage('Invalid ID format'),
];

export const shopIdValidation = [
  param('shopId').isMongoId().withMessage('Invalid shop ID format'),
];

export const orderIdValidation = [
  param('orderId').isMongoId().withMessage('Invalid order ID format'),
];

export const verifyPaymentValidation = [
  body('razorpay_order_id').isString().notEmpty().withMessage('razorpay_order_id is required').trim(),
  body('razorpay_payment_id').isString().notEmpty().withMessage('razorpay_payment_id is required').trim(),
  body('razorpay_signature').isString().notEmpty().withMessage('razorpay_signature is required').trim(),
];

export const accountIdValidation = [
  param('accountId').isMongoId().withMessage('Invalid account ID format'),
];

export const productIdValidation = [
  param('productId').isMongoId().withMessage('Invalid product ID format'),
];
