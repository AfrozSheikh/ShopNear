export const USER_ROLES = {
  CUSTOMER: 'customer',
  SHOP_OWNER: 'shop_owner',
  ADMIN: 'admin',
  DELIVERY: 'delivery',
} as const;

// Where each role lands when it has nowhere specific to go (post-login, guard fallbacks)
export const ROLE_HOME_PATH = {
  [USER_ROLES.CUSTOMER]: '/',
  [USER_ROLES.SHOP_OWNER]: '/dashboard/my-shops',
  [USER_ROLES.ADMIN]: '/admin/dashboard',
  [USER_ROLES.DELIVERY]: '/delivery-dashboard',
};

export const SHOP_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
} as const;

export const ORDER_STATUS = {
  REQUESTED: 'requested',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const;

export const FULFILLMENT_TYPE = {
  DELIVERY: 'delivery',
  PICKUP: 'pickup',
} as const;

export const ORDER_TYPE = {
  SINGLE: 'single',
  LIST: 'list',
} as const;

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PARTIAL: 'partial',
  SUCCESS: 'success',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;

export const PAYMENT_METHODS = {
  RAZORPAY: 'razorpay',
  CASH: 'cash',
  PAY_LATER: 'pay_later',
  UPI: 'upi',
  CARD: 'card',
  BANK_TRANSFER: 'bank_transfer',
} as const;

export const CREDIT_ACCOUNT_STATUS = {
  REQUESTED: 'requested',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
} as const;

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
] as const;

export const HOMEPAGE_CATEGORY_GROUPS = [
  {
    value: 'essentials',
    label: 'Daily Essentials',
    description: 'Grocery, dairy, vegetables, fruits, and meat shops.',
    gradient: 'from-green-400 to-emerald-600',
    categories: ['grocery', 'dairy', 'vegetables_fruits', 'meat_seafood'],
  },
  {
    value: 'electronics_mobile',
    label: 'Electronics & Mobile',
    description: 'Electronics stores and mobile accessory shops.',
    gradient: 'from-sky-400 to-blue-600',
    categories: ['electronics', 'mobile_accessories'],
  },
  {
    value: 'fashion_lifestyle',
    label: 'Fashion & Lifestyle',
    description: 'Clothing, textile, footwear, and jewellery stores.',
    gradient: 'from-pink-400 to-rose-600',
    categories: ['fashion', 'textile', 'footwear', 'jewellery'],
  },
  {
    value: 'health_wellness',
    label: 'Health & Wellness',
    description: 'Pharmacy, ayurveda, fitness, and personal care shops.',
    gradient: 'from-teal-400 to-cyan-600',
    categories: ['pharmacy', 'ayurveda', 'health_fitness', 'personal_care'],
  },
  {
    value: 'baby_kids',
    label: 'Baby & Kids',
    description: 'Baby product stores and family-focused essentials.',
    gradient: 'from-amber-300 to-orange-500',
    categories: ['baby_products'],
  },
  {
    value: 'food_drink',
    label: 'Food & Bakery',
    description: 'Restaurants, dhabas, bakeries, and sweet shops.',
    gradient: 'from-orange-400 to-red-500',
    categories: ['restaurant', 'bakery'],
  },
  {
    value: 'beauty_salon',
    label: 'Beauty & Salon',
    description: 'Salon, grooming, and beauty service providers.',
    gradient: 'from-fuchsia-400 to-pink-600',
    categories: ['salon'],
  },
  {
    value: 'books_stationery',
    label: 'Stationery & Books',
    description: 'Books, stationery, and study supplies.',
    gradient: 'from-violet-400 to-purple-600',
    categories: ['stationery'],
  },
  {
    value: 'home_hardware',
    label: 'Home & Hardware',
    description: 'Furniture, hardware, tools, and home improvement.',
    gradient: 'from-slate-400 to-gray-600',
    categories: ['hardware', 'furniture'],
  },
  {
    value: 'speciality',
    label: 'Speciality Stores',
    description: 'Niche stores, paan, tobacco, and uncategorised shops.',
    gradient: 'from-lime-400 to-green-600',
    categories: ['paan_tobacco', 'other'],
  },
] as const;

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
] as const;

export const GST_SLABS = [
  { value: 0, label: '0% — Exempted (essential goods)' },
  { value: 5, label: '5% — Basic necessities' },
  { value: 12, label: '12% — Standard goods' },
  { value: 18, label: '18% — Most goods & services' },
  { value: 28, label: '28% — Luxury / demerit goods' },
] as const;

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_low', label: 'Price: Low to High' },
  { value: 'price_high', label: 'Price: High to Low' },
  { value: 'distance', label: 'Distance' },
  { value: 'rating', label: 'Rating' },
] as const;

export const ORDER_STATUS_COLORS = {
  requested: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  preparing: 'bg-orange-100 text-orange-800',
  ready_for_pickup: 'bg-teal-100 text-teal-800',
  out_for_delivery: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-800',
} as const;

export const PAYMENT_STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-800',
  partial: 'bg-amber-100 text-amber-800',
  success: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  refunded: 'bg-purple-100 text-purple-800',
} as const;

export const CREDIT_ACCOUNT_STATUS_COLORS = {
  requested: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-slate-100 text-slate-700',
} as const;

export const PRODUCT_CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'grocery', label: 'Grocery' },
  { value: 'electronics', label: 'Electronics' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'restaurant', label: 'Food' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'hardware', label: 'Hardware' },
  { value: 'stationery', label: 'Stationery' },
  { value: 'other', label: 'Other' },
] as const;

