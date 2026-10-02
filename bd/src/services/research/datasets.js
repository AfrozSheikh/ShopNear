/**
 * The research topics' calculations. Each dataset reads aggregated rows from
 * the database, applies the thresholds in config/research.js and returns a
 * result that can be frozen into a report version:
 *
 *   { dataStart, dataEnd, sample, columns, rows, suppressed, findings,
 *     comparisons, series, chart, methodology, limitations, notes }
 *
 * `rows` only ever contains groups that cleared every threshold; groups that
 * did not are listed in `suppressed` by label and reason, with no figures.
 * Findings are observations phrased with their own sample ("… across 12
 * listings from 4 shops"), never claims about people's preferences.
 */
import mongoose from 'mongoose';
import Shop from '../../models/Shop.js';
import Product from '../../models/Product.js';
import Order from '../../models/Order.js';
import MarketDailyStat from '../../models/MarketDailyStat.js';
import productProjectionService from '../projections/productProjectionService.js';
import { SHOP_STATUS, ORDER_STATUS } from '../../config/constants.js';
import { RESEARCH_THRESHOLDS as T, RESEARCH_TOPICS, DATA_SOURCES } from '../../config/research.js';
import { canonicalPlace, locationSlug } from '../../utils/locationNames.js';
import {
  applyThresholds,
  change,
  completeMonths,
  monthKey,
  percentage,
  previousPeriod,
  summarizePrices,
} from '../../utils/researchStats.js';

const inr = (v) => (v == null ? '—' : `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const day = (d) => new Date(d).toISOString().slice(0, 10);
const labelOf = (value) => String(value || 'Other').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const idMatch = (id) => {
  const values = [String(id)];
  if (mongoose.isValidObjectId(id)) values.push(new mongoose.Types.ObjectId(String(id)));
  return { $in: values };
};

/** Approved, active shops (optionally in one place) with their canonical place key. */
const loadShops = async (scope = {}) => {
  const shops = await Shop.find(
    { status: SHOP_STATUS.APPROVED, isActive: true },
    { 'address.city': 1, 'address.state': 1, businessCategory: 1 }
  ).lean();
  return shops
    .map((s) => {
      const place = canonicalPlace(s.address?.state, s.address?.city);
      return {
        _id: s._id,
        businessCategory: s.businessCategory,
        stateSlug: locationSlug(place.state),
        citySlug: locationSlug(place.city),
        placeName: place.city && place.state ? `${place.city}, ${place.state}` : null,
      };
    })
    .filter((s) => (!scope.stateSlug || s.stateSlug === scope.stateSlug) && (!scope.citySlug || s.citySlug === scope.citySlug));
};

/**
 * Publicly visible listings of those shops, with the price a visitor sees
 * first (the lowest active option price for per-option listings) and stock
 * from the inventory, exactly as the product pages show them.
 */
export const loadListings = async (shops, { catalogCategoryId } = {}) => {
  if (!shops.length) return [];
  await productProjectionService.ensureBackfillCoverage();
  const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();
  const rows = await Product.aggregate([
    {
      $match: {
        isActive: true,
        shop: { $in: shops.map((s) => s._id) },
        ...visibilityMatch,
        ...(catalogCategoryId ? { 'meta.catalogCategoryId': idMatch(catalogCategoryId) } : {}),
      },
    },
    { $lookup: { from: 'inventories', localField: '_id', foreignField: 'product', as: 'inventory' } },
    {
      $project: {
        shop: 1,
        price: 1,
        variantCombinations: 1,
        categoryId: '$meta.catalogCategoryId',
        categoryName: '$meta.catalogCategoryName',
        subcategoryId: '$meta.catalogSubcategoryId',
        subcategoryName: '$meta.catalogSubcategoryName',
        available: { $ifNull: [{ $first: '$inventory.availableQuantity' }, 0] },
      },
    },
  ]);
  const shopById = new Map(shops.map((s) => [String(s._id), s]));
  return rows.map((r) => {
    const options = (r.variantCombinations || []).filter((c) => c.isActive !== false && Number(c.price) > 0).map((c) => Number(c.price));
    return {
      shop: String(r.shop),
      cityKey: `${shopById.get(String(r.shop))?.stateSlug}/${shopById.get(String(r.shop))?.citySlug}`,
      price: options.length ? Math.min(...options) : Number(r.price),
      inStock: r.available > 0,
      categoryId: r.categoryId ? String(r.categoryId) : null,
      categoryName: r.categoryName || null,
      subcategoryId: r.subcategoryId ? String(r.subcategoryId) : null,
      subcategoryName: r.subcategoryName || null,
    };
  });
};

const groupBy = (items, keyOf) => {
  const map = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!key) continue;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
};

const placeText = (scope) => (scope.placeName ? ` in ${scope.placeName}` : '');
const commonListingLimitations = [
  'Covers only shops listed on Buyntra and the products they publish, not the wider offline market.',
  'Prices and stock are entered by the shops themselves and are not verified in store.',
];

// ── listed-prices ────────────────────────────────────────────────────────

const listedPrices = async ({ scope }) => {
  const shops = await loadShops(scope);
  const listings = (await loadListings(shops, scope)).filter((l) => l.subcategoryId && l.price > 0);
  const groups = [...groupBy(listings, (l) => l.subcategoryId).entries()].map(([key, items]) => ({
    key,
    label: `${items[0].subcategoryName || 'Unnamed'}${items[0].categoryName ? ` (${items[0].categoryName})` : ''}`,
    listings: items.length,
    shops: new Set(items.map((i) => i.shop)).size,
    ...summarizePrices(items.map((i) => i.price)),
  }));
  const { visible, suppressed } = applyThresholds(groups, [
    { field: 'listings', min: T.minListingsPerPriceGroup, reason: `fewer than ${T.minListingsPerPriceGroup} listings` },
    { field: 'shops', min: T.minShopsPerGroup, reason: `fewer than ${T.minShopsPerGroup} shops` },
  ]);
  visible.sort((a, b) => b.listings - a.listings);
  const today = new Date();
  return {
    dataStart: today,
    dataEnd: today,
    sample: { listings: listings.length, shops: new Set(listings.map((l) => l.shop)).size },
    columns: [
      { key: 'label', label: 'Product type' },
      { key: 'listings', label: 'Listings', unit: 'count' },
      { key: 'shops', label: 'Shops', unit: 'count' },
      { key: 'min', label: 'Lowest', unit: 'INR' },
      { key: 'p25', label: '25th percentile', unit: 'INR' },
      { key: 'median', label: 'Median', unit: 'INR' },
      { key: 'p75', label: '75th percentile', unit: 'INR' },
      { key: 'max', label: 'Highest', unit: 'INR' },
    ],
    rows: visible.map(({ key, label, listings: n, shops: s, min, p25, median, p75, max }) => ({ key, label, listings: n, shops: s, min, p25, median, p75, max })),
    suppressed,
    findings: visible.slice(0, 6).map((g) =>
      `${g.label}: median listed price ${inr(g.median)} across ${plural(g.listings, 'listing')} from ${plural(g.shops, 'shop')}; the middle half of listings were priced between ${inr(g.p25)} and ${inr(g.p75)}.`),
    chart: { type: 'bar', x: 'label', y: 'median', yLabel: 'Median listed price (INR)' },
    methodology: [
      `Every product listing published${placeText(scope)} by an approved, active shop on ${day(today)} was included, grouped by its catalogue product type (subcategory). Listings without a catalogue product type were left out.`,
      'For listings sold in several options, the lowest active option price (the "from" price shown on the product page) was used; otherwise the listing price.',
      'Quartiles use linear interpolation (the same method as Excel PERCENTILE.INC). Prices are in Indian rupees as listed, including any taxes the shop includes.',
      `A product type is reported only with at least ${T.minListingsPerPriceGroup} listings from at least ${T.minShopsPerGroup} different shops.`,
    ],
    limitations: [
      ...commonListingLimitations,
      'A single day\'s listings: this is a snapshot, not a trend.',
      'Each listing counts once regardless of how many units sell, so the median describes what is offered, not what is bought.',
    ],
  };
};

// ── stock-availability ───────────────────────────────────────────────────

const stockAvailability = async ({ scope }) => {
  const shops = await loadShops(scope);
  const listings = (await loadListings(shops, scope)).filter((l) => l.categoryId);
  const groups = [...groupBy(listings, (l) => l.categoryId).entries()].map(([key, items]) => {
    const inStock = items.filter((i) => i.inStock).length;
    return {
      key,
      label: items[0].categoryName || 'Unnamed category',
      listings: items.length,
      shops: new Set(items.map((i) => i.shop)).size,
      inStock,
      inStockPercent: percentage(inStock, items.length),
    };
  });
  const { visible, suppressed } = applyThresholds(groups, [
    { field: 'listings', min: T.minListingsPerAvailabilityGroup, reason: `fewer than ${T.minListingsPerAvailabilityGroup} listings` },
    { field: 'shops', min: T.minShopsPerGroup, reason: `fewer than ${T.minShopsPerGroup} shops` },
  ]);
  visible.sort((a, b) => b.listings - a.listings);
  const today = new Date();
  return {
    dataStart: today,
    dataEnd: today,
    sample: { listings: listings.length, shops: new Set(listings.map((l) => l.shop)).size },
    columns: [
      { key: 'label', label: 'Category' },
      { key: 'listings', label: 'Listings', unit: 'count' },
      { key: 'shops', label: 'Shops', unit: 'count' },
      { key: 'inStock', label: 'In stock', unit: 'count' },
      { key: 'inStockPercent', label: 'In stock', unit: '%' },
    ],
    rows: visible,
    suppressed,
    findings: visible.slice(0, 6).map((g) =>
      `${g.label}: ${g.inStockPercent}% of ${plural(g.listings, 'listed product')} (${g.inStock}) from ${plural(g.shops, 'shop')} were in stock on ${day(today)}.`),
    chart: { type: 'bar', x: 'label', y: 'inStockPercent', yLabel: 'Listings in stock (%)' },
    methodology: [
      `Every product listing published${placeText(scope)} by an approved, active shop on ${day(today)} was included, grouped by catalogue category.`,
      'A listing counts as in stock when the shop\'s inventory shows at least one unit available, the same rule the product pages use.',
      `A category is reported only with at least ${T.minListingsPerAvailabilityGroup} listings from at least ${T.minShopsPerGroup} different shops.`,
    ],
    limitations: [...commonListingLimitations, 'Stock changes during the day; this is the state when the report was generated.'],
  };
};

// ── local-shop-supply ────────────────────────────────────────────────────

const localShopSupply = async ({ scope }) => {
  const shops = await loadShops(scope);
  const total = shops.length;
  const today = new Date();
  const base = {
    dataStart: today,
    dataEnd: today,
    sample: { shops: total },
    columns: [
      { key: 'label', label: 'Shop category' },
      { key: 'shops', label: 'Shops', unit: 'count' },
      { key: 'share', label: 'Share of shops', unit: '%' },
    ],
    chart: { type: 'bar', x: 'label', y: 'shops', yLabel: 'Shops (count)' },
    methodology: [
      `All approved, active shops listed on Buyntra${placeText(scope)} on ${day(today)}, by the business category each shop registered under.`,
      'Place names are normalised (spelling variants and former names are merged into the official name) before counting.',
      `Categories with fewer than ${T.minShopsPerGroup} shops are combined into "Other categories"; places with fewer than ${T.minShopsPerPlace} shops are not reported.`,
    ],
    limitations: [
      'Counts only shops that have joined Buyntra, not every shop in the area.',
      'Each shop has one registered category, even if it sells across several.',
    ],
  };
  if (total < T.minShopsPerPlace) {
    return { ...base, rows: [], suppressed: [{ key: 'place', label: scope.placeName || 'This place', reason: `fewer than ${T.minShopsPerPlace} shops listed` }], findings: [] };
  }
  const counts = [...groupBy(shops, (s) => s.businessCategory || 'other').entries()].map(([key, items]) => ({ key, label: labelOf(key), shops: items.length }));
  const big = counts.filter((c) => c.shops >= T.minShopsPerGroup);
  const small = counts.filter((c) => c.shops < T.minShopsPerGroup);
  const otherCount = small.reduce((n, c) => n + c.shops, 0);
  const rows = [...big, ...(otherCount >= T.minShopsPerGroup ? [{ key: 'other-combined', label: `Other categories (${small.length})`, shops: otherCount }] : [])]
    .map((r) => ({ ...r, share: percentage(r.shops, total) }))
    .sort((a, b) => b.shops - a.shops);
  return {
    ...base,
    rows,
    suppressed: otherCount && otherCount < T.minShopsPerGroup ? [{ key: 'other', label: 'Other categories', reason: `fewer than ${T.minShopsPerGroup} shops combined` }] : [],
    findings: rows.slice(0, 5).map((r) => `${r.label}: ${plural(r.shops, 'shop')}, ${r.share}% of the ${total} shops listed${placeText(scope)}.`),
  };
};

// ── order-demand ─────────────────────────────────────────────────────────

/** Completed, non-refunded orders in [start, end], optionally from shops in one place. */
const completedOrders = async (start, end, shopIds) => Order.aggregate([
  {
    $match: {
      status: ORDER_STATUS.COMPLETED,
      paymentStatus: { $ne: 'refunded' },
      createdAt: { $gte: new Date(start), $lte: new Date(end) },
      ...(shopIds ? { shop: { $in: shopIds } } : {}),
    },
  },
  { $project: { customer: 1, createdAt: 1, items: { product: 1, quantity: 1 } } },
]);

const orderDemand = async ({ scope, periodStart, periodEnd }) => {
  if (!periodStart || !periodEnd) throw new Error('This topic needs a period.');
  const place = scope.citySlug || scope.stateSlug;
  const shopIds = place ? (await loadShops(scope)).map((s) => s._id) : null;
  const orders = await completedOrders(periodStart, periodEnd, shopIds);

  // Category of each ordered product, from its catalogue entry today.
  const productIds = [...new Set(orders.flatMap((o) => o.items.map((i) => String(i.product))))];
  const products = productIds.length
    ? await Product.find({ _id: { $in: productIds } }, { 'meta.catalogCategoryId': 1, 'meta.catalogCategoryName': 1 }).lean()
    : [];
  const categoryOf = new Map(products.map((p) => {
    const meta = p.meta instanceof Map ? Object.fromEntries(p.meta) : (p.meta || {});
    return [String(p._id), meta.catalogCategoryId ? { id: String(meta.catalogCategoryId), name: meta.catalogCategoryName } : null];
  }));

  const byCategory = new Map();
  for (const order of orders) {
    for (const item of order.items) {
      const cat = categoryOf.get(String(item.product));
      if (!cat) continue;
      if (!byCategory.has(cat.id)) byCategory.set(cat.id, { key: cat.id, label: cat.name || 'Unnamed category', orders: new Set(), customers: new Set(), units: 0 });
      const g = byCategory.get(cat.id);
      g.orders.add(String(order._id));
      g.customers.add(String(order.customer));
      g.units += Number(item.quantity) || 0;
    }
  }
  const groups = [...byCategory.values()].map((g) => ({ key: g.key, label: g.label, orders: g.orders.size, customers: g.customers.size, units: g.units }));
  const thresholds = [
    { field: 'orders', min: T.minOrdersPerGroup, reason: `fewer than ${T.minOrdersPerGroup} orders` },
    { field: 'customers', min: T.minCustomersPerGroup, reason: `fewer than ${T.minCustomersPerGroup} customers (privacy)` },
  ];
  const { visible, suppressed } = applyThresholds(groups, thresholds);
  const totalOrders = orders.length;
  const totalCustomers = new Set(orders.map((o) => String(o.customer))).size;
  visible.forEach((g) => { g.shareOfOrders = percentage(g.orders, totalOrders); });
  visible.sort((a, b) => b.orders - a.orders);

  // Month by month, complete months only, each month on its own thresholds.
  const months = completeMonths(periodStart, periodEnd);
  const monthly = months.map((m) => {
    const inMonth = orders.filter((o) => monthKey(o.createdAt) === m);
    return { key: m, label: m, orders: inMonth.length, customers: new Set(inMonth.map((o) => String(o.customer))).size };
  });
  const monthsVisible = applyThresholds(monthly, thresholds);
  const trendAllowed = monthsVisible.visible.length >= T.minMonthsForTrend && monthsVisible.suppressed.length === 0;

  // The same-length period before, on the same rules.
  const prev = previousPeriod(periodStart, periodEnd);
  const prevOrders = await completedOrders(prev.start, prev.end, shopIds);
  const prevCustomers = new Set(prevOrders.map((o) => String(o.customer))).size;
  const comparable = totalOrders >= T.minOrdersPerGroup && totalCustomers >= T.minCustomersPerGroup
    && prevOrders.length >= T.minOrdersPerGroup && prevCustomers >= T.minCustomersPerGroup;
  const comparisons = comparable
    ? [{ metric: 'Completed orders', previousPeriod: `${day(prev.start)} – ${day(prev.end)}`, currentPeriod: `${day(periodStart)} – ${day(periodEnd)}`, ...change(prevOrders.length, totalOrders) }]
    : [];

  const findings = [];
  if (totalOrders >= T.minOrdersPerGroup && totalCustomers >= T.minCustomersPerGroup) {
    findings.push(`${plural(totalOrders, 'completed order')} from ${plural(totalCustomers, 'customer')} were placed${placeText(scope)} between ${day(periodStart)} and ${day(periodEnd)}.`);
  }
  visible.slice(0, 5).forEach((g) => findings.push(`${g.label} products were in ${g.shareOfOrders}% of completed orders (${g.orders} of ${totalOrders}).`));
  if (comparisons.length) {
    const c = comparisons[0];
    findings.push(`Completed orders went from ${c.previous} in the previous period to ${c.current}${c.percent == null ? '' : ` (${c.percent > 0 ? '+' : ''}${c.percent}%)`}.`);
  }

  return {
    dataStart: new Date(periodStart),
    dataEnd: new Date(periodEnd),
    sample: { orders: totalOrders, customers: totalCustomers },
    columns: [
      { key: 'label', label: 'Product category' },
      { key: 'orders', label: 'Orders', unit: 'count' },
      { key: 'shareOfOrders', label: 'Share of orders', unit: '%' },
      { key: 'units', label: 'Units', unit: 'count' },
    ],
    rows: visible.map(({ key, label, orders: o, shareOfOrders, units }) => ({ key, label, orders: o, shareOfOrders, units })),
    suppressed: [...suppressed, ...(comparable ? [] : [{ key: 'comparison', label: 'Comparison with the previous period', reason: 'too few orders or customers in one of the periods' }])],
    findings,
    comparisons,
    series: trendAllowed ? [{ key: 'orders', label: 'Completed orders per month', points: monthsVisible.visible.map((m) => ({ x: m.key, y: m.orders })) }] : [],
    chart: trendAllowed
      ? { type: 'bar', series: 'orders', x: 'x', y: 'y', yLabel: 'Completed orders (count)', xLabel: 'Month (UTC)' }
      : { type: 'bar', x: 'label', y: 'orders', yLabel: 'Completed orders (count)' },
    notes: trendAllowed ? [] : [`No month-by-month trend: it needs ${T.minMonthsForTrend} complete months that each clear the thresholds.`],
    methodology: [
      `Orders placed${placeText(scope)} between ${day(periodStart)} and ${day(periodEnd)} (UTC) that were completed. Cancelled, rejected, still-open and refunded orders are excluded.`,
      'An order counts towards every product category it contains, so category shares can add up to more than 100%. Units are the quantities ordered.',
      'Each product\'s category is its current catalogue category; products without one are not counted in the category table.',
      `A category, a month or a comparison is reported only with at least ${T.minOrdersPerGroup} orders from at least ${T.minCustomersPerGroup} different customers. Only complete calendar months are used.`,
      'The comparison uses the period of the same length immediately before, under the same rules.',
    ],
    limitations: [
      'Covers orders placed through Buyntra only, not purchases made directly in shops.',
      'Order counts reflect which shops have joined Buyntra at the time, so growth in shops raises orders too.',
    ],
  };
};

// ── price-trends ─────────────────────────────────────────────────────────

const priceTrends = async ({ scope, periodStart, periodEnd }) => {
  if (!periodStart || !periodEnd) throw new Error('This topic needs a period.');
  const cityKey = scope.citySlug ? `${scope.stateSlug}/${scope.citySlug}` : 'all';
  const stats = await MarketDailyStat.find({
    citySlug: cityKey,
    day: { $gte: day(periodStart), $lte: day(periodEnd) },
    ...(scope.catalogCategoryId ? { catalogCategoryId: String(scope.catalogCategoryId) } : {}),
  }).sort({ day: 1 }).lean();

  const qualifies = (s) => s.listings >= T.minListingsPerPriceGroup && s.shops >= T.minShopsPerGroup && s.priceMedian > 0;
  const groups = [...groupBy(stats, (s) => s.catalogSubcategoryId).entries()].map(([key, rows]) => {
    const good = rows.filter(qualifies);
    const first = good[0];
    const last = good[good.length - 1];
    const spanDays = first && last ? Math.round((new Date(last.day) - new Date(first.day)) / 86400000) : 0;
    return {
      key,
      label: `${rows[0].catalogSubcategoryName || 'Unnamed'}${rows[0].catalogCategoryName ? ` (${rows[0].catalogCategoryName})` : ''}`,
      spanDays,
      days: good.length,
      firstDay: first?.day,
      lastDay: last?.day,
      firstMedian: first?.priceMedian,
      lastMedian: last?.priceMedian,
      listingsLast: last?.listings,
      shopsLast: last?.shops,
      points: good.map((s) => ({ x: s.day, y: s.priceMedian })),
    };
  });
  const { visible, suppressed } = applyThresholds(groups, [
    { field: 'spanDays', min: T.minDaysForPriceTrend, reason: `fewer than ${T.minDaysForPriceTrend} days of qualifying daily data` },
  ]);
  const rows = visible.map((g) => {
    const c = change(g.firstMedian, g.lastMedian);
    return { key: g.key, label: g.label, firstDay: g.firstDay, firstMedian: g.firstMedian, lastDay: g.lastDay, lastMedian: g.lastMedian, change: c.absolute, changePercent: c.percent, listings: g.listingsLast, shops: g.shopsLast };
  });
  return {
    dataStart: new Date(periodStart),
    dataEnd: new Date(periodEnd),
    sample: { dailyObservations: stats.length, productTypes: groups.length },
    columns: [
      { key: 'label', label: 'Product type' },
      { key: 'firstDay', label: 'From', unit: 'date' },
      { key: 'firstMedian', label: 'Median then', unit: 'INR' },
      { key: 'lastDay', label: 'To', unit: 'date' },
      { key: 'lastMedian', label: 'Median now', unit: 'INR' },
      { key: 'change', label: 'Change', unit: 'INR' },
      { key: 'changePercent', label: 'Change', unit: '%' },
    ],
    rows,
    suppressed,
    findings: rows.slice(0, 6).map((r) =>
      `${r.label}: median listed price went from ${inr(r.firstMedian)} on ${r.firstDay} to ${inr(r.lastMedian)} on ${r.lastDay}${r.changePercent == null ? '' : ` (${r.changePercent > 0 ? '+' : ''}${r.changePercent}%)`}, from ${plural(r.listings, 'listing')} by ${plural(r.shops, 'shop')} on the last day.`),
    series: visible.slice(0, 5).map((g) => ({ key: g.key, label: g.label, points: g.points })),
    chart: { type: 'line', yLabel: 'Median listed price (INR)', xLabel: 'Day' },
    methodology: [
      'Once a day Buyntra records, for each product type and city, how many listings and shops there are and the quartiles of their listed prices (see "Listed prices"). Individual listings are not stored.',
      `Only days on which a product type had at least ${T.minListingsPerPriceGroup} listings from at least ${T.minShopsPerGroup} shops are used. The change compares the first and last such day in the period.`,
      `A product type is reported only when those days span at least ${T.minDaysForPriceTrend} days.`,
    ],
    limitations: [
      ...commonListingLimitations,
      'A change in the median can come from shops joining, leaving or changing their range, not only from price changes on the same products.',
    ],
  };
};

const DATASETS = {
  'listed-prices': listedPrices,
  'stock-availability': stockAvailability,
  'local-shop-supply': localShopSupply,
  'order-demand': orderDemand,
  'price-trends': priceTrends,
};

/** Run a topic's calculation for a scope and period. */
export const runDataset = async (topic, { scope = {}, periodStart, periodEnd } = {}) => {
  const def = RESEARCH_TOPICS[topic];
  if (!def?.available || !DATASETS[topic]) throw new Error(`Research topic "${topic}" cannot be produced from Buyntra data.`);
  const result = await DATASETS[topic]({ scope, periodStart, periodEnd });
  return {
    ...result,
    comparisons: result.comparisons || [],
    series: result.series || [],
    notes: result.notes || [],
    sources: def.sources.map((key) => ({ key, ...DATA_SOURCES[key] })),
  };
};
