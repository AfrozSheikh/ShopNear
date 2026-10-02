/**
 * The calculations behind every research figure, as small pure functions so
 * each one can be tested and quoted in a report's methodology. No function here
 * reads the database; services/research/datasets.js feeds them aggregated rows.
 */

const finite = (values) => values.map(Number).filter((v) => Number.isFinite(v));

/** Value at quantile q (0–1) of a sorted array, linear interpolation (R type 7 / Excel PERCENTILE.INC). */
export const quantile = (sorted, q) => {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

/**
 * Price summary of positive prices: n, min, max, mean, median, quartiles.
 * Non-numeric and non-positive values are dropped (not real prices).
 */
export const summarizePrices = (prices) => {
  const sorted = finite(prices).filter((p) => p > 0).sort((a, b) => a - b);
  if (!sorted.length) return { n: 0 };
  const round = (v) => Math.round(v * 100) / 100;
  return {
    n: sorted.length,
    min: round(sorted[0]),
    p25: round(quantile(sorted, 0.25)),
    median: round(quantile(sorted, 0.5)),
    p75: round(quantile(sorted, 0.75)),
    max: round(sorted[sorted.length - 1]),
    mean: round(sorted.reduce((s, v) => s + v, 0) / sorted.length),
  };
};

/** part / whole as a percentage with one decimal, or null when whole is 0. */
export const percentage = (part, whole) => {
  if (!Number.isFinite(part) || !Number.isFinite(whole) || whole <= 0) return null;
  return Math.round((part / whole) * 1000) / 10;
};

/**
 * Change from `previous` to `current`: absolute and percentage. The
 * percentage is null when there is no previous value to compare with (0 or
 * missing) — "+∞%" is not a statistic.
 */
export const change = (previous, current) => {
  if (!Number.isFinite(previous) || !Number.isFinite(current)) return { previous, current, absolute: null, percent: null };
  return {
    previous,
    current,
    absolute: Math.round((current - previous) * 100) / 100,
    percent: previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null,
  };
};

/** 'YYYY-MM' of a date in UTC. */
export const monthKey = (date) => new Date(date).toISOString().slice(0, 7);

/**
 * Complete calendar months fully inside [start, end] (UTC), oldest first. A
 * month that is cut by the period, or not yet over, is not complete.
 */
export const completeMonths = (start, end, now = new Date()) => {
  const s = new Date(start);
  // A period covers whole days: its end is the end of its last day. A month
  // still running (or after today) is never complete.
  const lastDay = new Date(Math.min(endOfDay(end).getTime(), now.getTime() - 1));
  const months = [];
  let cursor = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + (s.getUTCDate() === 1 && s.getUTCHours() === 0 ? 0 : 1), 1));
  for (;;) {
    const next = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    if (next.getTime() - 1 > lastDay.getTime()) break;
    months.push(monthKey(cursor));
    cursor = next;
  }
  return months;
};

/** The last millisecond of a date's UTC day, so a period end includes that whole day. */
export const endOfDay = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
};

/** The first millisecond of a date's UTC day. */
export const startOfDay = (date) => {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

/** The period of the same length immediately before [start, end]. */
export const previousPeriod = (start, end) => {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return { start: new Date(s - (e - s) - 1), end: new Date(s - 1) };
};

/**
 * Splits groups into those that clear every threshold and those suppressed,
 * with the reason. `checks` is [{ field, min, reason }].
 */
export const applyThresholds = (groups, checks) => {
  const visible = [];
  const suppressed = [];
  for (const group of groups) {
    const failed = checks.find((c) => !(Number(group[c.field]) >= c.min));
    if (failed) suppressed.push({ key: group.key, label: group.label, reason: failed.reason });
    else visible.push(group);
  }
  return { visible, suppressed };
};
