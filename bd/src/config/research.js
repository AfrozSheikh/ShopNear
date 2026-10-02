/**
 * Original research: publishing thresholds and the research topics Buyntra
 * can actually produce from its own data.
 *
 * Every threshold below exists for one of two reasons, noted beside it:
 *  - privacy: an aggregate over very few people or shops can identify them
 *    (small-cell suppression, as statistics offices do), and
 *  - reliability: a figure from very few observations says nothing general.
 * Groups under a threshold are suppressed (shown as "insufficient data", never
 * as a number), and a report with too little left is not publishable.
 *
 * Each value can be overridden with the RESEARCH_<NAME> environment variable
 * (e.g. RESEARCH_MIN_CUSTOMERS_PER_GROUP=10). Raising them is always safe;
 * lowering them weakens the guarantees above, so document why.
 */

const num = (name, fallback) => {
  const raw = process.env[`RESEARCH_${name}`];
  const value = raw == null ? NaN : Number(raw);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const RESEARCH_THRESHOLDS = {
  // privacy: no order figure may describe fewer than this many distinct
  // customers (k-anonymity for transaction aggregates).
  minCustomersPerGroup: num('MIN_CUSTOMERS_PER_GROUP', 5),
  // reliability: a monthly or category order count below this is noise.
  minOrdersPerGroup: num('MIN_ORDERS_PER_GROUP', 10),
  // privacy + reliability: a price or stock figure must come from several
  // shops, so it neither exposes one shop's pricing nor presents one shop as
  // the market.
  minShopsPerGroup: num('MIN_SHOPS_PER_GROUP', 3),
  // reliability: a median from fewer listings is not a meaningful price level.
  minListingsPerPriceGroup: num('MIN_LISTINGS_PER_PRICE_GROUP', 5),
  // reliability: an in-stock share from fewer listings swings by 10+ points per item.
  minListingsPerAvailabilityGroup: num('MIN_LISTINGS_PER_AVAILABILITY_GROUP', 10),
  // reliability: a shop-supply breakdown of a smaller place is a list, not research.
  minShopsPerPlace: num('MIN_SHOPS_PER_PLACE', 10),
  // reliability: a "trend" needs this many complete months, each above threshold.
  minMonthsForTrend: num('MIN_MONTHS_FOR_TREND', 3),
  // reliability: a price change needs this many days of daily observations.
  minDaysForPriceTrend: num('MIN_DAYS_FOR_PRICE_TREND', 60),
  // usefulness: a report must show at least this many groups that clear the
  // thresholds (one number is a statistic, not a report).
  minVisibleGroups: num('MIN_VISIBLE_GROUPS', 2),
};

/** Bumped whenever a calculation below changes, and stored with each result. */
export const METHODOLOGY_VERSION = 1;

export const DATA_SOURCES = {
  listings: {
    kind: 'business-provided',
    label: 'Product listings published by shops on Buyntra',
    detail: 'Prices and stock levels are entered by each shop; Buyntra does not verify them against in-store prices.',
  },
  shops: {
    kind: 'business-provided',
    label: 'Shop profiles approved on Buyntra',
    detail: 'Business category and address as registered by each shop and approved by Buyntra.',
  },
  orders: {
    kind: 'first-party',
    label: 'Orders placed through Buyntra',
    detail: 'Completed orders only. Cancelled, rejected, unfinished and refunded orders are excluded.',
  },
  dailyMarketStats: {
    kind: 'first-party',
    label: 'Daily summaries of listed prices recorded by Buyntra',
    detail: 'Recorded once a day from the published listings; individual listings are not stored.',
  },
};

/**
 * Research topics. Only topics backed by data Buyntra actually records are
 * listed as available; the others say what is missing.
 */
export const RESEARCH_TOPICS = {
  'listed-prices': {
    label: 'Listed prices by product type',
    question: 'What do shops on Buyntra list products of each type for?',
    sources: ['listings'],
    pointInTime: true,
    scopes: ['city', 'catalogCategory'],
    available: true,
  },
  'stock-availability': {
    label: 'Stock availability by category',
    question: 'What share of listed products is in stock, by category?',
    sources: ['listings'],
    pointInTime: true,
    scopes: ['city'],
    available: true,
  },
  'local-shop-supply': {
    label: 'Local shop supply',
    question: 'Which kinds of shop are listed on Buyntra in a place?',
    sources: ['shops'],
    pointInTime: true,
    scopes: ['city', 'state'],
    requiresScope: true,
    available: true,
  },
  'order-demand': {
    label: 'Order demand by category',
    question: 'How many completed orders included each product category, month by month?',
    sources: ['orders', 'listings'],
    pointInTime: false,
    scopes: ['city'],
    available: true,
  },
  'price-trends': {
    label: 'Listed price trends',
    question: 'How have median listed prices changed over time, by product type?',
    sources: ['dailyMarketStats'],
    pointInTime: false,
    scopes: ['city', 'catalogCategory'],
    available: true,
  },
  // Not producible from data Buyntra records today:
  'search-demand': { label: 'Search demand', available: false, missing: 'Search queries are not recorded.' },
  'product-views': { label: 'Product views', available: false, missing: 'Product page views are not recorded per product.' },
  'seasonal-demand': { label: 'Seasonal demand', available: false, missing: 'Needs at least two full years of order history to separate seasons from one-off months.' },
  surveys: { label: 'Survey research', available: false, missing: 'Buyntra runs no surveys.' },
};

export const REPORT_STATUSES = ['draft', 'review', 'published', 'archived'];
