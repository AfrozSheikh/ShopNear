import { BUSINESS_TYPE } from '../config/constants.js';
import { isValidTimeString, nowMinutesInAppTz, timeToMinutes, todayInAppTz } from './appTime.js';

// Whether a shop is open right now, read from its weekly businessHours in the
// app timezone (not the server's clock, which is UTC in production).

export const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Food is made to order and services need someone present, so these shops
// can't take orders while closed. Every other shop accepts pre-orders.
export const STRICT_HOURS_CATEGORIES = ['restaurant', 'bakery', 'salon'];
const STRICT_BUSINESS_TYPES = [BUSINESS_TYPE.SERVICE_CENTER, BUSINESS_TYPE.HYBRID];

const plain = (hours) => (hours && typeof hours.toObject === 'function' ? hours.toObject() : hours);

// A day the shop has real open/close times for.
const windowFor = (hours) => {
  if (!hours || hours.closed) return null;
  if (!isValidTimeString(hours.open) || !isValidTimeString(hours.close)) return null;
  const open = timeToMinutes(hours.open);
  const close = timeToMinutes(hours.close);
  // close <= open runs past midnight (18:00–02:00); equal times mean 24 hours.
  return { open, close, overnight: close <= open, openText: hours.open, closeText: hours.close };
};

const formatTime = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
};

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatNextOpen = (nextOpen) => {
  if (!nextOpen) return null;
  const when = nextOpen.dayOffset === 0 ? 'today' : nextOpen.dayOffset === 1 ? 'tomorrow' : `on ${capitalize(nextOpen.day)}`;
  return `${when} at ${formatTime(nextOpen.time)}`;
};

/**
 * Open/closed state of a shop at `now`.
 *
 * A shop that has never set any times counts as open (`hoursSet: false`):
 * missing data must not block orders. A shop with every day switched off is
 * closed with no next opening. A day marked closed is closed, and the
 * tail of the previous day's past-midnight window still counts as open.
 */
export const getShopOpenState = (businessHours, now = new Date()) => {
  const hours = plain(businessHours) || {};
  const windows = DAY_NAMES.map((day) => windowFor(plain(hours[day])));
  // Every day switched off is a deliberate "closed until further notice".
  if (DAY_NAMES.every((day) => plain(hours[day])?.closed === true)) {
    return { hoursSet: true, isOpen: false, closesAt: null, nextOpen: null };
  }
  const hoursSet = windows.some(Boolean);
  if (!hoursSet) return { hoursSet: false, isOpen: true, closesAt: null, nextOpen: null };

  const weekday = new Date(`${todayInAppTz(now)}T00:00:00Z`).getUTCDay();
  const minutes = nowMinutesInAppTz(now);
  const today = windows[weekday];
  const yesterday = windows[(weekday + 6) % 7];

  if (yesterday?.overnight && yesterday.open !== yesterday.close && minutes < yesterday.close) {
    return { hoursSet, isOpen: true, closesAt: yesterday.closeText, nextOpen: null };
  }
  if (today) {
    const inWindow = today.open === today.close
      || (today.overnight ? minutes >= today.open : minutes >= today.open && minutes < today.close);
    if (inWindow) return { hoursSet, isOpen: true, closesAt: today.closeText, nextOpen: null };
  }

  let nextOpen = null;
  if (today && minutes < today.open) {
    nextOpen = { dayOffset: 0, day: DAY_NAMES[weekday], time: today.openText };
  } else {
    for (let offset = 1; offset <= 7; offset += 1) {
      const index = (weekday + offset) % 7;
      if (windows[index]) {
        nextOpen = { dayOffset: offset, day: DAY_NAMES[index], time: windows[index].openText };
        break;
      }
    }
  }
  return { hoursSet, isOpen: false, closesAt: null, nextOpen };
};

// Shops that must stop taking orders outside their hours.
export const isStrictHoursShop = (shop, hasServices = false) =>
  STRICT_HOURS_CATEGORIES.includes(shop?.businessCategory)
  || STRICT_BUSINESS_TYPES.includes(shop?.businessType)
  || Boolean(hasServices);

/**
 * What a customer can do with this shop right now. `acceptingOrders` is false
 * only for a strict shop outside its hours; a normal shop that is closed takes
 * the order as a pre-order.
 */
export const buildOrderingStatus = (shop, { hasServices = false, now = new Date() } = {}) => {
  const state = getShopOpenState(shop?.businessHours, now);
  const strict = isStrictHoursShop(shop, hasServices);
  const nextOpenLabel = formatNextOpen(state.nextOpen);
  const name = shop?.name || 'This shop';

  let message = null;
  if (!state.isOpen && strict) {
    message = `${name} is closed right now and isn't taking orders.${nextOpenLabel ? ` It opens ${nextOpenLabel}.` : ''}`;
  } else if (!state.isOpen) {
    message = `${name} is closed right now. You can still place a pre-order; the shop will confirm it when it opens${nextOpenLabel ? ` ${nextOpenLabel}` : ''}.`;
  }

  return {
    isOpen: state.isOpen,
    hoursSet: state.hoursSet,
    closesAt: state.closesAt,
    nextOpen: state.nextOpen,
    nextOpenLabel,
    strict,
    acceptingOrders: state.isOpen || !strict,
    preOrder: !state.isOpen && !strict,
    message,
  };
};
