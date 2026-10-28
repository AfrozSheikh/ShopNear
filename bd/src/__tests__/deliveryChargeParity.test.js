// The checkout previews the delivery charge with frontend/src/utils/deliveryCharge.js
// and the server charges with bd/src/utils/deliveryCharge.js. If the two ever
// disagree the customer is shown one price and charged another.
import * as server from '../utils/deliveryCharge.js';
import * as checkout from '../../../frontend/src/utils/deliveryCharge.js';
import { validate, shopDeliveryValidation } from '../middleware/validation.js';

// Same rounding the checkout applies to its haversine distance (utils/helpers.js).
const checkoutDistance = (km) => Math.round(km * 10) / 10;

describe('checkout preview matches the server charge', () => {
  const shops = [];
  for (const deliveryCharge of [0, 15, 20, 29.5])
    for (const deliveryBaseDistance of [0, 1.5, 2, 5])
      for (const deliveryChargePerKm of [0, 5, 8, 12.5])
        for (const maxDeliveryCharge of [0, 10, 60])
          for (const freeDeliveryAbove of [0, 499])
            shops.push({ deliveryCharge, deliveryBaseDistance, deliveryChargePerKm, maxDeliveryCharge, freeDeliveryAbove });

  // Raw distances with awkward fractions, including ones that sit near a rounding edge.
  const distances = [0, 0.04, 0.05, 1.95, 2, 2.0499, 2.05, 2.1, 3.3, 4.96, 5.04, 7.25, 9.999, 12.3456, 25];

  it.each([0, 498.99, 499, 1500])('for every shop and distance at subtotal %p', (subtotal) => {
    for (const shop of shops) {
      for (const raw of distances) {
        const onServer = server.computeDeliveryCharge(shop, { distanceKm: raw, subtotal });
        const preview = checkout.computeDeliveryCharge(shop, { distanceKm: checkoutDistance(raw), subtotal });
        if (onServer.charge !== preview.charge) {
          throw new Error(`Mismatch for ${JSON.stringify(shop)} at ${raw} km: server ${onServer.charge}, checkout ${preview.charge}`);
        }
      }
    }
  });

  it('describes pricing the same way', () => {
    for (const shop of shops) expect(checkout.describeDeliveryPricing(shop)).toBe(server.describeDeliveryPricing(shop));
  });

  it('never returns a negative, fractional-paisa or non-finite charge', () => {
    for (const shop of shops) {
      for (const raw of distances) {
        const { charge } = server.computeDeliveryCharge(shop, { distanceKm: raw });
        expect(Number.isFinite(charge)).toBe(true);
        expect(charge).toBeGreaterThanOrEqual(0);
        expect(Math.round(charge * 100)).toBeCloseTo(charge * 100, 6);
      }
    }
  });

  it('never charges less for a farther customer', () => {
    for (const shop of shops) {
      let previous = -1;
      for (let tenths = 0; tenths <= 250; tenths += 1) {
        const { charge } = server.computeDeliveryCharge(shop, { distanceKm: tenths / 10 });
        expect(charge).toBeGreaterThanOrEqual(previous);
        previous = charge;
      }
    }
  });

  it('handles junk inputs without throwing', () => {
    const junk = [undefined, null, {}, { deliveryCharge: 'abc', deliveryChargePerKm: NaN }, { deliveryCharge: -10, deliveryChargePerKm: -3 }];
    for (const shop of junk) {
      for (const distanceKm of [undefined, null, NaN, -1, Infinity, '3']) {
        const { charge } = server.computeDeliveryCharge(shop, { distanceKm });
        expect(charge).toBe(0);
      }
    }
  });
});

describe('shop delivery validation', () => {
  const run = async (body) => {
    let error = null;
    await validate(shopDeliveryValidation)({ body }, {}, (err) => { error = err || null; });
    return error;
  };

  it('accepts form-style strings and blank optional fields', async () => {
    expect(await run({ deliveryCharge: '20', deliveryBaseDistance: '2', deliveryChargePerKm: '8', maxDeliveryCharge: '', freeDeliveryAbove: '' })).toBeNull();
  });

  it.each([
    ['deliveryChargePerKm', '-1'],
    ['deliveryBaseDistance', '26'],
    ['maxDeliveryCharge', '-5'],
    ['freeDeliveryAbove', 'abc'],
  ])('rejects %s = %p', async (field, value) => {
    expect(await run({ [field]: value })).not.toBeNull();
  });

  const delivering = { isDeliveryAvailable: 'true', deliveryRadius: '5', minOrderAmount: '0', deliveryChargePerKm: '10', maxDeliveryCharge: '60', freeDeliveryAbove: '499' };

  it('accepts a delivering shop with all delivery settings', async () => {
    expect(await run(delivering)).toBeNull();
    expect(await run({ isDeliveryAvailable: 'false' })).toBeNull();
  });

  it.each(['deliveryRadius', 'minOrderAmount', 'deliveryChargePerKm', 'maxDeliveryCharge', 'freeDeliveryAbove'])(
    'requires %s when the shop delivers',
    async (field) => {
      expect(await run({ ...delivering, [field]: '' })).not.toBeNull();
    },
  );
});
