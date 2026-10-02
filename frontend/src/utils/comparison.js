/**
 * Turns a comparison payload (GET /api/v1/compare/:type/:segment) into table
 * rows, summaries and page text. Shared by the client page and the server-
 * rendered view, so both always show the same thing — plain JS, no React.
 *
 * Rules: every value comes from the payload. A missing value stays null and is
 * shown as "Not specified"; a row where no item has a value is dropped. No
 * scores, winners or recommendations.
 */
import { COMPARISON_SEPARATOR, COMPARISON_TYPES } from '../config/comparison';
import { businessCategoryLabel, cleanPlaceName } from './locationUrls';

export const NOT_SPECIFIED = 'Not specified';

/* ── URLs ──────────────────────────────────────────────────────────────── */

/**
 * The comparison URL for a set of item keys. Sorted, so the order things were
 * picked in never creates a second URL for the same comparison. (The API
 * answers with the canonical slug-based path, which the page then uses.)
 */
export const buildComparePath = (type, keys) =>
  `/compare/${type}/${[...new Set(keys.map(String))].sort().join(COMPARISON_SEPARATOR)}`;

/* ── Normalization ─────────────────────────────────────────────────────── */

/**
 * One key per attribute however it was typed: "Weight", "WEIGHT" and
 * "weight " all become "weight". Same rule as the backend's specificationKey.
 */
export const normalizeAttribute = (label) =>
  String(label ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '');

const comparable = (display) =>
  display == null ? null : String(display).trim().toLowerCase().replace(/\s+/g, ' ');

/* ── Formatting (display only; stored values are never changed) ────────── */

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (value) => (Number.isFinite(Number(value)) && value !== null ? inr.format(Number(value)) : null);

export const formatPriceRange = (range) => {
  if (!range) return null;
  const min = formatPrice(range.min);
  const max = formatPrice(range.max);
  return range.min === range.max ? min : `${min} – ${max}`;
};

export const formatDuration = (minutes) => {
  const total = Number(minutes);
  if (!Number.isFinite(total) || total <= 0) return null;
  if (total >= 1440 && total % 1440 === 0) {
    const days = total / 1440;
    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
};

const formatYesNo = (value) => (value === true ? 'Yes' : value === false ? 'No' : null);

const formatCount = (n, one, many = `${one}s`) =>
  Number.isFinite(n) ? `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}` : null;

const formatRating = (rating) =>
  rating ? `${Number(rating.value).toFixed(1)} / 5 (${formatCount(rating.count, 'rating')})` : null;

const formatMonthYear = (date) => {
  const d = date ? new Date(date) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : null;
};

/** Any stored attribute value as text: arrays as "M / L / XL", objects as "k: v". */
export const formatAttributeValue = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return formatYesNo(value);
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  if (Array.isArray(value)) {
    const parts = value.map(formatAttributeValue).filter(Boolean);
    return parts.length ? parts.join(' / ') : null;
  }
  if (typeof value === 'object') {
    const parts = Object.entries(value)
      .map(([k, v]) => {
        const text = formatAttributeValue(v);
        return text ? `${k}: ${text}` : null;
      })
      .filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }
  return String(value).trim() || null;
};

const SERVICE_TYPES = {
  home_service: 'Home service',
  visit_shop: 'Visit shop',
  both: 'Home service or visit shop',
};

const BUSINESS_TYPES = {
  retail_store: 'Retail store',
  service_center: 'Service centre',
  hybrid: 'Store and services',
};

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const DAY_SHORT = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };

/** "Mon–Sat 09:00–21:00 · Sun closed", grouping consecutive days with the same hours. */
export const summarizeHours = (hours) => {
  if (!hours || typeof hours !== 'object') return null;
  const slot = (day) => {
    const h = hours[day];
    if (!h) return null;
    if (h.closed) return 'closed';
    return h.open && h.close ? `${h.open}–${h.close}` : null;
  };
  const slots = DAYS.map((day) => ({ day, slot: slot(day) }));
  if (slots.every((s) => s.slot === null)) return null;

  const groups = [];
  for (const s of slots) {
    const last = groups[groups.length - 1];
    if (last && last.slot === s.slot) last.to = s.day;
    else groups.push({ from: s.day, to: s.day, slot: s.slot });
  }
  return groups
    .filter((g) => g.slot !== null)
    .map((g) => {
      const days = g.from === g.to ? DAY_SHORT[g.from] : `${DAY_SHORT[g.from]}–${DAY_SHORT[g.to]}`;
      return `${days} ${g.slot}`;
    })
    .join(' · ');
};

const placeOf = (item) =>
  [item.city, item.state].filter(Boolean).map(cleanPlaceName).join(', ') || null;

/* ── Field definitions per entity type ─────────────────────────────────── */

// Each field: { key, label, group, value(item) => display text or null }.
// The table renders whatever rows come out; it knows nothing about products.
const FIELDS = {
  products: [
    { key: 'price', label: 'Price at local shops', group: 'Price', value: (i) => formatPriceRange(i.price) },
    { key: 'mrp', label: 'MRP', group: 'Price', value: (i) => formatPrice(i.mrp) },
    { key: 'shops', label: 'Sold by', group: 'Availability', value: (i) => formatCount(i.shopCount, 'shop') },
    { key: 'brand', label: 'Brand', group: 'Overview', value: (i) => i.brand },
    { key: 'category', label: 'Category', group: 'Overview', value: (i) => [i.category?.name, i.subcategory?.name].filter(Boolean).join(' › ') || null },
    { key: 'type', label: 'Product type', group: 'Overview', value: (i) => i.productType },
    { key: 'unit', label: 'Pack / unit', group: 'Overview', value: (i) => i.unit },
    { key: 'variants', label: 'Variants', group: 'Overview', value: (i) => formatAttributeValue(i.variants) },
  ],
  services: [
    { key: 'price', label: 'Price', group: 'Price', value: (i) => formatPrice(i.price) },
    { key: 'regular', label: 'Regular price', group: 'Price', value: (i) => formatPrice(i.regularPrice) },
    { key: 'duration', label: 'Duration', group: 'Overview', value: (i) => formatDuration(i.durationMinutes) },
    { key: 'type', label: 'Where', group: 'Overview', value: (i) => SERVICE_TYPES[i.serviceType] || null },
    { key: 'category', label: 'Category', group: 'Overview', value: (i) => i.category },
    { key: 'provider', label: 'Provider', group: 'Overview', value: (i) => i.provider?.name || (i.provider === null ? 'Independent provider' : null) },
    { key: 'city', label: 'City', group: 'Location', value: (i) => (i.city ? cleanPlaceName(i.city) : null) },
    { key: 'rating', label: 'Rating', group: 'Reviews', value: (i) => formatRating(i.rating) },
    { key: 'bookings', label: 'Bookings', group: 'Reviews', value: (i) => formatCount(i.totalBookings, 'booking') },
  ],
  shops: [
    { key: 'category', label: 'Category', group: 'Overview', value: (i) => (i.businessCategory ? businessCategoryLabel(i.businessCategory) : null) },
    { key: 'type', label: 'Business type', group: 'Overview', value: (i) => BUSINESS_TYPES[i.businessType] || null },
    { key: 'location', label: 'Location', group: 'Location', value: placeOf },
    { key: 'hours', label: 'Opening hours', group: 'Location', value: (i) => summarizeHours(i.businessHours) },
    { key: 'products', label: 'Products listed', group: 'Catalogue', value: (i) => formatCount(i.productCount, 'product') },
    { key: 'services', label: 'Services listed', group: 'Catalogue', value: (i) => formatCount(i.serviceCount, 'service') },
    { key: 'delivery', label: 'Delivery', group: 'Delivery', value: (i) => formatYesNo(i.isDeliveryAvailable) },
    { key: 'radius', label: 'Delivery radius', group: 'Delivery', value: (i) => (i.deliveryRadius != null ? `${i.deliveryRadius} km` : null) },
    { key: 'charge', label: 'Delivery charge', group: 'Delivery', value: (i) => (i.deliveryCharge === 0 ? 'Free' : formatPrice(i.deliveryCharge)) },
    { key: 'minOrder', label: 'Minimum order', group: 'Delivery', value: (i) => formatPrice(i.minOrderAmount) },
    { key: 'home', label: 'Home service', group: 'Delivery', value: (i) => formatYesNo(i.isHomeServiceAvailable) },
    { key: 'rating', label: 'Rating', group: 'Reviews', value: (i) => formatRating(i.rating) },
    { key: 'verified', label: 'Verified since', group: 'Reviews', value: (i) => formatMonthYear(i.verifiedAt) },
  ],
};

/* ── Rows ──────────────────────────────────────────────────────────────── */

const makeRow = ({ key, label, group }, values) => {
  const raw = values.map(comparable);
  const present = raw.filter((v) => v !== null);
  return {
    key,
    label,
    group,
    values,
    // Different when the values that exist disagree, or some item lacks one.
    isDifferent: present.length > 0 && (new Set(present).size > 1 || present.length < values.length),
  };
};

/**
 * Attributes (and selectable options) that at least one item has, as one row
 * per normalized key, ordered by how many items share them.
 */
export const getComparableAttributes = (items, pick) => {
  const byKey = new Map();
  items.forEach((item, index) => {
    for (const entry of pick(item) || []) {
      const key = normalizeAttribute(entry.key || entry.label);
      if (!key) continue;
      if (!byKey.has(key)) byKey.set(key, { key, label: entry.label, values: Array(items.length).fill(null) });
      const row = byKey.get(key);
      if (row.values[index] === null) row.values[index] = formatAttributeValue(entry.value ?? entry.values);
    }
  });
  return [...byKey.values()].sort(
    (a, b) => b.values.filter(Boolean).length - a.values.filter(Boolean).length
  );
};

/**
 * All table rows for a comparison, with rows nobody has a value for removed.
 * @returns {Array<{key, label, group, values: (string|null)[], isDifferent: boolean}>}
 */
export const normalizeComparisonData = (type, items) => {
  const rows = (FIELDS[type] || []).map((field) => makeRow(field, items.map((item) => field.value(item) ?? null)));

  if (type === 'products') {
    getComparableAttributes(items, (i) => i.options).forEach((a) =>
      rows.push(makeRow({ key: `option:${a.key}`, label: a.label, group: 'Options' }, a.values))
    );
    getComparableAttributes(items, (i) => i.attributes).forEach((a) =>
      rows.push(makeRow({ key: `spec:${a.key}`, label: a.label, group: 'Specifications' }, a.values))
    );
  }

  return rows.filter((row) => row.values.some((v) => v !== null));
};

/** Rows where every item has the same value. */
export const getSimilarities = (rows) =>
  rows.filter((row) => !row.isDifferent && row.values.length > 1 && row.values.every((v) => v !== null));

/** Rows where the items differ. */
export const getDifferences = (rows) => rows.filter((row) => row.isDifferent);

/* ── Page text (factual, short) ────────────────────────────────────────── */

export const comparisonHeading = (items) => items.map((i) => i.name).join(' vs ');

const TITLE_SUFFIX = {
  products: 'Compare Price & Specifications',
  services: 'Compare Price & Duration',
  shops: 'Compare Shops',
};

const listNames = (items) =>
  items.length <= 2
    ? items.map((i) => i.name).join(' and ')
    : `${items.slice(0, -1).map((i) => i.name).join(', ')} and ${items[items.length - 1].name}`;

/** <title>, meta description and intro line, from the payload only. */
export const comparisonMeta = (comparison) => {
  const { type, items, context = {} } = comparison;
  const heading = comparisonHeading(items);
  const names = listNames(items);
  let description;
  let intro;

  if (type === 'products') {
    const where = context.subcategory?.name ? ` in ${context.subcategory.name}` : '';
    description = `Compare ${names}${where} side by side: price at local shops, brand, pack size and specifications on Buyntra.`;
    intro = `Compare ${names} by price at local shops, brand and the specifications listed in the Buyntra catalogue.`;
  } else if (type === 'services') {
    const city = context.city ? ` in ${cleanPlaceName(context.city)}` : '';
    description = `Compare ${names}${city} side by side: price, duration, provider and ratings on Buyntra.`;
    intro = `Compare ${names} by price, duration, where the service is done and the provider offering it.`;
  } else {
    const city = context.city ? ` in ${cleanPlaceName(context.city)}` : '';
    description = `Compare ${names}${city} side by side: category, opening hours, delivery and what each shop lists on Buyntra.`;
    intro = `Compare ${names} by category, opening hours, delivery options and how many products and services each lists.`;
  }

  return {
    heading,
    title: `${heading} – ${TITLE_SUFFIX[type] || 'Compare'}`,
    description,
    intro,
    typeLabel: COMPARISON_TYPES[type]?.label || 'Items',
  };
};
