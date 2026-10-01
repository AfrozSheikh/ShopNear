// Bookings are stored as calendar strings (YYYY-MM-DD + HH:MM) in the
// business's local time, so "today" and "now" must be read in that timezone,
// not UTC — otherwise between 00:00 and 05:30 IST the server still thinks it
// is yesterday. Override with APP_TIMEZONE for another region.
const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const partsInAppTz = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map((p) => [p.type, p.value]));
};

// 'YYYY-MM-DD' for the current day in the app timezone.
export const todayInAppTz = (date = new Date()) => {
  const p = partsInAppTz(date);
  return `${p.year}-${p.month}-${p.day}`;
};

// Minutes since midnight right now in the app timezone.
export const nowMinutesInAppTz = (date = new Date()) => {
  const p = partsInAppTz(date);
  return Number(p.hour) * 60 + Number(p.minute);
};

export const isValidDateString = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());

export const isValidTimeString = (value) =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export const timeToMinutes = (value) => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};
