/**
 * Original research — datasets, thresholds and the rules every report follows.
 *
 * A "dataset" is a fixed, code-defined calculation over data Buyntra already
 * records (orders, listings, shop profiles, bookings). Admins pick a dataset,
 * a scope (category and/or city) and a period; they cannot run arbitrary
 * queries. Results are stored as versioned snapshots (models/ResearchSnapshot.js)
 * and public pages only ever read a published snapshot.
 *
 * Calculations live in utils/research.js (pure) and services/researchService.js
 * (database aggregation).
 */

export const RESEARCH_STATUS = {
  DRAFT: 'draft',
  REVIEW: 'review',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

const envInt = (name, fallback) => {
  const n = Number.parseInt(process.env[name], 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

/**
 * Minimums. Each can be raised with the env var named next to it (lowering
 * below these defaults is not recommended).
 *
 * Privacy thresholds (order and booking data, which come from customers):
 *  - minCustomersPerGroup: a figure is shown only when it comes from at least
 *    this many different customers, so no one person's purchases can be read
 *    off a table row. 10 is a common floor for small-cell suppression.
 *  - minShopsPerGroup: a figure is shown only when at least this many shops
 *    contributed, so it never reveals one shop's sales (or presents one shop's
 *    price as "the market"). With 3+, no single contributor can be isolated
 *    unless two of them collude.
 *
 * Sample thresholds (is there enough data to say anything?):
 *  - minOrdersPerGroup / minBookingsPerGroup: below this, shares and changes
 *    swing on a handful of orders and are not reported.
 *  - minOrdersPerReport / minBookingsPerReport: the whole report needs at least
 *    this much activity, or it cannot be published.
 *  - minListingsPerGroup: price statistics need this many listings (a median of
 *    three prices is not a price level).
 *  - minShopsPerReport: shop-landscape reports need this many shops in scope.
 *  - minPeriodDays: shorter windows are dominated by one-off events.
 *  - minMonthsForTrend: a month-by-month direction is only described when this
 *    many consecutive months each meet the group minimums.
 *  - minMonthsForSeasonality: a seasonal pattern needs the same month observed
 *    in at least two years; with less, nothing is called "seasonal".
 */
export const RESEARCH_THRESHOLDS = {
  minCustomersPerGroup: envInt('RESEARCH_MIN_CUSTOMERS', 10),
  minShopsPerGroup: envInt('RESEARCH_MIN_SHOPS', 3),
  minOrdersPerGroup: envInt('RESEARCH_MIN_ORDERS_GROUP', 20),
  minOrdersPerReport: envInt('RESEARCH_MIN_ORDERS', 100),
  minBookingsPerGroup: envInt('RESEARCH_MIN_BOOKINGS_GROUP', 20),
  minBookingsPerReport: envInt('RESEARCH_MIN_BOOKINGS', 100),
  minListingsPerGroup: envInt('RESEARCH_MIN_LISTINGS', 10),
  minShopsPerReport: envInt('RESEARCH_MIN_SHOPS_REPORT', 10),
  minPeriodDays: envInt('RESEARCH_MIN_PERIOD_DAYS', 28),
  minMonthsForTrend: envInt('RESEARCH_MIN_TREND_MONTHS', 3),
  minMonthsForSeasonality: envInt('RESEARCH_MIN_SEASON_MONTHS', 24),
};

// Orders that represent real demand: accepted by the shop and not cancelled,
// rejected or fully refunded. "requested" orders were never confirmed.
export const RESEARCH_ORDER_STATUSES = ['accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed'];
export const RESEARCH_EXCLUDED_PAYMENT_STATUS = 'refunded';

export const PERIOD_PRESETS = ['last_month', 'last_quarter', 'last_6_months', 'last_12_months', 'custom'];

/** Where the numbers come from. Shown on every report. */
export const DATA_SOURCES = {
  orders: {
    name: 'Buyntra order records',
    type: 'first_party',
    description: 'Orders placed through Buyntra and accepted by the shop. Aggregated; no customer or order details are published.',
  },
  bookings: {
    name: 'Buyntra service bookings',
    type: 'first_party',
    description: 'Appointments booked through Buyntra. Aggregated; no customer or booking details are published.',
  },
  listings: {
    name: 'Product listings published by shops on Buyntra',
    type: 'business_provided',
    description: 'Prices and stock status as entered by each shop, read at the time the snapshot was generated.',
  },
  shops: {
    name: 'Shop profiles on Buyntra',
    type: 'business_provided',
    description: 'Category, city and join date from approved, active shop profiles.',
  },
};

/**
 * The research that can be produced. `methodologyVersion` goes up whenever a
 * calculation changes, so older snapshots stay interpretable.
 */
export const RESEARCH_DATASETS = {
  order_demand: {
    key: 'order_demand',
    title: 'Product demand from orders',
    methodologyVersion: 1,
    sources: ['orders'],
    privacy: true,
    period: true,
    scopes: ['category', 'city'],
    description: 'Orders and units ordered per product category (or subcategory, within one category), month by month, with a comparison to the previous period of the same length.',
  },
  listed_prices: {
    key: 'listed_prices',
    title: 'Listed prices and availability',
    methodologyVersion: 1,
    sources: ['listings'],
    privacy: false,
    period: false,
    scopes: ['category', 'city'],
    description: 'Price range, median and in-stock share of the products shops list, per category or subcategory, on the day the snapshot is generated.',
  },
  shop_landscape: {
    key: 'shop_landscape',
    title: 'Shops by category',
    methodologyVersion: 1,
    sources: ['shops'],
    privacy: false,
    period: true,
    scopes: ['city'],
    description: 'How many approved shops list on Buyntra per business category, and how many joined in each month of the period.',
  },
  service_bookings: {
    key: 'service_bookings',
    title: 'Service bookings',
    methodologyVersion: 1,
    sources: ['bookings'],
    privacy: true,
    period: true,
    scopes: ['city'],
    description: 'Bookings per service category, and the share completed, cancelled or missed, month by month.',
  },
};

/**
 * Research the brief asks about that Buyntra's data cannot support today.
 * Shown to admins so nobody fills the gap with guesses.
 */
export const UNAVAILABLE_RESEARCH = [
  { topic: 'Most searched products / search trends', reason: 'Searches are not recorded.' },
  { topic: 'Product views, clicks, wishlist and cart additions', reason: 'Views and clicks are not recorded, products have no wishlist, and carts are not stored on the server. (Favourite shops are stored per account, but no dataset uses them yet.)' },
  { topic: 'Price changes over time', reason: 'Listing prices are overwritten when a shop edits them; no history is stored. Order prices exist, but they mix different products, pack sizes and variants, so their averages are not a price trend.' },
  { topic: 'Ratings and review insights', reason: 'There is no review system; shop and service ratings have no reviews behind them.' },
  { topic: 'Surveys', reason: 'No survey system yet.' },
  { topic: 'External / public market data', reason: 'No external datasets are integrated. If one is added it must be labelled separately with its source, date and licence.' },
];
