// Open/closed from a shop's weekly businessHours, read in shop time (IST) so a
// customer whose phone is set to another timezone sees the same thing the
// order flow enforces. Mirrors bd/src/utils/shopHours.js.

const SHOP_TIMEZONE = 'Asia/Kolkata';
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const windowFor = (hours) => {
  if (!hours || hours.closed || !HHMM.test(hours.open || '') || !HHMM.test(hours.close || '')) return null;
  const open = toMinutes(hours.open);
  const close = toMinutes(hours.close);
  return { open, close, overnight: close <= open };
};

const nowInShopTime = (now) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: SHOP_TIMEZONE,
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now).map((p) => [p.type, p.value])
  );
  return { weekday: DAYS.indexOf(parts.weekday.toLowerCase()), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
};

/**
 * true / false for open / closed right now; null when the shop hasn't set
 * any times (shown as unknown, never as closed). Handles hours that run past
 * midnight, e.g. 18:00–02:00.
 */
export const getOpenStatus = (businessHours, now = new Date()) => {
  if (!businessHours) return null;
  if (DAYS.every((day) => businessHours[day]?.closed === true)) return false;
  const windows = DAYS.map((day) => windowFor(businessHours[day]));
  if (!windows.some(Boolean)) return null;

  const { weekday, minutes } = nowInShopTime(now);
  const today = windows[weekday];
  const yesterday = windows[(weekday + 6) % 7];

  if (yesterday?.overnight && yesterday.open !== yesterday.close && minutes < yesterday.close) return true;
  if (!today) return false;
  if (today.open === today.close) return true;
  return today.overnight ? minutes >= today.open : minutes >= today.open && minutes < today.close;
};

// "9:00 AM" from "09:00".
export const formatShopTime = (hhmm) => {
  if (!HHMM.test(hhmm || '')) return hhmm || '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
