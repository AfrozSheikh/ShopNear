/**
 * Turns compared items into table rows. Every value comes from the item's own
 * data; a missing value stays missing (shown as "Not specified") and nothing
 * is scored or ranked.
 *
 * A row is { key, label, group, values: [{ text, sortValue? }] } with one value
 * per item, in item order. `text: null` means the item has no value.
 */
import { formatCurrency } from './helpers';
import { describeDeliveryPricing } from './deliveryCharge';
import { BUSINESS_CATEGORIES } from './constants';
import { getProductSpecifications } from './catalogInventory';
import { getProductOptions, getVariantCombinations, lowestCombinationPrice } from './productOptions';

export const NOT_SPECIFIED = 'Not specified';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_SHORT = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };

/**
 * One key for the same attribute written differently: "Weight", "WEIGHT",
 * "product_weight" and "Product Weight" all become "weight".
 */
export const normalizeAttribute = (key = '') =>
  String(key)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .replace(/^(product|item)(?=.{3,})/, '');

const present = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);
const text = (v) => (present(v) ? String(v) : null);
const money = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? formatCurrency(Number(v)) : null);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "Mon–Sat" style summary of the days a weekly schedule is open. */
export const openDays = (hours) => {
  if (!hours || typeof hours !== 'object') return null;
  const open = DAYS.filter((d) => hours[d] && !hours[d].closed && (hours[d].open || hours[d].close));
  if (!open.length) return null;
  if (open.length === 7) return 'Every day';
  // Collapse runs of consecutive days.
  const runs = [];
  for (const day of open) {
    const last = runs[runs.length - 1];
    if (last && DAYS.indexOf(day) === DAYS.indexOf(last[last.length - 1]) + 1) last.push(day);
    else runs.push([day]);
  }
  return runs.map((r) => (r.length > 2 ? `${DAY_SHORT[r[0]]}–${DAY_SHORT[r[r.length - 1]]}` : r.map((d) => DAY_SHORT[d]).join(', '))).join(', ');
};

/** Builds rows from per-item value getters, dropping rows no item has data for. */
const buildRows = (items, fields) =>
  fields
    .map((f) => ({ key: f.key, label: f.label, group: f.group || 'Overview', values: items.map((item) => ({ text: f.get(item) ?? null })) }))
    .filter((row) => row.values.some((v) => v.text !== null));

// ── Products ─────────────────────────────────────────────────────────────────
const productPrice = (p) => {
  // Per-combination pricing (size/colour): show the range start, never pick a variant.
  const combos = getVariantCombinations(p).filter((r) => r.isActive !== false);
  const from = combos.length ? lowestCombinationPrice(p) : null;
  if (from !== null && combos.some((r) => Number(r.price) !== from)) return `From ${formatCurrency(from)}`;
  return money(from ?? p.price);
};

export const productRows = (products) => {
  const base = buildRows(products, [
    { key: 'price', label: 'Price', get: productPrice },
    { key: 'mrp', label: 'MRP', get: (p) => (Number(p.mrp) > Number(p.price) ? money(p.mrp) : null) },
    { key: 'discount', label: 'Discount', get: (p) => (Number(p.mrp) > Number(p.price) ? `${Math.round(((p.mrp - p.price) / p.mrp) * 100)}% off MRP` : null) },
    { key: 'availability', label: 'Availability', get: (p) => (p.isInStock ? 'In stock' : 'Out of stock') },
    { key: 'unit', label: 'Sold per', get: (p) => text(p.unit) },
    { key: 'brand', label: 'Brand', get: (p) => text(p.brand) },
    { key: 'category', label: 'Category', get: (p) => text(p.meta?.catalogCategoryName) },
    { key: 'subcategory', label: 'Subcategory', get: (p) => text(p.meta?.catalogSubcategoryName) },
    { key: 'variant', label: 'Variant', get: (p) => text(p.meta?.productVariantName) },
    { key: 'shop', label: 'Sold by', group: 'Seller', get: (p) => text(p.shop?.name) },
    { key: 'city', label: 'City', group: 'Seller', get: (p) => text(p.shop?.address?.city) },
    {
      key: 'delivery', label: 'Delivery', group: 'Seller',
      get: (p) => (p.shop ? (p.shop.isDeliveryAvailable ? `Within ${p.shop.deliveryRadius} km` : 'Pickup only') : null),
    },
  ]);

  // Customer-selectable options (Size, Colour…), matched across products by label.
  const optionKeys = new Map();
  products.forEach((p) => getProductOptions(p).forEach((o) => {
    const key = normalizeAttribute(o.label);
    if (!optionKeys.has(key)) optionKeys.set(key, o.label);
  }));
  const options = [...optionKeys.entries()].map(([key, label]) => ({
    key: `option:${key}`, label, group: 'Options',
    values: products.map((p) => {
      const o = getProductOptions(p).find((x) => normalizeAttribute(x.label) === key);
      return { text: o ? o.values.join(' / ') : null };
    }),
  }));

  // Specifications, matched across products by normalised key.
  const specs = products.map((p) => getProductSpecifications(p));
  const specKeys = new Map();
  specs.forEach((list) => list.forEach((s) => {
    const key = normalizeAttribute(s.key || s.label);
    if (key && !specKeys.has(key) && !optionKeys.has(key)) specKeys.set(key, s.label);
  }));
  const specRows = [...specKeys.entries()].map(([key, label]) => ({
    key: `spec:${key}`, label, group: 'Specifications',
    values: specs.map((list) => {
      const s = list.find((x) => normalizeAttribute(x.key || x.label) === key);
      return { text: s ? text(s.value) : null };
    }),
  }));

  return [...base, ...options, ...specRows];
};

// ── Services ─────────────────────────────────────────────────────────────────
// Values of SERVICE_TYPE and BUSINESS_TYPE in bd/src/config/constants.js.
const SERVICE_TYPE_LABELS = { visit_shop: 'At the shop', home_service: 'At your home', both: 'At the shop or at home' };
const BUSINESS_TYPES = [
  { value: 'retail_store', label: 'Retail store' },
  { value: 'service_center', label: 'Service centre' },
  { value: 'hybrid', label: 'Shop and services' },
];

export const serviceRows = (services) =>
  buildRows(services, [
    {
      key: 'price', label: 'Price',
      get: (s) => {
        const discounted = s.discountPrice && s.discountPrice < s.basePrice;
        const price = money(discounted ? s.discountPrice : s.basePrice);
        return price && s.items?.length > 1 ? `From ${price}` : price;
      },
    },
    { key: 'regularPrice', label: 'Regular price', get: (s) => (s.discountPrice && s.discountPrice < s.basePrice ? money(s.basePrice) : null) },
    { key: 'duration', label: 'Duration', get: (s) => (s.durationMinutes ? `${s.durationMinutes} min` : null) },
    { key: 'category', label: 'Category', get: (s) => text(s.categoryDetails?.name || s.category) },
    { key: 'where', label: 'Where', get: (s) => SERVICE_TYPE_LABELS[s.serviceType] || text(s.serviceType) },
    {
      key: 'options', label: 'Options',
      get: (s) => (s.items?.length ? s.items.map((i) => `${i.name}${money(i.discountPrice && i.discountPrice < i.basePrice ? i.discountPrice : i.basePrice) ? ` (${money(i.discountPrice && i.discountPrice < i.basePrice ? i.discountPrice : i.basePrice)})` : ''}`).join(' / ') : null),
    },
    { key: 'days', label: 'Open days', get: (s) => openDays(s.availabilityHours) },
    { key: 'provider', label: 'Provider', group: 'Provider', get: (s) => text(s.shop?.name) || (s.shop ? null : 'Independent provider') },
    { key: 'city', label: 'City', group: 'Provider', get: (s) => text(s.shop?.address?.city || s.address?.city) },
  ]);

// ── Shops ────────────────────────────────────────────────────────────────────
const label = (list, value) => list.find((x) => x.value === value)?.label || text(value);

export const shopRows = (shops) =>
  buildRows(shops, [
    { key: 'category', label: 'Category', get: (s) => label(BUSINESS_CATEGORIES, s.businessCategory) },
    { key: 'type', label: 'Business type', get: (s) => label(BUSINESS_TYPES, s.businessType) },
    { key: 'city', label: 'City', get: (s) => [s.address?.city, s.address?.state].filter(Boolean).join(', ') || null },
    { key: 'delivery', label: 'Delivery', group: 'Ordering', get: (s) => (s.isDeliveryAvailable ? `Within ${s.deliveryRadius} km` : 'Pickup only') },
    { key: 'deliveryCharge', label: 'Delivery charge', group: 'Ordering', get: (s) => (s.isDeliveryAvailable ? describeDeliveryPricing(s) : null) },
    { key: 'minOrder', label: 'Minimum order', group: 'Ordering', get: (s) => (Number(s.minOrderAmount) > 0 ? formatCurrency(Number(s.minOrderAmount)) : null) },
    { key: 'days', label: 'Open days', group: 'Ordering', get: (s) => openDays(s.businessHours) },
    { key: 'products', label: 'Products listed', group: 'On Buyntra', get: (s) => plural(s.productCount || 0, 'product') },
    { key: 'services', label: 'Services listed', group: 'On Buyntra', get: (s) => plural(s.serviceCount || 0, 'service') },
  ]);

export const ROW_BUILDERS = { products: productRows, services: serviceRows, shops: shopRows };

// ── Differences and common ground ────────────────────────────────────────────
/** True when items disagree, including when only some of them have a value. */
export const rowDiffers = (row) => new Set(row.values.map((v) => v.text ?? NOT_SPECIFIED)).size > 1;

/** Rows every item has, with the same value: "what they have in common". */
export const commonRows = (rows) => rows.filter((r) => r.values.every((v) => v.text !== null) && !rowDiffers(r));
