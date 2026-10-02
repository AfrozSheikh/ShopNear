/**
 * Referral attribution: turns what a browser reports about how a visit started
 * (utm_* parameters, the referrer's host, the landing path) into a small, fixed
 * set of values for the daily counters in models/ReferralStat.js.
 *
 * Everything is normalised to a closed vocabulary or a short slug, so a client
 * cannot grow the collection with arbitrary keys, and nothing that identifies a
 * visitor (IP, user, full referrer URL, query string) is ever kept.
 */

export const REFERRAL_EVENTS = [
  'landing',   // a browsing session started
  'engaged',   // that session viewed a second page or stayed 10s+ in view
  'pageview',  // any page view in the session (counted against its landing page)
  'signup',    // email verified for a new account
  'order',     // an order was placed
  'booking',   // a service appointment was booked
  'shop_listed', // a shop owner submitted a new shop
];

// Referrer host (or utm_source) → source. Matched against the end of the host
// so m.facebook.com, old.reddit.com, l.instagram.com etc. all resolve.
const SOURCE_HOSTS = [
  ['reddit', ['reddit.com', 'redd.it', 'reddit.app.link']],
  ['google', ['google.com', 'google.co.in', 'googleusercontent.com']],
  ['bing', ['bing.com']],
  ['duckduckgo', ['duckduckgo.com']],
  ['yahoo', ['yahoo.com']],
  ['facebook', ['facebook.com', 'fb.com', 'fb.me']],
  ['instagram', ['instagram.com']],
  ['x', ['x.com', 'twitter.com', 't.co']],
  ['linkedin', ['linkedin.com', 'lnkd.in']],
  ['youtube', ['youtube.com', 'youtu.be']],
  ['whatsapp', ['whatsapp.com', 'wa.me']],
  ['chatgpt', ['chatgpt.com', 'openai.com']],
  ['perplexity', ['perplexity.ai']],
];

export const REFERRAL_SOURCES = [...SOURCE_HOSTS.map(([source]) => source), 'other', 'direct'];

const SEARCH_ENGINES = new Set(['google', 'bing', 'duckduckgo', 'yahoo']);
const SOCIAL = new Set(['reddit', 'facebook', 'instagram', 'x', 'linkedin', 'youtube', 'whatsapp']);

// The site's own hosts: navigating within Buyntra is not a referral.
const OWN_HOSTS = ['buyntra.in', 'localhost'];

const HOST_PATTERN = /^[a-z0-9.-]{1,253}$/;
const SLUG_PATTERN = /[^a-z0-9_-]+/g;

const hostMatches = (host, domain) => host === domain || host.endsWith(`.${domain}`);

/** Lower-cased host, or '' when the value is not a plausible hostname. */
// Only strings count: a JSON body can carry objects where text is expected.
const text = (value) => (typeof value === 'string' ? value : '');

export const normalizeHost = (value) => {
  const host = text(value).trim().toLowerCase().replace(/^www\./, '');
  return HOST_PATTERN.test(host) ? host : '';
};

/** A short lowercase slug for utm_* values; '' when nothing usable remains. */
export const normalizeSlug = (value, max = 40) =>
  text(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(SLUG_PATTERN, '')
    .slice(0, max);

const sourceForHost = (host) => {
  if (!host) return null;
  if (host.startsWith('google.') || host.includes('.google.')) return 'google';
  const match = SOURCE_HOSTS.find(([, domains]) => domains.some((d) => hostMatches(host, d)));
  return match ? match[0] : null;
};

/**
 * Where a visit came from. utm_source wins over the referrer, because Reddit's
 * apps (and many in-app browsers) send no referrer at all — a tagged link is
 * the only way those visits are not counted as direct.
 *
 * @returns {{ source: string, medium: string, campaign: string, otherHost: string }}
 */
export const classifyReferral = ({ utmSource, utmMedium, utmCampaign, referrerHost } = {}) => {
  const host = normalizeHost(referrerHost);
  const internal = host && OWN_HOSTS.some((d) => hostMatches(host, d));
  const external = Boolean(host) && !internal;
  const tagged = normalizeSlug(utmSource);

  let source = 'direct';
  if (tagged) source = sourceForHost(tagged) || sourceForHost(`${tagged}.com`) || 'other';
  else if (external) source = sourceForHost(host) || 'other';

  const defaultMedium = source === 'direct' ? 'none'
    : SEARCH_ENGINES.has(source) ? 'organic'
      : SOCIAL.has(source) ? 'social'
        : 'referral';

  return {
    source,
    medium: normalizeSlug(utmMedium, 20) || defaultMedium,
    campaign: normalizeSlug(utmCampaign),
    // Kept only for unrecognised referrers, so new sources show up in the report.
    otherHost: source === 'other' ? (external ? host : tagged) : '',
  };
};

// Public, indexable routes (mirrors INDEXABLE_PATTERNS in the frontend's
// seo/config.js, plus /compare). Any other landing page — an account screen, a
// cart, a password-reset link — is recorded as "(private)", so a URL that
// carries a token or an order id is never stored.
const PUBLIC_PATHS = [
  /^\/$/,
  /^\/(shops|products|services)(\/[A-Za-z0-9_-]+)?$/,
  /^\/products\/c\/[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  /^\/locations(\/[a-z0-9-]+){0,3}$/,
  /^\/compare(\/[a-z]+\/[a-z0-9-]+)?$/,
  /^\/(about|contact|faq|sell|shipping-returns|privacy|terms)$/,
];

export const PRIVATE_PATH = '(private)';

/** The landing path to store: a public route without query/hash, or "(private)". */
export const normalizeLandingPath = (value) => {
  const path = (text(value) || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (path.length > 160) return PRIVATE_PATH;
  return PUBLIC_PATHS.some((pattern) => pattern.test(path)) ? path : PRIVATE_PATH;
};

// Crawlers and headless renderers that run JavaScript would otherwise be
// counted as visits. (Link-preview fetchers do not run scripts, so they never
// reach this endpoint.)
const BOT_UA = /bot|crawler|spider|crawl|slurp|headless|lighthouse|pagespeed|python-requests|curl|wget/i;

export const isBotUserAgent = (ua) => !ua || BOT_UA.test(ua);
