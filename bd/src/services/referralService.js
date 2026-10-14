/**
 * First-party referral measurement: how visits from Reddit (and every other
 * source) arrive, which public pages they land on, and what those sessions go
 * on to do. Stores daily counters only (see models/ReferralStat.js); the
 * classification rules live in utils/referral.js.
 *
 * The figures are directional: events are reported by the browser, visitors
 * with Do Not Track / Global Privacy Control are not counted, and conversions
 * are credited to the last non-direct source seen in the previous 30 days.
 */
import ReferralStat from '../models/ReferralStat.js';
import { todayInAppTz } from '../utils/appTime.js';
import {
  REFERRAL_EVENTS,
  classifyReferral,
  normalizeLandingPath,
} from '../utils/referral.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_LIMIT = 25;

const METRIC_FOR_EVENT = {
  landing: 'sessions',
  engaged: 'engagedSessions',
  pageview: 'pageViews',
  signup: 'signups',
  order: 'orders',
  booking: 'bookings',
  shop_listed: 'shopsListed',
};

const emptyMetrics = () => ({
  sessions: 0,
  newVisitors: 0,
  returningVisitors: 0,
  engagedSessions: 0,
  pageViews: 0,
  signups: 0,
  orders: 0,
  bookings: 0,
  shopsListed: 0,
});

/**
 * Count one event. Invalid input is ignored rather than rejected: this is
 * measurement, and a bad beacon must never surface as an error to a visitor.
 */
const recordEvent = async (body = {}) => {
  const event = String(body.event || '');
  if (!REFERRAL_EVENTS.includes(event)) return false;

  const { source, medium, campaign, otherHost } = classifyReferral({
    utmSource: body.utmSource,
    utmMedium: body.utmMedium,
    utmCampaign: body.utmCampaign,
    referrerHost: body.referrerHost,
  });
  const day = todayInAppTz();
  const key = {
    day,
    event,
    source,
    medium,
    campaign,
    otherHost,
    landingPath: normalizeLandingPath(body.landingPath),
    visitor: body.visitor === 'returning' ? 'returning' : 'new',
  };

  await ReferralStat.updateOne(
    key,
    { $inc: { count: 1 }, $setOnInsert: { dayDate: new Date(`${day}T00:00:00Z`) } },
    { upsert: true }
  );
  return true;
};

/** Adds grouped {_id: {event, visitor?}, count} rows into a metrics object. */
const addCounts = (metrics, event, visitor, count) => {
  const metric = METRIC_FOR_EVENT[event];
  if (metric) metrics[metric] += count;
  if (event === 'landing') metrics[visitor === 'returning' ? 'returningVisitors' : 'newVisitors'] += count;
  return metrics;
};

/** Rows grouped by `field` (+ event, visitor) → [{ [field]: value, ...metrics }]. */
const pivot = (rows, field) => {
  const byKey = new Map();
  for (const { _id, count } of rows) {
    const value = _id[field];
    if (!byKey.has(value)) byKey.set(value, { [field]: value, ...emptyMetrics() });
    addCounts(byKey.get(value), _id.event, _id.visitor, count);
  }
  return [...byKey.values()];
};

const groupBy = (fields) => ({
  $group: {
    _id: Object.fromEntries([...fields, 'event', 'visitor'].map((f) => [f, `$${f}`])),
    count: { $sum: '$count' },
  },
});

const bySessionsDesc = (a, b) => b.sessions - a.sessions || b.pageViews - a.pageViews;

/**
 * Report for the last `days` days: totals per source, and for one `source`
 * its landing pages, campaigns, daily trend and (for "other") referrer hosts.
 */
const getReport = async ({ days = 30, source = 'reddit' } = {}) => {
  const span = Math.min(Math.max(Number.parseInt(days, 10) || 30, 1), 365);
  const since = todayInAppTz(new Date(Date.now() - (span - 1) * DAY_MS));
  const focus = String(source || 'reddit').toLowerCase().slice(0, 20);

  const [result] = await ReferralStat.aggregate([
    { $match: { day: { $gte: since } } },
    {
      $facet: {
        bySource: [groupBy(['source'])],
        landingPages: [{ $match: { source: focus } }, groupBy(['landingPath'])],
        campaigns: [{ $match: { source: focus } }, groupBy(['campaign'])],
        daily: [{ $match: { source: focus } }, groupBy(['day'])],
        otherHosts: [{ $match: { source: 'other', event: 'landing' } }, groupBy(['otherHost'])],
      },
    },
  ]);

  const sources = pivot(result.bySource, 'source').sort(bySessionsDesc);
  const totals = sources.reduce((sum, row) => {
    for (const key of Object.keys(sum)) sum[key] += row[key];
    return sum;
  }, emptyMetrics());

  return {
    generatedAt: new Date().toISOString(),
    days: span,
    since,
    source: focus,
    totals,
    sources,
    focus: sources.find((row) => row.source === focus) || { source: focus, ...emptyMetrics() },
    landingPages: pivot(result.landingPages, 'landingPath').sort(bySessionsDesc).slice(0, TOP_LIMIT),
    campaigns: pivot(result.campaigns, 'campaign').sort(bySessionsDesc).slice(0, TOP_LIMIT),
    daily: pivot(result.daily, 'day').sort((a, b) => a.day.localeCompare(b.day)),
    otherHosts: pivot(result.otherHosts, 'otherHost').sort(bySessionsDesc).slice(0, TOP_LIMIT),
  };
};

export default { recordEvent, getReport };
