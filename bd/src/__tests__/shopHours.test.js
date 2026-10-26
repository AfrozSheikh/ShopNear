import { buildOrderingStatus, getShopOpenState, isStrictHoursShop } from '../utils/shopHours.js';

// 2026-10-26 is a Monday. Times are given in IST (the app timezone).
const ist = (date, time) => new Date(`${date}T${time}:00+05:30`);
const MONDAY = '2026-10-26';
const TUESDAY = '2026-10-27';
const SUNDAY = '2026-11-01';

const week = (open, close, overrides = {}) => ({
  monday: { open, close, closed: false },
  tuesday: { open, close, closed: false },
  wednesday: { open, close, closed: false },
  thursday: { open, close, closed: false },
  friday: { open, close, closed: false },
  saturday: { open, close, closed: false },
  sunday: { open, close, closed: true },
  ...overrides,
});

describe('getShopOpenState', () => {
  const hours = week('09:00', '21:00');

  it('is open inside the day window and closed outside it', () => {
    expect(getShopOpenState(hours, ist(MONDAY, '09:00')).isOpen).toBe(true);
    expect(getShopOpenState(hours, ist(MONDAY, '20:59')).isOpen).toBe(true);
    expect(getShopOpenState(hours, ist(MONDAY, '21:00')).isOpen).toBe(false);
    expect(getShopOpenState(hours, ist(MONDAY, '08:59')).isOpen).toBe(false);
  });

  it('reads the clock in IST, not the server timezone', () => {
    // 04:00 UTC is 09:30 IST: open, although a UTC clock would say 04:00.
    expect(getShopOpenState(hours, new Date('2026-10-26T04:00:00Z')).isOpen).toBe(true);
    // 19:00 UTC Sunday is 00:30 IST Monday, so it's Monday's hours that apply.
    expect(getShopOpenState(hours, new Date('2026-10-25T19:00:00Z'))).toMatchObject({
      isOpen: false,
      nextOpen: { dayOffset: 0, day: 'monday', time: '09:00' },
    });
  });

  it('keeps a day marked closed closed and points to the next open day', () => {
    expect(getShopOpenState(hours, ist(SUNDAY, '12:00'))).toMatchObject({
      isOpen: false,
      nextOpen: { dayOffset: 1, day: 'monday', time: '09:00' },
    });
  });

  it('points to later today before opening and tomorrow after closing', () => {
    expect(getShopOpenState(hours, ist(MONDAY, '07:00')).nextOpen).toMatchObject({ dayOffset: 0 });
    expect(getShopOpenState(hours, ist(MONDAY, '22:00')).nextOpen).toMatchObject({ dayOffset: 1, day: 'tuesday' });
  });

  it('handles hours that run past midnight, including the next morning tail', () => {
    const late = week('18:00', '02:00');
    expect(getShopOpenState(late, ist(MONDAY, '23:30')).isOpen).toBe(true);
    expect(getShopOpenState(late, ist(TUESDAY, '01:30'))).toMatchObject({ isOpen: true, closesAt: '02:00' });
    expect(getShopOpenState(late, ist(TUESDAY, '02:30')).isOpen).toBe(false);
    expect(getShopOpenState(late, ist(MONDAY, '12:00')).isOpen).toBe(false);
    // Saturday night runs into Sunday even though Sunday itself is closed.
    expect(getShopOpenState(late, ist(SUNDAY, '01:00')).isOpen).toBe(true);
  });

  it('treats equal open and close times as open all day', () => {
    expect(getShopOpenState(week('00:00', '00:00'), ist(MONDAY, '03:00')).isOpen).toBe(true);
  });

  it('keeps a shop with every day switched off closed', () => {
    const allClosed = Object.fromEntries(Object.keys(week('09:00', '21:00')).map((day) => [day, { closed: true }]));
    expect(getShopOpenState(allClosed, ist(MONDAY, '12:00'))).toMatchObject({ hoursSet: true, isOpen: false, nextOpen: null });
  });

  it('never blocks a shop that has not set any times', () => {
    expect(getShopOpenState(undefined, ist(MONDAY, '03:00'))).toMatchObject({ hoursSet: false, isOpen: true });
    // The schema default: no times, Sunday flagged closed.
    const schemaDefault = { monday: { closed: false }, sunday: { closed: true } };
    expect(getShopOpenState(schemaDefault, ist(SUNDAY, '03:00'))).toMatchObject({ hoursSet: false, isOpen: true });
  });
});

describe('ordering rules', () => {
  const closedNow = ist(MONDAY, '23:00');
  const shop = (businessCategory, extra = {}) => ({ name: 'Test Shop', businessCategory, businessHours: week('09:00', '21:00'), ...extra });

  it('classifies food, salon and service shops as strict', () => {
    expect(isStrictHoursShop(shop('restaurant'))).toBe(true);
    expect(isStrictHoursShop(shop('bakery'))).toBe(true);
    expect(isStrictHoursShop(shop('salon'))).toBe(true);
    expect(isStrictHoursShop(shop('grocery', { businessType: 'service_center' }))).toBe(true);
    expect(isStrictHoursShop(shop('grocery', { businessType: 'hybrid' }))).toBe(true);
    expect(isStrictHoursShop(shop('grocery'), true)).toBe(true);
    expect(isStrictHoursShop(shop('grocery', { businessType: 'retail_store' }))).toBe(false);
  });

  it('stops a closed restaurant from taking orders', () => {
    const status = buildOrderingStatus(shop('restaurant'), { now: closedNow });
    expect(status).toMatchObject({ isOpen: false, strict: true, acceptingOrders: false, preOrder: false });
    expect(status.message).toMatch(/isn't taking orders/);
    expect(status.nextOpenLabel).toBe('tomorrow at 9:00 AM');
  });

  it('lets a closed grocery take a pre-order', () => {
    const status = buildOrderingStatus(shop('grocery'), { now: closedNow });
    expect(status).toMatchObject({ isOpen: false, strict: false, acceptingOrders: true, preOrder: true });
    expect(status.message).toMatch(/pre-order/);
  });

  it('lets an open strict shop take orders with no message', () => {
    const status = buildOrderingStatus(shop('restaurant'), { now: ist(MONDAY, '12:00') });
    expect(status).toMatchObject({ isOpen: true, acceptingOrders: true, preOrder: false, message: null });
  });
});
