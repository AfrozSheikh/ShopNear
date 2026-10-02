/**
 * First-party referral measurement (see bd/src/services/referralService.js).
 *
 * When a browsing session starts, the utm_* parameters, the referrer's host and
 * the landing path are reported once; later page views, engagement and
 * conversions (signup, order, booking, shop listed) are reported against the
 * same session. The server keeps daily counters only — no cookies, no IPs, no
 * user ids — and visitors with Do Not Track or Global Privacy Control on are
 * not counted at all.
 *
 * Conversions are credited to the last non-direct source seen in the previous
 * 30 days, so someone who finds Buyntra through a Reddit thread and comes back
 * on their own two days later to order still counts towards Reddit.
 */

const API_URL = process.env.NEXT_PUBLIC_VITE_API_URL || 'http://localhost:3000/api/v1';

const SESSION_KEY = 'buyntra_ref_session';
const LAST_SESSION_KEY = 'buyntra_ref_last_session';
const ATTRIBUTION_KEY = 'buyntra_ref_attribution';
const SEEN_KEY = 'buyntra_ref_seen';

const SESSION_GAP_MS = 30 * 60 * 1000;
const ATTRIBUTION_MS = 30 * 24 * 60 * 60 * 1000;
export const ENGAGED_AFTER_MS = 10 * 1000;

// Staff screens are work, not visits: never start a session or count views there.
const STAFF_PATH = /^\/(admin|dashboard|delivery)(\/|$)/;

// 'local' | 'session'. Even touching window.sessionStorage can throw (blocked
// storage, sandboxed frames), so every access goes through these.
const storage = (kind) => (kind === 'local' ? window.localStorage : window.sessionStorage);

const read = (kind, key) => {
  try {
    return JSON.parse(storage(kind).getItem(key));
  } catch {
    return null;
  }
};

const write = (kind, key, value) => {
  try {
    storage(kind).setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: measurement is best-effort.
  }
};

let storageUsable;
// Without session storage every page view would look like a new session, so
// nothing is counted rather than counting wrongly.
const canStore = () => {
  if (storageUsable === undefined) {
    try {
      storage('session').setItem('buyntra_ref_probe', '1');
      storage('session').removeItem('buyntra_ref_probe');
      storageUsable = true;
    } catch {
      storageUsable = false;
    }
  }
  return storageUsable;
};

const optedOut = () =>
  typeof navigator === 'undefined'
  || navigator.doNotTrack === '1'
  || window.doNotTrack === '1'
  || navigator.globalPrivacyControl === true
  || navigator.webdriver === true
  || !canStore();

const referrerHost = () => {
  try {
    return document.referrer ? new URL(document.referrer).hostname : '';
  } catch {
    return '';
  }
};

const send = (payload) => {
  try {
    fetch(`${API_URL}/referrals/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never let measurement break the page.
  }
};

const isDirect = (s) => !s.utmSource && !s.referrerHost;

const sourceFields = (s) => ({
  utmSource: s.utmSource,
  utmMedium: s.utmMedium,
  utmCampaign: s.utmCampaign,
  referrerHost: s.referrerHost,
  landingPath: s.landingPath,
  visitor: s.visitor,
});

/**
 * The current session, starting one (and reporting its landing) if needed.
 * Returns null when the visitor has opted out or is on a staff screen.
 */
export const ensureSession = (pathname, search = '') => {
  if (optedOut()) return null;
  const existing = read('session', SESSION_KEY);
  if (existing) return existing;
  if (STAFF_PATH.test(pathname)) return null;

  const host = referrerHost();
  const now = Date.now();

  // A Buyntra link opened in a new tab carries on the session it came from
  // rather than starting a "direct" one.
  const last = read('local', LAST_SESSION_KEY);
  if (host === window.location.hostname && last && now - last.lastSeen < SESSION_GAP_MS) {
    const continued = { ...last.session, continued: true };
    write('session', SESSION_KEY, continued);
    return continued;
  }

  const params = new URLSearchParams(search);
  const session = {
    utmSource: params.get('utm_source') || '',
    utmMedium: params.get('utm_medium') || '',
    utmCampaign: params.get('utm_campaign') || '',
    referrerHost: host === window.location.hostname ? '' : host,
    landingPath: pathname,
    visitor: read('local', SEEN_KEY) ? 'returning' : 'new',
    engaged: false,
  };
  write('session', SESSION_KEY, session);
  write('local', SEEN_KEY, now);
  if (!isDirect(session)) write('local', ATTRIBUTION_KEY, { ...sourceFields(session), at: now });
  send({ event: 'landing', ...sourceFields(session) });
  return session;
};

const touch = (session) => write('local', LAST_SESSION_KEY, { session, lastSeen: Date.now() });

/** Counts a page view (and engagement on the second one). */
export const trackPageView = (pathname, search) => {
  if (STAFF_PATH.test(pathname)) return;
  const session = ensureSession(pathname, search);
  if (!session) return;
  session.pages = (session.pages || 0) + 1;
  write('session', SESSION_KEY, session);
  touch(session);
  send({ event: 'pageview', ...sourceFields(session) });
  if (session.pages >= 2) trackEngaged();
};

/** Marks the session engaged — once. */
export const trackEngaged = () => {
  if (optedOut()) return;
  const session = read('session', SESSION_KEY);
  if (!session || session.engaged) return;
  session.engaged = true;
  write('session', SESSION_KEY, session);
  touch(session);
  send({ event: 'engaged', ...sourceFields(session) });
};

/**
 * Counts a conversion: 'signup' | 'order' | 'booking' | 'shop_listed'.
 * Credited to the last non-direct source within 30 days, else this session.
 */
export const trackConversion = (event) => {
  if (optedOut()) return;
  const session = read('session', SESSION_KEY);
  const attribution = read('local', ATTRIBUTION_KEY);
  const credited = attribution && Date.now() - attribution.at < ATTRIBUTION_MS ? attribution : session;
  if (!credited) return;
  send({ event, ...sourceFields(credited) });
  trackEngaged();
};
