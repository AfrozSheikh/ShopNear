export const USER_ROLES = {
  CUSTOMER: 'customer',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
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
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const PAYMENT_METHODS = {
  RAZORPAY: 'razorpay',
  CASH: 'cash',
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

export const OTP_EXPIRY = 10 * 60 * 1000; // 10 minutes
export const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days
export const MAX_DISTANCE_KM = 50;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;