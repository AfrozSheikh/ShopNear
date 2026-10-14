/**
 * Research calculations — pure functions, no database access, so every number
 * a report publishes can be reproduced from its inputs (and is unit-tested in
 * __tests__/research.test.js).
 *
 * Conventions
 *  - Periods are whole calendar months in the app timezone (APP_TIMEZONE,
 *    default Asia/Kolkata). The current month is never included: it is
 *    incomplete, and comparing a partial month with a full one is misleading.
 *  - Percentages are rounded to one decimal place; money to two (INR).
 *  - A value that cannot be calculated is null, never 0 and never a guess.
 */
import { RESEARCH_THRESHOLDS } from '../config/research.js';

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ── Dates ────────────────────────────────────────────────────────────────────
const tzParts = (date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, Number(p.value)]));
};

/** The instant at which `YYYY-MM-DD` starts in the app timezone. */
export const zonedMidnight = (ymdString) => {
  const [y, m, d] = ymdString.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d);
  const p = tzParts(new Date(guess));
  const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - guess;
  return new Date(guess - offset);
};

const pad = (n) => String(n).padStart(2, '0');
const monthKey = (y, m) => `${y}-${pad(m)}`; // m is 1-12
const shiftMonth = (y, m, delta) => {
  const index = y * 12 + (m - 1) + delta;
  return [Math.floor(index / 12), (index % 12) + 1];
};
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
const shortMonth = (key) => {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${y}`;
};

/** Human date, e.g. "1 January 2026". */
export const formatDate = (ymdString) => {
  const [y, m, d] = ymdString.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const buildPeriod = (startY, startM, months, preset) => {
  const keys = Array.from({ length: months }, (_, i) => monthKey(...shiftMonth(startY, startM, i)));
  const [endY, endM] = shiftMonth(startY, startM, months - 1);
  const [nextY, nextM] = shiftMonth(endY, endM, 1);
  const start = `${startY}-${pad(startM)}-01`;
  const end = `${endY}-${pad(endM)}-${pad(lastDay(endY, endM))}`;
  const startAt = zonedMidnight(start);
  const endAt = zonedMidnight(`${nextY}-${pad(nextM)}-01`);
  return {
    preset,
    start,
    end,
    months: keys,
    startAt,
    endAt, // exclusive
    days: Math.round((endAt - startAt) / 86400000),
    label: months === 1 ? monthLabel(keys[0]) : `${monthLabel(keys[0])} – ${monthLabel(keys[keys.length - 1])}`,
  };
};

/**
 * Resolve a preset or custom range to complete calendar months that ended
 * before the current month.
 * @param {{preset: string, start?: string, end?: string}} input  custom ranges
 *   use 'YYYY-MM' (or 'YYYY-MM-DD'; only year and month are read)
 * @param {Date} [now]
 * @throws {Error} with a message fit to show an admin
 */
export const resolvePeriod = ({ preset, start, end } = {}, now = new Date()) => {
  const today = tzParts(now);
  const [curY, curM] = [today.year, today.month];
  const lengths = { last_month: 1, last_6_months: 6, last_12_months: 12 };

  if (lengths[preset]) {
    const [y, m] = shiftMonth(curY, curM, -lengths[preset]);
    return buildPeriod(y, m, lengths[preset], preset);
  }
  if (preset === 'last_quarter') {
    const quarterStartM = Math.floor((curM - 1) / 3) * 3 + 1;
    const [y, m] = shiftMonth(curY, quarterStartM, -3);
    return buildPeriod(y, m, 3, preset);
  }
  if (preset === 'custom') {
    const parse = (v) => {
      const match = /^(\d{4})-(\d{2})/.exec(String(v || ''));
      if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) throw new Error('Custom periods need a start and end month (YYYY-MM).');
      return [Number(match[1]), Number(match[2])];
    };
    const [sy, sm] = parse(start);
    const [ey, em] = parse(end);
    const months = (ey * 12 + em) - (sy * 12 + sm) + 1;
    if (months < 1) throw new Error('The period ends before it starts.');
    if (ey * 12 + em >= curY * 12 + curM) throw new Error('The period must end before the current month, which is not complete yet.');
    if (months > 36) throw new Error('Periods are limited to 36 months.');
    return buildPeriod(sy, sm, months, preset);
  }
  throw new Error(`Unknown period preset: ${preset}`);
};

/** The period of the same number of months immediately before `period`. */
export const previousPeriod = (period) => {
  const [y, m] = period.months[0].split('-').map(Number);
  const [py, pm] = shiftMonth(y, m, -period.months.length);
  return buildPeriod(py, pm, period.months.length, 'previous');
};

/** A period as stored in a snapshot (no Date objects). */
export const periodSummary = (p) => (p ? { start: p.start, end: p.end, label: p.label, months: p.months } : null);

// ── Arithmetic ───────────────────────────────────────────────────────────────
const round = (v, places) => {
  const f = 10 ** places;
  return Math.round(v * f) / f;
};

/** Percentage share, or null when the total is zero/missing. */
export const share = (part, total) => {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return null;
  return round((part / total) * 100, 1);
};

/**
 * Change from `previous` to `current`. The percentage is null when it would
 * divide by zero, and `note` says why.
 */
export const percentChange = (previous, current) => {
  if (!Number.isFinite(previous) || !Number.isFinite(current)) {
    return { previous: previous ?? null, current: current ?? null, absolute: null, percent: null, note: 'Not available for both periods.' };
  }
  const absolute = round(current - previous, 2);
  if (previous === 0) {
    return {
      previous, current, absolute, percent: null,
      note: current === 0 ? 'No activity in either period.' : 'No activity in the previous period, so no percentage can be calculated.',
    };
  }
  return { previous, current, absolute, percent: round(((current - previous) / Math.abs(previous)) * 100, 1), note: null };
};

/** Quantile of an ascending array (linear interpolation between ranks). */
export const quantile = (sorted, q) => {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

/**
 * Price statistics in INR. Missing, zero and negative prices are ignored
 * (they are data-entry gaps, not prices). The median and quartiles are used
 * instead of the mean so one mistyped price cannot move the result.
 */
export const priceStats = (values) => {
  const prices = values.map(Number).filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (!prices.length) return { count: 0, min: null, p25: null, median: null, p75: null, max: null };
  const money = (v) => round(v, 2);
  return {
    count: prices.length,
    min: money(prices[0]),
    p25: money(quantile(prices, 0.25)),
    median: money(quantile(prices, 0.5)),
    p75: money(quantile(prices, 0.75)),
    max: money(prices[prices.length - 1]),
  };
};

// ── Formatting for findings text ─────────────────────────────────────────────
export const fmtInt = (v) => Number(v).toLocaleString('en-IN');
export const fmtINR = (v) => `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const fmtPct = (v) => `${v > 0 ? '+' : ''}${v.toLocaleString('en-IN', { maximumFractionDigits: 1 })}%`;
export const humanize = (slug) => {
  const s = String(slug || '').replace(/[_-]+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : 'Uncategorised';
};

// ── Small-group protection ───────────────────────────────────────────────────
/**
 * Which minimums a group misses. `rules` maps a count key to its minimum,
 * e.g. { customers: 10, shops: 3, orders: 20 }.
 */
export const missingMinimums = (counts, rules) =>
  Object.entries(rules)
    .filter(([key, min]) => !(Number(counts[key]) >= min))
    .map(([key, min]) => `fewer than ${min} ${key}`);

/**
 * Hides groups that miss the minimums. Small groups are merged into one
 * "other" group; if that merged group is still too small, the smallest shown
 * groups are moved into it as well (secondary suppression), because otherwise
 * a hidden value could be worked out by subtracting the shown rows from the
 * total. If even everything merged is too small, `other` is null and the
 * report as a whole will not meet its minimums.
 *
 * @param {object[]} groups   each with `key`, `label` and whatever `counts` reads
 * @param {(g) => object} counts  the numbers the rules apply to
 * @param {object} rules
 * @param {(a, b) => object} merge  combines two groups
 * @param {(g) => number} size    ordering for secondary suppression (smallest first)
 */
export const suppressSmallGroups = ({ groups, counts, rules, merge, size }) => {
  const passes = (g) => missingMinimums(counts(g), rules).length === 0;
  const shown = groups.filter(passes).sort((a, b) => size(b) - size(a));
  const small = groups.filter((g) => !passes(g));
  if (!small.length) return { shown, other: null, mergedCount: 0, secondary: 0, hiddenEntirely: false };

  let other = small.reduce((acc, g) => (acc ? merge(acc, g) : g), null);
  let mergedCount = small.length;
  let secondary = 0;
  while (!passes(other) && shown.length) {
    other = merge(other, shown.pop());
    mergedCount += 1;
    secondary += 1;
  }
  const ok = passes(other);
  return { shown, other: ok ? other : null, mergedCount, secondary, hiddenEntirely: !ok };
};

// ── Privacy scan ─────────────────────────────────────────────────────────────
const FORBIDDEN_KEYS = /^(email|phone|customerPhone|contactNumber|customer|customers|customerId|user|userId|address|street|orderNumber|appointmentNumber|paymentDetails|razorpay.*|ip|ipAddress)$/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const PHONE = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/;
const OBJECT_ID = /\b[a-f\d]{24}\b/i;

/**
 * Looks through a snapshot for anything that identifies a person or a single
 * record: personal-data keys, email addresses, phone numbers, database ids.
 * Returns the paths that failed.
 */
export const scanForPersonalData = (value, path = '') => {
  const problems = [];
  const walk = (v, at) => {
    if (Array.isArray(v)) return v.forEach((item, i) => walk(item, `${at}[${i}]`));
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      for (const [k, child] of Object.entries(v)) {
        if (FORBIDDEN_KEYS.test(k)) problems.push(`${at}${k}: personal-data field`);
        walk(child, `${at}${k}.`);
      }
      return undefined;
    }
    if (typeof v === 'string') {
      if (EMAIL.test(v)) problems.push(`${at}: contains an email address`);
      else if (PHONE.test(v)) problems.push(`${at}: contains a phone number`);
      else if (OBJECT_ID.test(v)) problems.push(`${at}: contains a record id`);
    }
    return undefined;
  };
  walk(value, path);
  return problems;
};

// ── Shared pieces ────────────────────────────────────────────────────────────
const union = (a, b) => new Set([...a, ...b]);
const sizeOf = (s) => (s instanceof Set ? s.size : Number(s) || 0);

/** Biggest month-to-month rise and fall in a fully published series. */
const largestSteps = (points) => {
  let up = null;
  let down = null;
  for (let i = 1; i < points.length; i += 1) {
    const change = percentChange(points[i - 1].value, points[i].value);
    const step = { from: points[i - 1].label, to: points[i].label, ...change };
    if (change.absolute > 0 && (!up || change.absolute > up.absolute)) up = step;
    if (change.absolute < 0 && (!down || change.absolute < down.absolute)) down = step;
  }
  return { up, down };
};

const stepSentence = (step, noun) =>
  `${step.from} to ${step.to}: ${fmtInt(step.previous)} to ${fmtInt(step.current)} ${noun}${step.percent !== null ? ` (${fmtPct(step.percent)})` : ''}.`;

const comparisonLimitations = (cmp) => (cmp ? [] : ['The previous period did not have enough activity to compare against, so no change is reported.']);

const seasonalityLimitation = (historyMonths, t) =>
  historyMonths < t.minMonthsForSeasonality
    ? [`Buyntra has fewer than ${t.minMonthsForSeasonality} months of comparable data here, so no month is described as seasonal; a change between two months may be a one-off.`]
    : [];

const SECONDARY_NOTE = 'Some larger groups are also included in "Other", so that a small group\'s figures cannot be worked out by subtracting the rows shown from the total.';

// ── Dataset: order demand ────────────────────────────────────────────────────
/**
 * @param {object} input
 * @param {object} input.period, input.previous  from resolvePeriod/previousPeriod
 * @param {object[]} input.current  groups: { key, label, orders:Set, customers:Set, shops:Set, units, value }
 * @param {object[]} input.prior    the same groups for the previous period
 * @param {object[]} input.monthly  { month:'YYYY-MM', orders:Set, customers:Set, shops:Set, units, value }
 * @param {string} input.groupNoun  'category' | 'subcategory'
 * @param {string} input.scopeLabel e.g. ' in Pune' or ''
 * @param {number} input.historyMonths  months of order history available before the period end
 */
export const buildOrderDemand = ({ period, previous, current, prior, monthly, groupNoun = 'category', scopeLabel = '', historyMonths = 0 }, t = RESEARCH_THRESHOLDS) => {
  const rules = { customers: t.minCustomersPerGroup, shops: t.minShopsPerGroup, orders: t.minOrdersPerGroup };
  const counts = (g) => ({ customers: sizeOf(g.customers), shops: sizeOf(g.shops), orders: sizeOf(g.orders) });
  const merge = (a, b) => ({
    key: 'other', label: 'Other',
    orders: union(a.orders, b.orders), customers: union(a.customers, b.customers), shops: union(a.shops, b.shops),
    units: a.units + b.units, value: a.value + b.value,
  });
  const totalOf = (groups) => groups.reduce((acc, g) => (acc ? merge(acc, g) : g), null)
    || { orders: new Set(), customers: new Set(), shops: new Set(), units: 0, value: 0 };

  const total = totalOf(current);
  const totalPrev = totalOf(prior);
  const reportRules = { ...rules, orders: t.minOrdersPerReport };
  const minimumReasons = missingMinimums(counts(total), reportRules);

  const sup = suppressSmallGroups({ groups: current, counts, rules, merge, size: (g) => g.units });
  const priorByKey = new Map(prior.map((g) => [g.key, g]));
  const priorPasses = (g) => g && missingMinimums(counts(g), rules).length === 0;
  const row = (g, label) => {
    const p = priorByKey.get(g.key);
    const cmp = g.key !== 'other' && priorPasses(p) ? percentChange(p.units, g.units) : null;
    return {
      label,
      orders: sizeOf(g.orders),
      units: g.units,
      unitShare: share(g.units, total.units),
      value: round(g.value, 2),
      shops: sizeOf(g.shops),
      unitsPrevious: cmp ? cmp.previous : null,
      unitsChange: cmp ? cmp.percent : null,
    };
  };
  const rows = sup.shown.map((g) => row(g, g.label));
  if (sup.other) rows.push(row(sup.other, `Other ${groupNoun === 'category' ? 'categories' : 'subcategories'} (${sup.mergedCount} combined)`));

  // The monthly series is published only if every month meets the minimums;
  // otherwise a hidden month could be worked out from the period total.
  const monthlyByKey = new Map(monthly.map((m) => [m.month, m]));
  const monthRows = period.months.map((key) => {
    const m = monthlyByKey.get(key) || { orders: new Set(), customers: new Set(), shops: new Set(), units: 0, value: 0 };
    return { key, label: shortMonth(key), ok: missingMinimums(counts(m), rules).length === 0, orders: sizeOf(m.orders), units: m.units };
  });
  const seriesPublished = monthRows.length > 1 && monthRows.every((m) => m.ok);

  const prevOk = missingMinimums(counts(totalPrev), reportRules).length === 0;
  const comparison = prevOk ? {
    current: periodSummary(period),
    previous: periodSummary(previous),
    rows: [
      { metric: 'Orders', unit: 'orders', ...percentChange(sizeOf(totalPrev.orders), sizeOf(total.orders)) },
      { metric: 'Units ordered', unit: 'units', ...percentChange(totalPrev.units, total.units) },
      { metric: 'Order value', unit: 'INR', ...percentChange(round(totalPrev.value, 2), round(total.value, 2)) },
    ],
  } : null;

  const findings = [];
  if (!minimumReasons.length) {
    findings.push(`Between ${formatDate(period.start)} and ${formatDate(period.end)}, Buyntra recorded ${fmtInt(sizeOf(total.orders))} accepted orders${scopeLabel} containing ${fmtInt(total.units)} units, from ${fmtInt(sizeOf(total.shops))} shops.`);
    const top = rows.find((r) => !r.label.startsWith('Other'));
    if (top && top.unitShare !== null) {
      findings.push(`${top.label} accounted for ${top.unitShare.toLocaleString('en-IN')}% of units ordered (${fmtInt(top.units)} of ${fmtInt(total.units)}).`);
    }
    if (comparison) {
      const o = comparison.rows[0];
      findings.push(`Orders: ${fmtInt(o.current)} in this period against ${fmtInt(o.previous)} in ${previous.label} (${o.absolute >= 0 ? '+' : ''}${fmtInt(o.absolute)}${o.percent !== null ? `, ${fmtPct(o.percent)}` : ''}).`);
    }
    if (seriesPublished && monthRows.length >= t.minMonthsForTrend) {
      const { up, down } = largestSteps(monthRows.map((m) => ({ label: monthLabel(m.key), value: m.orders })));
      if (up) findings.push(`Largest month-to-month increase in orders — ${stepSentence(up, 'orders')}`);
      if (down) findings.push(`Largest month-to-month decrease in orders — ${stepSentence(down, 'orders')}`);
    }
  }

  const tables = [
    {
      key: 'groups',
      title: `Units ordered by ${groupNoun}`,
      columns: [
        { key: 'label', label: groupNoun === 'category' ? 'Category' : 'Subcategory' },
        { key: 'orders', label: 'Orders', unit: 'orders' },
        { key: 'units', label: 'Units', unit: 'units' },
        { key: 'unitShare', label: 'Share of units', unit: '%' },
        { key: 'value', label: 'Order value', unit: 'INR' },
        { key: 'shops', label: 'Shops', unit: 'shops' },
        { key: 'unitsPrevious', label: 'Units, previous period', unit: 'units' },
        { key: 'unitsChange', label: 'Change in units', unit: '%' },
      ],
      rows: minimumReasons.length ? [] : rows,
      notes: [
        `Groups with fewer than ${t.minCustomersPerGroup} customers, ${t.minShopsPerGroup} shops or ${t.minOrdersPerGroup} orders are combined into "Other".`,
        ...(sup.secondary ? [SECONDARY_NOTE] : []),
        'Change is blank where the previous period did not meet the same minimums.',
      ],
    },
  ];
  if (seriesPublished && !minimumReasons.length) {
    tables.push({
      key: 'monthly',
      title: 'Orders and units by month',
      columns: [
        { key: 'label', label: 'Month' },
        { key: 'orders', label: 'Orders', unit: 'orders' },
        { key: 'units', label: 'Units', unit: 'units' },
      ],
      rows: monthRows.map(({ label, orders, units }) => ({ label, orders, units })),
      notes: [],
    });
  }

  return {
    sample: minimumReasons.length ? [] : [
      { label: 'Accepted orders analysed', value: sizeOf(total.orders), unit: 'orders' },
      { label: 'Units ordered', value: total.units, unit: 'units' },
      { label: 'Shops', value: sizeOf(total.shops), unit: 'shops' },
    ],
    tables,
    charts: minimumReasons.length ? [] : [
      { key: 'share', type: 'bar', table: 'groups', x: 'label', y: 'unitShare', title: `Share of units ordered by ${groupNoun}`, yLabel: 'Share of units (%)', unit: '%' },
      ...(tables.some((tb) => tb.key === 'monthly') ? [{ key: 'trend', type: 'line', table: 'monthly', x: 'label', y: 'orders', title: 'Orders per month', yLabel: 'Orders', unit: 'orders' }] : []),
    ],
    comparison: minimumReasons.length ? null : comparison,
    findings,
    limitations: [
      'Covers orders placed through Buyntra only; purchases made in shops directly, or on other platforms, are not included.',
      'Units are counted as listed by each shop (a pack, a kilogram or a piece), so units in different categories are not directly comparable.',
      ...(monthRows.length > 1 && !seriesPublished ? ['At least one month did not meet the minimums, so the month-by-month breakdown is not shown.'] : []),
      ...comparisonLimitations(comparison),
      ...seasonalityLimitation(historyMonths, t),
    ],
    methodology: {
      summary: 'Counts of accepted orders, units and order value per product category, from Buyntra order records.',
      steps: [
        `Select orders created between ${formatDate(period.start)} and ${formatDate(period.end)} (inclusive, ${APP_TIMEZONE} time).`,
        'Expand each order into its items and look up each item\'s product category in the Buyntra catalogue.',
        'Per category: count distinct orders, sum units (item quantity) and order value (item total, including tax, before delivery charges and discounts).',
        'Repeat for the previous period of the same length, and compare totals: absolute difference and percentage change.',
        'Apply the minimums below before anything is shown.',
      ],
      included: ['Orders with status accepted, preparing, ready for pickup, out for delivery or completed.'],
      excluded: [
        'Requested (never accepted), rejected and cancelled orders.',
        'Orders whose payment was fully refunded.',
        'Items whose product is not linked to a catalogue category are counted as "Not in catalogue".',
      ],
    },
    suppression: { mergedGroups: sup.mergedCount, secondary: sup.secondary },
    meetsMinimums: minimumReasons.length === 0,
    minimumReasons,
  };
};

// ── Dataset: listed prices ───────────────────────────────────────────────────
/**
 * @param {object[]} input.groups  { key, label, prices:number[], shops:Set, inStock, listings }
 * @param {string} input.asOf      'YYYY-MM-DD' the snapshot date
 */
export const buildListedPrices = ({ groups, asOf, groupNoun = 'category', scopeLabel = '' }, t = RESEARCH_THRESHOLDS) => {
  const rules = { listings: t.minListingsPerGroup, shops: t.minShopsPerGroup };
  const counts = (g) => ({ listings: g.listings, shops: sizeOf(g.shops) });
  const shown = groups.filter((g) => missingMinimums(counts(g), rules).length === 0).sort((a, b) => b.listings - a.listings);
  const leftOut = groups.length - shown.length;

  const rows = shown.map((g) => ({
    label: g.label,
    listings: g.listings,
    shops: sizeOf(g.shops),
    ...(({ count, ...s }) => s)(priceStats(g.prices)),
    inStockShare: share(g.inStock, g.listings),
  }));
  const minimumReasons = rows.length ? [] : [`no ${groupNoun} has at least ${t.minListingsPerGroup} listings from ${t.minShopsPerGroup} or more shops`];

  const findings = rows.slice(0, 3).map((r) =>
    `On ${formatDate(asOf)}, the median listed price of ${r.label} products${scopeLabel} was ${fmtINR(r.median)} across ${fmtInt(r.listings)} listings from ${fmtInt(r.shops)} shops; half of the listings were priced between ${fmtINR(r.p25)} and ${fmtINR(r.p75)}.`);
  const listed = shown.reduce((s, g) => s + g.listings, 0);
  const inStock = shown.reduce((s, g) => s + g.inStock, 0);
  if (rows.length) findings.push(`${share(inStock, listed).toLocaleString('en-IN')}% of these ${fmtInt(listed)} listings were marked in stock.`);

  return {
    sample: rows.length ? [
      { label: 'Listings analysed', value: listed, unit: 'listings' },
      { label: 'Shops', value: new Set(shown.flatMap((g) => [...g.shops])).size, unit: 'shops' },
    ] : [],
    tables: [{
      key: 'prices',
      title: `Listed prices by ${groupNoun} (INR)`,
      columns: [
        { key: 'label', label: groupNoun === 'category' ? 'Category' : 'Subcategory' },
        { key: 'listings', label: 'Listings', unit: 'listings' },
        { key: 'shops', label: 'Shops', unit: 'shops' },
        { key: 'min', label: 'Lowest', unit: 'INR' },
        { key: 'p25', label: 'Lower quartile', unit: 'INR' },
        { key: 'median', label: 'Median', unit: 'INR' },
        { key: 'p75', label: 'Upper quartile', unit: 'INR' },
        { key: 'max', label: 'Highest', unit: 'INR' },
        { key: 'inStockShare', label: 'In stock', unit: '%' },
      ],
      rows,
      notes: [
        `Only ${groupNoun === 'category' ? 'categories' : 'subcategories'} with at least ${t.minListingsPerGroup} listings from ${t.minShopsPerGroup} or more shops are shown${leftOut ? `; ${leftOut} did not qualify` : ''}.`,
        'Prices of different products are not comparable across rows; the spread within a row reflects different products, pack sizes and brands.',
      ],
    }],
    charts: rows.length ? [{ key: 'stock', type: 'bar', table: 'prices', x: 'label', y: 'inStockShare', title: `Share of listings in stock by ${groupNoun}`, yLabel: 'Listings in stock (%)', unit: '%' }] : [],
    comparison: null,
    findings,
    limitations: [
      `A snapshot of listings on ${formatDate(asOf)}; prices change whenever a shop edits a listing, and Buyntra does not keep earlier prices, so this report says nothing about price changes over time.`,
      'Listed prices are set by shops and may differ from what customers paid (discounts, variants, offline offers).',
      'For products sold in several sizes or colours, the base listed price is used.',
    ],
    methodology: {
      summary: 'Distribution of the prices shops list on Buyntra, per category, on one day.',
      steps: [
        'Take every active product listing visible to the public, from approved and active shops.',
        'Group listings by catalogue category (or subcategory, within one category).',
        'Per group: lowest, lower quartile, median, upper quartile and highest listed price, and the share marked in stock.',
        'Quartiles use linear interpolation between ranked prices.',
      ],
      included: ['Public listings with a price above zero.'],
      excluded: ['Hidden, inactive or unapproved listings; listings from shops that are not approved or not active; prices of zero.'],
    },
    suppression: { leftOut },
    meetsMinimums: minimumReasons.length === 0,
    minimumReasons,
  };
};

// ── Dataset: shop landscape ──────────────────────────────────────────────────
/**
 * @param {object[]} input.shops  { category, joinedMonth:'YYYY-MM' }
 */
export const buildShopLandscape = ({ shops, period, scopeLabel = '', labelFor = humanize }, t = RESEARCH_THRESHOLDS) => {
  const minimumReasons = shops.length >= t.minShopsPerReport ? [] : [`fewer than ${t.minShopsPerReport} shops in scope`];
  const byCategory = new Map();
  for (const s of shops) {
    const g = byCategory.get(s.category) || { shops: 0, joined: 0 };
    g.shops += 1;
    if (period.months.includes(s.joinedMonth)) g.joined += 1;
    byCategory.set(s.category, g);
  }
  const rows = [...byCategory.entries()]
    .map(([category, g]) => ({ label: labelFor(category), shops: g.shops, shopShare: share(g.shops, shops.length), joinedInPeriod: g.joined }))
    .sort((a, b) => b.shops - a.shops || a.label.localeCompare(b.label));
  const monthRows = period.months.map((key) => ({ label: shortMonth(key), joined: shops.filter((s) => s.joinedMonth === key).length }));
  const joined = monthRows.reduce((s, m) => s + m.joined, 0);

  const findings = minimumReasons.length ? [] : [
    `${fmtInt(shops.length)} approved shops${scopeLabel} were listed on Buyntra when this snapshot was generated, across ${rows.length} business categories.`,
    `${rows[0].label} was the largest category, with ${fmtInt(rows[0].shops)} shops (${rows[0].shopShare.toLocaleString('en-IN')}%).`,
    `${fmtInt(joined)} of these shops joined Buyntra between ${formatDate(period.start)} and ${formatDate(period.end)}.`,
  ];

  return {
    sample: minimumReasons.length ? [] : [{ label: 'Approved shops', value: shops.length, unit: 'shops' }],
    tables: minimumReasons.length ? [] : [
      {
        key: 'categories',
        title: 'Shops by business category',
        columns: [
          { key: 'label', label: 'Category' },
          { key: 'shops', label: 'Shops', unit: 'shops' },
          { key: 'shopShare', label: 'Share of shops', unit: '%' },
          { key: 'joinedInPeriod', label: 'Joined in period', unit: 'shops' },
        ],
        rows,
        notes: ['Each shop chooses one business category.'],
      },
      {
        key: 'joined',
        title: 'Shops joining Buyntra by month',
        columns: [{ key: 'label', label: 'Month' }, { key: 'joined', label: 'Shops joined', unit: 'shops' }],
        rows: monthRows,
        notes: ['Counts only shops that are still approved and active.'],
      },
    ],
    charts: minimumReasons.length ? [] : [
      { key: 'categories', type: 'bar', table: 'categories', x: 'label', y: 'shops', title: 'Shops by business category', yLabel: 'Shops', unit: 'shops' },
      ...(monthRows.length > 1 ? [{ key: 'joined', type: 'line', table: 'joined', x: 'label', y: 'joined', title: 'Shops joining per month', yLabel: 'Shops joined', unit: 'shops' }] : []),
    ],
    comparison: null,
    findings,
    limitations: [
      'Counts shops listed on Buyntra, not every shop in the area.',
      '"Joined" is the date the shop created its Buyntra profile, not when the business opened.',
      'Shops that have since closed their profile or been suspended are not counted, so earlier months may be undercounted.',
    ],
    methodology: {
      summary: 'Approved, active shop profiles on Buyntra, counted by business category and by the month they joined.',
      steps: [
        'Take every shop profile that is approved and active when the snapshot is generated.',
        'Count shops per business category (chosen by each shop).',
        `Count shops whose profile was created in each month from ${formatDate(period.start)} to ${formatDate(period.end)}.`,
      ],
      included: ['Approved and active shops.'],
      excluded: ['Pending, rejected, suspended and inactive shops.'],
    },
    suppression: {},
    meetsMinimums: minimumReasons.length === 0,
    minimumReasons,
  };
};

// ── Dataset: service bookings ────────────────────────────────────────────────
const BOOKING_OUTCOMES = ['completed', 'cancelled', 'no_show'];

/**
 * @param {object[]} input.current  groups: { key, label, bookings:Set, customers:Set, shops:Set, byStatus:{status:n} }
 * @param {object[]} input.prior
 * @param {object[]} input.monthly  { month, bookings:Set, customers:Set, shops:Set }
 */
export const buildServiceBookings = ({ period, previous, current, prior, monthly, scopeLabel = '', historyMonths = 0 }, t = RESEARCH_THRESHOLDS) => {
  const rules = { customers: t.minCustomersPerGroup, shops: t.minShopsPerGroup, bookings: t.minBookingsPerGroup };
  const counts = (g) => ({ customers: sizeOf(g.customers), shops: sizeOf(g.shops), bookings: sizeOf(g.bookings) });
  const merge = (a, b) => ({
    key: 'other', label: 'Other',
    bookings: union(a.bookings, b.bookings), customers: union(a.customers, b.customers), shops: union(a.shops, b.shops),
    byStatus: Object.fromEntries([...new Set([...Object.keys(a.byStatus), ...Object.keys(b.byStatus)])].map((k) => [k, (a.byStatus[k] || 0) + (b.byStatus[k] || 0)])),
  });
  const empty = { bookings: new Set(), customers: new Set(), shops: new Set(), byStatus: {} };
  const total = current.reduce((acc, g) => (acc ? merge(acc, g) : g), null) || empty;
  const totalPrev = prior.reduce((acc, g) => (acc ? merge(acc, g) : g), null) || empty;
  const reportRules = { ...rules, bookings: t.minBookingsPerReport };
  const minimumReasons = missingMinimums(counts(total), reportRules);

  const sup = suppressSmallGroups({ groups: current, counts, rules, merge, size: (g) => sizeOf(g.bookings) });
  const row = (g, label) => {
    const n = sizeOf(g.bookings);
    return {
      label,
      bookings: n,
      bookingShare: share(n, sizeOf(total.bookings)),
      completed: share(g.byStatus.completed || 0, n),
      cancelled: share(g.byStatus.cancelled || 0, n),
      noShow: share(g.byStatus.no_show || 0, n),
      open: share(n - BOOKING_OUTCOMES.reduce((s, k) => s + (g.byStatus[k] || 0), 0), n),
    };
  };
  const rows = sup.shown.map((g) => row(g, g.label));
  if (sup.other) rows.push(row(sup.other, `Other service categories (${sup.mergedCount} combined)`));

  const monthlyByKey = new Map(monthly.map((m) => [m.month, m]));
  const monthRows = period.months.map((key) => {
    const m = monthlyByKey.get(key) || empty;
    return { key, label: shortMonth(key), ok: missingMinimums(counts(m), rules).length === 0, bookings: sizeOf(m.bookings) };
  });
  const seriesPublished = monthRows.length > 1 && monthRows.every((m) => m.ok);
  const prevOk = missingMinimums(counts(totalPrev), reportRules).length === 0;
  const comparison = prevOk ? {
    current: periodSummary(period),
    previous: periodSummary(previous),
    rows: [{ metric: 'Bookings', unit: 'bookings', ...percentChange(sizeOf(totalPrev.bookings), sizeOf(total.bookings)) }],
  } : null;

  const all = row(total, 'All');
  const findings = minimumReasons.length ? [] : [
    `${fmtInt(all.bookings)} service bookings${scopeLabel} were scheduled between ${formatDate(period.start)} and ${formatDate(period.end)}; ${all.completed.toLocaleString('en-IN')}% were marked completed, ${all.cancelled.toLocaleString('en-IN')}% cancelled and ${all.noShow.toLocaleString('en-IN')}% as no-shows.`,
    ...(rows[0] && !rows[0].label.startsWith('Other') ? [`${rows[0].label} had the most bookings: ${fmtInt(rows[0].bookings)} (${rows[0].bookingShare.toLocaleString('en-IN')}%).`] : []),
    ...(comparison ? [`Bookings: ${fmtInt(comparison.rows[0].current)} against ${fmtInt(comparison.rows[0].previous)} in ${previous.label}${comparison.rows[0].percent !== null ? ` (${fmtPct(comparison.rows[0].percent)})` : ''}.`] : []),
  ];

  const tables = minimumReasons.length ? [] : [{
    key: 'categories',
    title: 'Bookings by service category',
    columns: [
      { key: 'label', label: 'Service category' },
      { key: 'bookings', label: 'Bookings', unit: 'bookings' },
      { key: 'bookingShare', label: 'Share of bookings', unit: '%' },
      { key: 'completed', label: 'Completed', unit: '%' },
      { key: 'cancelled', label: 'Cancelled', unit: '%' },
      { key: 'noShow', label: 'No-show', unit: '%' },
      { key: 'open', label: 'Status not updated', unit: '%' },
    ],
    rows,
    notes: [
      `Groups with fewer than ${t.minCustomersPerGroup} customers, ${t.minShopsPerGroup} providers or ${t.minBookingsPerGroup} bookings are combined into "Other".`,
      ...(sup.secondary ? [SECONDARY_NOTE] : []),
    ],
  }];
  if (seriesPublished && !minimumReasons.length) {
    tables.push({ key: 'monthly', title: 'Bookings by month', columns: [{ key: 'label', label: 'Month' }, { key: 'bookings', label: 'Bookings', unit: 'bookings' }], rows: monthRows.map(({ label, bookings }) => ({ label, bookings })), notes: [] });
  }

  return {
    sample: minimumReasons.length ? [] : [{ label: 'Bookings analysed', value: all.bookings, unit: 'bookings' }],
    tables,
    charts: minimumReasons.length ? [] : [
      { key: 'share', type: 'bar', table: 'categories', x: 'label', y: 'bookingShare', title: 'Share of bookings by service category', yLabel: 'Share of bookings (%)', unit: '%' },
      ...(tables.some((tb) => tb.key === 'monthly') ? [{ key: 'trend', type: 'line', table: 'monthly', x: 'label', y: 'bookings', title: 'Bookings per month', yLabel: 'Bookings', unit: 'bookings' }] : []),
    ],
    comparison: minimumReasons.length ? null : comparison,
    findings,
    limitations: [
      'Covers bookings made through Buyntra only.',
      'Outcomes are as recorded by the provider; a booking left as pending or confirmed after its date is shown as "status not updated", not as completed.',
      ...(monthRows.length > 1 && !seriesPublished ? ['At least one month did not meet the minimums, so the month-by-month breakdown is not shown.'] : []),
      ...comparisonLimitations(comparison),
      ...seasonalityLimitation(historyMonths, t),
    ],
    methodology: {
      summary: 'Service bookings per service category and their recorded outcome, from Buyntra appointment records.',
      steps: [
        `Select bookings scheduled for dates from ${formatDate(period.start)} to ${formatDate(period.end)}.`,
        'Group by the service category recorded at booking time.',
        'Per group: number of bookings and the share with each final status.',
        'Compare the total with the previous period of the same length.',
      ],
      included: ['All bookings scheduled in the period, whatever their status.'],
      excluded: ['Bookings scheduled outside the period.'],
    },
    suppression: { mergedGroups: sup.mergedCount, secondary: sup.secondary },
    meetsMinimums: minimumReasons.length === 0,
    minimumReasons,
  };
};

// ── Publishing checklist ─────────────────────────────────────────────────────
/**
 * Internal quality checklist for one report + snapshot. `required` checks
 * must pass before publishing; the rest are advice.
 */
export const qualityChecks = ({ report, snapshot, duplicates = [], t = RESEARCH_THRESHOLDS }) => {
  const checks = [];
  const add = (key, label, passed, detail = '', required = true) => checks.push({ key, label, passed: Boolean(passed), detail, required });
  const result = snapshot?.result;

  add('snapshot', 'Results generated', Boolean(result), result ? `Version ${snapshot.version}` : 'Run the calculation first.');
  if (!result) return checks;

  add('sample', 'Sample meets the minimums', result.meetsMinimums, result.minimumReasons?.join('; ') || '');
  const periodDays = snapshot.period ? Math.round((new Date(`${snapshot.period.end}T00:00:00Z`) - new Date(`${snapshot.period.start}T00:00:00Z`)) / 86400000) + 1 : null;
  add('period', `Data period of at least ${t.minPeriodDays} days`, periodDays === null || periodDays >= t.minPeriodDays, periodDays === null ? 'Snapshot of current listings' : `${periodDays} days`);
  add('methodology', 'Methodology documented', (result.methodology?.steps || []).length > 0);
  add('sources', 'Sources documented', (snapshot.sources || []).length > 0);
  add('findings', 'Findings come from the data', (result.findings || []).length > 0 && (result.tables || []).some((tb) => tb.rows.length));
  const privacy = scanForPersonalData({ result, sources: snapshot.sources });
  add('privacy', 'No personal or record-level data', privacy.length === 0, privacy.slice(0, 3).join('; '));
  add('limitations', 'Limitations stated', (result.limitations || []).length > 0);
  add('duplicate', 'Not a duplicate of a published report', duplicates.length === 0, duplicates.map((d) => d.slug).join(', '));
  add('title', 'Title between 10 and 110 characters', report.title?.length >= 10 && report.title.length <= 110, `${report.title?.length || 0} characters`);
  add('summary', 'Summary between 50 and 300 characters', report.summary?.length >= 50 && report.summary.length <= 300, `${report.summary?.length || 0} characters`);
  add('question', 'Research question stated', Boolean(report.researchQuestion?.trim()));
  add('interpretation', 'Editorial interpretation added (optional)', Boolean(report.interpretation?.trim()), 'Shown separately from the data, labelled as interpretation.', false);
  return checks;
};

export const blockingChecks = (checks) => checks.filter((c) => c.required && !c.passed);

// ── CSV export ───────────────────────────────────────────────────────────────
const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  let s = String(v);
  // Spreadsheet formula injection: a cell starting with = + - @ would run as a formula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvLine = (cells) => cells.map(csvCell).join(',');

/** CSV of every table in a snapshot, with source and method notes on top. */
export const snapshotToCsv = ({ title, url, snapshot }) => {
  const lines = [
    csvLine(['Report', title]),
    csvLine(['URL', url]),
    csvLine(['Version', snapshot.version]),
    csvLine(['Generated', snapshot.generatedAt ? new Date(snapshot.generatedAt).toISOString().slice(0, 10) : '']),
    csvLine(['Data period', snapshot.period ? `${snapshot.period.start} to ${snapshot.period.end}` : `Snapshot on ${snapshot.asOf}`]),
    csvLine(['Methodology version', snapshot.methodologyVersion]),
    ...snapshot.sources.map((s) => csvLine(['Source', `${s.name} (${s.type === 'first_party' ? 'Buyntra first-party data' : 'provided by businesses on Buyntra'})`])),
    csvLine(['Currency', 'INR']),
    '',
  ];
  for (const table of snapshot.result.tables) {
    lines.push(csvLine([table.title]));
    lines.push(csvLine(table.columns.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label))));
    for (const row of table.rows) lines.push(csvLine(table.columns.map((c) => row[c.key])));
    for (const note of table.notes || []) lines.push(csvLine([`Note: ${note}`]));
    lines.push('');
  }
  return `${lines.join('\r\n')}\r\n`;
};
