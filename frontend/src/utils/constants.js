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

export const BUSINESS_CATEGORIES = [
  { value: 'grocery', label: 'Grocery / Kirana' },
  { value: 'dairy', label: 'Dairy & Milk Products' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'mobile_accessories', label: 'Mobile & Accessories' },
  { value: 'fashion', label: 'Fashion & Clothing' },
  { value: 'textile', label: 'Textile & Fabric' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'pharmacy', label: 'Pharmacy / Medical' },
  { value: 'ayurveda', label: 'Ayurveda & Herbal' },
  { value: 'health_fitness', label: 'Health & Fitness' },
  { value: 'baby_products', label: 'Baby Products' },
  { value: 'personal_care', label: 'Personal Care' },
  { value: 'restaurant', label: 'Restaurant / Dhaba' },
  { value: 'bakery', label: 'Bakery & Sweets' },
  { value: 'paan_tobacco', label: 'Paan & Tobacco' },
  { value: 'stationery', label: 'Stationery & Books' },
  { value: 'hardware', label: 'Hardware & Tools' },
  { value: 'furniture', label: 'Furniture & Home' },
  { value: 'jewellery', label: 'Jewellery & Accessories' },
  { value: 'vegetables_fruits', label: 'Vegetables & Fruits' },
  { value: 'meat_seafood', label: 'Meat & Seafood' },
  { value: 'salon', label: 'Salon & Beauty' },
  { value: 'other', label: 'Other' },
];

export const PRODUCT_UNITS = [
  { value: 'piece', label: 'Piece (pcs)' },
  { value: 'nos', label: 'Numbers (nos)' },
  { value: 'set', label: 'Set' },
  { value: 'pair', label: 'Pair' },
  { value: 'dozen', label: 'Dozen' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'quintal', label: 'Quintal (100 kg)' },
  { value: 'liter', label: 'Liter (L)' },
  { value: 'ml', label: 'Milliliter (ml)' },
  { value: 'meter', label: 'Meter (m)' },
  { value: 'yard', label: 'Yard' },
  { value: 'roll', label: 'Roll' },
  { value: 'bundle', label: 'Bundle' },
  { value: 'box', label: 'Box' },
  { value: 'packet', label: 'Packet' },
  { value: 'bottle', label: 'Bottle' },
  { value: 'plate', label: 'Plate' },
];

export const GST_SLABS = [
  { value: 0, label: '0% — Exempted (essential goods)' },
  { value: 5, label: '5% — Basic necessities' },
  { value: 12, label: '12% — Standard goods' },
  { value: 18, label: '18% — Most goods & services' },
  { value: 28, label: '28% — Luxury / demerit goods' },
];

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
  { value: 'distance', label: 'Distance' },
  { value: 'rating', label: 'Rating' },
];

export const ORDER_STATUS_COLORS = {
  requested: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready_for_pickup: 'bg-teal-100 text-teal-800',
  out_for_delivery: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-800',
};

export const PAYMENT_STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  partial: 'bg-amber-100 text-amber-800',
  success: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-purple-100 text-purple-800',
};

export const CREDIT_ACCOUNT_STATUS_COLORS = {
  requested: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-slate-100 text-slate-700',
};
