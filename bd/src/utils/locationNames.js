/**
 * Normalising the free-text city/state values typed into shop and service
 * addresses, so "Pune", "pune", " PUNE " and "Pune " all map to one location
 * and one URL. Case, spacing, Unicode form and punctuation are folded, and
 * former official names are mapped to current ones through
 * config/locationAliases.js ("Bangalore" → "Bengaluru"). Other differing
 * spellings stay separate; the admin Content Health page lists merged variants.
 */

import { STATE_ALIASES, CITY_ALIASES } from '../config/locationAliases.js';

/** Unicode-normalised, single-spaced, trimmed text. */
export const normalizeLocationName = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*$/, '')
    .trim();

/** Comparison key: case-insensitive, punctuation-insensitive. */
export const locationKey = (value) =>
  normalizeLocationName(value)
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/\s*[-/]\s*/g, ' ');

/**
 * Stable, URL-safe slug: "New Delhi" → "new-delhi", "Tamil Nadu" → "tamil-nadu",
 * "Bhubaneśwar" → "bhubaneswar". Names written only in a non-Latin script keep
 * their letters (lower-cased, hyphen-joined) rather than collapsing to "".
 */
export const locationSlug = (value) => {
  const key = locationKey(value);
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
 * The display name for a location from the spellings seen in the data: the
 * most used spelling, preferring one that is not all lower or upper case
 * ("Pune" over "pune"/"PUNE").
 */
export const preferredName = (spellings) => {
  const entries = [...spellings.entries()];
  const looksProper = (name) => name !== name.toLowerCase() && name !== name.toUpperCase();
  entries.sort((a, b) =>
    (looksProper(b[0]) - looksProper(a[0])) || (b[1] - a[1]) || a[0].localeCompare(b[0])
  );
  const best = entries[0]?.[0] || '';
  return looksProper(best) ? best : titleCase(best);
};

const titleCase = (value) =>
  value.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());

/**
 * Tidy one place name for storing and showing: normalised spacing, and
 * ALL-CAPS or all-lower-case input turned into Title Case ("  mumbai " →
 * "Mumbai", "NEW DELHI" → "New Delhi"). Deliberate mixed case is kept
 * ("McLeod Ganj").
 */
export const cleanPlaceName = (value) => {
  const name = normalizeLocationName(value);
  if (!name) return name;
  return name === name.toLowerCase() || name === name.toUpperCase() ? titleCase(name) : name;
};

const stateAliasByKey = new Map(
  Object.entries(STATE_ALIASES).map(([alias, official]) => [locationKey(alias), official])
);
const cityAliasesByState = new Map(
  Object.entries(CITY_ALIASES).map(([state, aliases]) => [
    locationKey(state),
    new Map(Object.entries(aliases).map(([alias, official]) => [locationKey(alias), official])),
  ])
);

/**
 * The canonical { state, city } for an address: cleaned (cleanPlaceName) and
 * mapped to official names (config/locationAliases.js), e.g.
 * ("karnataka", "bangalore ") → { state: "Karnataka", city: "Bengaluru" }.
 */
export const canonicalPlace = (state, city) => {
  const cleanState = cleanPlaceName(state);
  const officialState = stateAliasByKey.get(locationKey(cleanState)) || cleanState;
  const cleanCity = cleanPlaceName(city);
  const officialCity =
    cityAliasesByState.get(locationKey(officialState))?.get(locationKey(cleanCity)) || cleanCity;
  return { state: officialState, city: officialCity };
};

/**
 * Old-name URL segments → canonical ones, for redirecting links that use a
 * former name (/locations/karnataka/bangalore → /locations/karnataka/bengaluru).
 */
export const ALIAS_SLUGS = {
  states: new Map(Object.entries(STATE_ALIASES).map(([alias, official]) => [locationSlug(alias), locationSlug(official)])),
  cities: new Map(
    Object.entries(CITY_ALIASES).flatMap(([state, aliases]) =>
      Object.entries(aliases).map(([alias, official]) => [
        `${locationSlug(state)}/${locationSlug(alias)}`,
        locationSlug(official),
      ])
    )
  ),
};

/** Shop business category value ↔ URL segment ("vegetables_fruits" ↔ "vegetables-fruits"). */
export const categorySlug = (value) => String(value || '').toLowerCase().replace(/_/g, '-');

/** URL path for a location page. Mirrors frontend/src/utils/locationUrls.js. */
export const locationPath = (stateSlug, citySlug, categoryValue) => {
  let path = '/locations';
  if (stateSlug) path += `/${encodeURIComponent(stateSlug)}`;
  if (stateSlug && citySlug) path += `/${encodeURIComponent(citySlug)}`;
  if (stateSlug && citySlug && categoryValue) path += `/${encodeURIComponent(categorySlug(categoryValue))}`;
  return path;
};

/** Accepted shape for a slug segment in a request (letters, digits, hyphens). */
export const SLUG_PATTERN = /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u;
