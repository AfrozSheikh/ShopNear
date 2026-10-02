/**
 * Comparison pages (/compare/<type>/<a>-vs-<b>[-vs-<c>...]).
 *
 * Mirrors bd/src/config/comparison.js — keep the two in step. Plain JS: also
 * imported by the server-rendered comparison view.
 */

export const COMPARISON_MIN_ITEMS = 2;
export const COMPARISON_LIMIT = 4;

export const COMPARISON_SEPARATOR = '-vs-';

// Where the visitor's picks are kept between pages. Only ids, names and
// thumbnails of public listings — nothing about the visitor.
export const COMPARISON_STORAGE_KEY = 'compare';

export const COMPARISON_TYPES = {
  products: { label: 'Products', singular: 'product', plural: 'products', browsePath: '/products' },
  services: { label: 'Services', singular: 'service', plural: 'services', browsePath: '/services' },
  shops: { label: 'Shops', singular: 'shop', plural: 'shops', browsePath: '/shops' },
};

export const isComparisonType = (type) => Object.prototype.hasOwnProperty.call(COMPARISON_TYPES, type);
