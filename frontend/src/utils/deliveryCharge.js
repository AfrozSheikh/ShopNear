// Distance-based delivery pricing — a mirror of bd/src/utils/deliveryCharge.js
// so checkout can preview the charge. The server recomputes it when the order
// is placed, and its figure is the one that is charged. Keep the two in step.
//
//   charge = base + perKm × ceil(distance − baseDistance)   (capped, never below base)
//
// Shops set up from the current form use base = 0 and baseDistance = 0, so the
// charge is simply perKm × ceil(distance), at least 1 km, capped.

const toAmount = (value) => Math.max(0, Number(value) || 0);
const toMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

export const roundDistanceKm = (km) => Math.round(km * 10) / 10;

// The Shop model's default. A shop saved before per-km pricing has no value
// stored, and must be priced the way the server (which applies defaults) does.
export const DEFAULT_BASE_DISTANCE_KM = 2;

export const deliveryPricingOf = (shop) => ({
  baseCharge: toAmount(shop?.deliveryCharge),
  baseDistanceKm: shop?.deliveryBaseDistance == null ? DEFAULT_BASE_DISTANCE_KM : toAmount(shop.deliveryBaseDistance),
  chargePerKm: toAmount(shop?.deliveryChargePerKm),
  maxCharge: toAmount(shop?.maxDeliveryCharge),
  freeAbove: toAmount(shop?.freeDeliveryAbove),
});

export const computeDeliveryCharge = (shop, { distanceKm, subtotal = 0 } = {}) => {
  const pricing = deliveryPricingOf(shop);
  const distanceKnown = Number.isFinite(distanceKm) && distanceKm >= 0;
  const distance = distanceKnown ? roundDistanceKm(distanceKm) : null;

  const beyondBase = distanceKnown ? Math.round((distance - pricing.baseDistanceKm) * 10) / 10 : 0;
  // With no free base distance every delivery pays for at least its first km,
  // including when the distance is unknown or rounds to 0.
  const minKm = pricing.baseDistanceKm > 0 ? 0 : 1;
  const extraKm = pricing.chargePerKm > 0 ? Math.max(minKm, Math.ceil(beyondBase)) : 0;

  let charge = pricing.baseCharge + extraKm * pricing.chargePerKm;
  if (pricing.maxCharge > 0) charge = Math.min(charge, Math.max(pricing.maxCharge, pricing.baseCharge));
  charge = toMoney(charge);

  const freeDelivery = pricing.freeAbove > 0 && toAmount(subtotal) >= pricing.freeAbove;

  return {
    charge: freeDelivery ? 0 : charge,
    chargeBeforeWaiver: charge,
    freeDelivery,
    distanceKm: distance,
    extraKm,
    ...pricing,
  };
};

export const isDistanceBased = (shop) => deliveryPricingOf(shop).chargePerKm > 0;

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// "₹20 for the first 2 km, then ₹8/km (max ₹60); free above ₹499", or "₹10/km (max ₹60)"
export const describeDeliveryPricing = (shop) => {
  const p = deliveryPricingOf(shop);
  let text;
  if (p.chargePerKm > 0) {
    let base = '';
    if (p.baseDistanceKm > 0) base = `${inr(p.baseCharge)} for the first ${p.baseDistanceKm} km, then `;
    else if (p.baseCharge > 0) base = `${inr(p.baseCharge)} + `;
    text = `${base}${inr(p.chargePerKm)}/km${p.maxCharge > 0 ? ` (max ${inr(Math.max(p.maxCharge, p.baseCharge))})` : ''}`;
  } else {
    text = p.baseCharge > 0 ? inr(p.baseCharge) : 'Free';
  }
  if (p.freeAbove > 0 && (p.baseCharge > 0 || p.chargePerKm > 0)) text += `; free above ${inr(p.freeAbove)}`;
  return text;
};

// Short label for a delivery option: "₹30", "from ₹20", "Free".
export const shortDeliveryLabel = (shop) => {
  const p = deliveryPricingOf(shop);
  if (p.chargePerKm > 0) return p.baseCharge > 0 ? `from ${inr(p.baseCharge)}` : `${inr(p.chargePerKm)}/km`;
  return p.baseCharge > 0 ? inr(p.baseCharge) : 'Free';
};

// For shop and product pages: the charge to the customer when their distance
// is known ("₹36 delivery to you"), else the shop's starting charge.
export const customerDeliveryLabel = (shop, distanceKm) => {
  const p = deliveryPricingOf(shop);
  const known = distanceKm != null && Number.isFinite(Number(distanceKm));
  let text;
  if (known) {
    const { charge } = computeDeliveryCharge(shop, { distanceKm: Number(distanceKm) });
    text = charge > 0 ? `${inr(charge)} delivery to you` : 'Free delivery';
  } else {
    const label = shortDeliveryLabel(shop);
    text = label === 'Free' ? 'Free delivery' : `Delivery ${label}`;
  }
  if (p.freeAbove > 0 && !text.startsWith('Free')) text += ` · free above ${inr(p.freeAbove)}`;
  return text;
};
