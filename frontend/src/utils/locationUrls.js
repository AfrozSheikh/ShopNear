import { BUSINESS_CATEGORIES } from './constants';

/**
 * URLs for location pages: /locations/<state>[/<city>[/<business-category>]].
 * Mirrors locationSlug()/locationPath() in bd/src/utils/locationNames.js — the
 * server builds the slugs it returns with the same rules, and the frontend only
 * builds paths itself for shop/service addresses (LocationLink).
 */

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*$/, '')
    .trim();

export const locationSlug = (value) => {
  const key = normalize(value).toLowerCase().replace(/[.'’]/g, '').replace(/\s*[-/]\s*/g, ' ');
  const latin = key
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (latin) return latin;
  return key.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
};

/**
 * Tidy a stored place name for display: normalised spacing, and ALL-CAPS or
 * all-lower-case text in Title Case ("mumbai " → "Mumbai"). Mirrors
 * cleanPlaceName() in bd/src/utils/locationNames.js; stored addresses are
 * normalised on save, this covers older records.
 */
export const cleanPlaceName = (value) => {
  const name = normalize(value);
  if (!name || (name !== name.toLowerCase() && name !== name.toUpperCase())) return name;
  return name.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
};

export const categorySlug = (value) => String(value || '').toLowerCase().replace(/_/g, '-');

export const locationPath = (stateSlug, citySlug, categoryValue) => {
  let path = '/locations';
  if (stateSlug) path += `/${encodeURIComponent(stateSlug)}`;
  if (stateSlug && citySlug) path += `/${encodeURIComponent(citySlug)}`;
  if (stateSlug && citySlug && categoryValue) path += `/${encodeURIComponent(categorySlug(categoryValue))}`;
  return path;
};

/** City page path for an address, or null when city or state is missing. */
export const cityPathForAddress = (address) => {
  const state = locationSlug(address?.state);
  const city = locationSlug(address?.city);
  return state && city ? locationPath(state, city) : null;
};

/** Display label for a shop business category value ("grocery" → "Grocery / Kirana"). */
export const businessCategoryLabel = (value) =>
  BUSINESS_CATEGORIES.find((c) => c.value === value)?.label
  || String(value || '').replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
