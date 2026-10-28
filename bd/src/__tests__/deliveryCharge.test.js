import { computeDeliveryCharge, describeDeliveryPricing } from '../utils/deliveryCharge.js';

const shop = {
  deliveryCharge: 20,
  deliveryBaseDistance: 2,
  deliveryChargePerKm: 8,
  maxDeliveryCharge: 0,
  freeDeliveryAbove: 0,
};

describe('computeDeliveryCharge', () => {
  it('keeps the old flat fee when there is no per-km rate', () => {
    const flat = { deliveryCharge: 30 };
    expect(computeDeliveryCharge(flat, { distanceKm: 1 }).charge).toBe(30);
    expect(computeDeliveryCharge(flat, { distanceKm: 9.7 }).charge).toBe(30);
  });

  it('charges only the base fee inside the base distance', () => {
    expect(computeDeliveryCharge(shop, { distanceKm: 0.4 }).charge).toBe(20);
    expect(computeDeliveryCharge(shop, { distanceKm: 2 }).charge).toBe(20);
    expect(computeDeliveryCharge(shop, { distanceKm: 2.04 }).charge).toBe(20); // rounds to 2.0 km
  });

  it('adds the per-km rate for every started km beyond the base distance', () => {
    expect(computeDeliveryCharge(shop, { distanceKm: 2.1 }).charge).toBe(28);
    expect(computeDeliveryCharge(shop, { distanceKm: 3 }).charge).toBe(28);
    expect(computeDeliveryCharge(shop, { distanceKm: 3.3 }).charge).toBe(36);
    expect(computeDeliveryCharge(shop, { distanceKm: 10 }).charge).toBe(84);
  });

  it('caps the charge but never below the base fee', () => {
    expect(computeDeliveryCharge({ ...shop, maxDeliveryCharge: 50 }, { distanceKm: 10 }).charge).toBe(50);
    expect(computeDeliveryCharge({ ...shop, maxDeliveryCharge: 5 }, { distanceKm: 10 }).charge).toBe(20);
  });

  it('waives delivery at the free-delivery threshold', () => {
    const generous = { ...shop, freeDeliveryAbove: 499 };
    expect(computeDeliveryCharge(generous, { distanceKm: 6, subtotal: 498 }).charge).toBe(52);
    const waived = computeDeliveryCharge(generous, { distanceKm: 6, subtotal: 499 });
    expect(waived.charge).toBe(0);
    expect(waived.freeDelivery).toBe(true);
    expect(waived.chargeBeforeWaiver).toBe(52);
  });

  it('falls back to the base fee when the distance is unknown', () => {
    const quote = computeDeliveryCharge(shop, { distanceKm: null });
    expect(quote.charge).toBe(20);
    expect(quote.distanceKm).toBeNull();
  });

  it('treats missing or blank settings as zero', () => {
    expect(computeDeliveryCharge({}, { distanceKm: 5 }).charge).toBe(0);
    expect(computeDeliveryCharge({ deliveryCharge: null, deliveryChargePerKm: '' }, { distanceKm: 5 }).charge).toBe(0);
  });
});

describe('base distance', () => {
  const perKm = { deliveryCharge: 20, deliveryChargePerKm: 10 };
  it('uses the 2 km model default when none is stored', () => {
    expect(computeDeliveryCharge(perKm, { distanceKm: 3 }).charge).toBe(30);
    expect(computeDeliveryCharge({ ...perKm, deliveryBaseDistance: null }, { distanceKm: 3 }).charge).toBe(30);
  });
  it('honours an explicit 0 km: every km is charged', () => {
    expect(computeDeliveryCharge({ ...perKm, deliveryBaseDistance: 0 }, { distanceKm: 0.3 }).charge).toBe(30);
    // The first km is always charged, even at 0 km or an unknown distance.
    expect(computeDeliveryCharge({ ...perKm, deliveryBaseDistance: 0 }, { distanceKm: 0 }).charge).toBe(30);
    expect(computeDeliveryCharge({ ...perKm, deliveryBaseDistance: 0 }, { distanceKm: null }).charge).toBe(30);
  });
});

describe('describeDeliveryPricing', () => {
  it('describes flat and distance-based pricing', () => {
    expect(describeDeliveryPricing({ deliveryCharge: 0 })).toBe('Free');
    expect(describeDeliveryPricing({ deliveryCharge: 30 })).toBe('₹30');
    expect(describeDeliveryPricing({ ...shop, maxDeliveryCharge: 60, freeDeliveryAbove: 499 }))
      .toBe('₹20 for the first 2 km, then ₹8/km (max ₹60); free above ₹499');
  });

  it('describes the per-km-only pricing the shop form sets up', () => {
    const perKmOnly = { deliveryCharge: 0, deliveryBaseDistance: 0, deliveryChargePerKm: 10, maxDeliveryCharge: 60, freeDeliveryAbove: 499 };
    expect(describeDeliveryPricing(perKmOnly)).toBe('₹10/km (max ₹60); free above ₹499');
    expect(computeDeliveryCharge(perKmOnly, { distanceKm: 3 }).charge).toBe(30);
    expect(computeDeliveryCharge(perKmOnly, { distanceKm: 0.4 }).charge).toBe(10);
    expect(computeDeliveryCharge(perKmOnly, { distanceKm: 9 }).charge).toBe(60);
    expect(computeDeliveryCharge(perKmOnly, { distanceKm: null }).charge).toBe(10);
    expect(computeDeliveryCharge(perKmOnly, { distanceKm: 3, subtotal: 499 }).charge).toBe(0);
  });
});
