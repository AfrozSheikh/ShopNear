/**
 * Comparison settings. The limits are mirrored in bd/src/config/constants.js
 * (COMPARISON) — the backend enforces them, this file drives the UI.
 */
export const COMPARISON_MIN_ITEMS = 2;
export const COMPARISON_LIMIT = 4;

export const COMPARISON_TYPES = {
  products: { label: 'Products', singular: 'product', detailPath: (id) => `/products/${id}` },
  services: { label: 'Services', singular: 'service', detailPath: (id) => `/services/${id}` },
  shops: { label: 'Shops', singular: 'shop', detailPath: (id) => `/shops/${id}` },
};

const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * The one URL for a comparison: ids lower-cased, de-duplicated and sorted,
 * so picking A then B and B then A both land on /compare/products/a-vs-b.
 */
export const comparisonPath = (type, ids) => {
  const clean = [...new Set(ids.map((id) => String(id).toLowerCase()).filter((id) => OBJECT_ID.test(id)))].sort();
  return `/compare/${type}/${clean.join('-vs-')}`;
};

/** Ids from the URL segment, or null when it is malformed. Order is kept as given. */
export const parseComparisonIds = (segment = '') => {
  const ids = String(segment).toLowerCase().split('-vs-');
  return ids.length && ids.every((id) => OBJECT_ID.test(id)) ? ids : null;
};
