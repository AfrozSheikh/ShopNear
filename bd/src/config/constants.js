export const USER_ROLES = {
  CUSTOMER: 'customer',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
  // Operations staff who move orders through the delivery leg across every
  // shop. Deliberately cannot accept or reject an order — whether to take a
  // sale stays with the shop that has to fulfil it.
  DELIVERY: 'delivery',
};

// The transitions the delivery console is allowed to drive. Anything outside
// this map stays with the shop owner, so the two roles cannot fight over the
// same decision.
export const DELIVERY_ALLOWED_TRANSITIONS = {
  accepted: ['preparing'],
  preparing: ['ready_for_pickup', 'out_for_delivery'],
  ready_for_pickup: ['completed'],
  out_for_delivery: ['completed'],
};

export const BUSINESS_TYPE = {
  RETAIL_STORE: 'retail_store',
  SERVICE_CENTER: 'service_center',
  HYBRID: 'hybrid',
};

export const SERVICE_TYPE = {
  HOME_SERVICE: 'home_service',
  VISIT_SHOP: 'visit_shop',
  BOTH: 'both',
};

export const SERVICE_CATEGORY = {
  SALON: 'salon',
  REPAIR: 'repair',
  TAILORING: 'tailoring',
  ELECTRICAL: 'electrical',
  PLUMBING: 'plumbing',
  CLEANING: 'cleaning',
  TUTORING: 'tutoring',
  HEALTHCARE: 'healthcare',
  FITNESS: 'fitness',
  PHOTOGRAPHY: 'photography',
  OTHER: 'other',
};

export const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  RESCHEDULED: 'rescheduled',
  NO_SHOW: 'no_show',
};

export const SERVICE_STATUS = {
  UNVERIFIED: 'unverified',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

export const SHOP_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

export const ORDER_STATUS = {
  REQUESTED: 'requested',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const FULFILLMENT_TYPE = {
  DELIVERY: 'delivery',
  PICKUP: 'pickup',
};

export const ORDER_TYPE = {
  SINGLE: 'single',
  LIST: 'list',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PARTIAL: 'partial',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const PAYMENT_METHODS = {
  RAZORPAY: 'razorpay',
  CASH: 'cash',
  PAY_LATER: 'pay_later',
  UPI: 'upi',
  CARD: 'card',
  BANK_TRANSFER: 'bank_transfer',
};

export const CREDIT_ACCOUNT_STATUS = {
  REQUESTED: 'requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

export const AUDIT_ACTIONS = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  APPROVE: 'approve',
  REJECT: 'reject',
  SUSPEND: 'suspend',
  LOGIN: 'login',
  LOGOUT: 'logout',
  PAYMENT: 'payment',
  ORDER_STATUS_CHANGE: 'order_status_change',
  INVENTORY_UPDATE: 'inventory_update',
};

// Notification type values match the ones the notifications UI already switches
// on for icons/colours, so the existing page renders them without changes.
export const NOTIFICATION_TYPES = {
  ORDER_PLACED: 'order_placed',
  ORDER_CONFIRMED: 'order_confirmed',
  ORDER_OUT_FOR_DELIVERY: 'order_out_for_delivery',
  ORDER_DELIVERED: 'order_delivered',
  ORDER_CANCELLED: 'order_cancelled',
  ORDER_ESTIMATE_UPDATED: 'order_estimate_updated',
  ORDER_STATUS_UPDATED: 'order_status_updated',
  PAYMENT_SUCCESS: 'payment_success',
  PAYMENT_FAILED: 'payment_failed',
  SHOP_VERIFIED: 'shop_verified',
  SHOP_REJECTED: 'shop_rejected',
  APPOINTMENT_BOOKED: 'appointment_booked',
  APPOINTMENT_CONFIRMED: 'appointment_confirmed',
  APPOINTMENT_CANCELLED: 'appointment_cancelled',
  APPOINTMENT_COMPLETED: 'appointment_completed',
};

// Drives the filter tabs on the notifications page (?type=all|order|payment|shop)
export const NOTIFICATION_CATEGORY = {
  ORDER: 'order',
  PAYMENT: 'payment',
  SHOP: 'shop',
  APPOINTMENT: 'appointment',
};

// Notifications self-delete via a MongoDB TTL index after this many days
export const NOTIFICATION_RETENTION_DAYS = 7;

export const OTP_EXPIRY = 10 * 60 * 1000; // 10 minutes
export const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MAX_DISTANCE_KM = 50;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
