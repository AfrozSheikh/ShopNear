import mongoose from 'mongoose';
import {
  COMPARISON_MAX_ITEMS,
  COMPARISON_MIN_ITEMS,
  COMPARISON_SEPARATOR,
} from '../config/comparison.js';
import { humanizeSpecificationKey, specificationKey } from './catalog.js';

/**
 * Pure helpers for comparison URLs and attribute rows. No database access, so
 * they are unit tested directly (src/__tests__/comparison.test.js).
 */

// Slugs (lowercase letters, digits, hyphens) and Mongo ids both fit this.
const SEGMENT_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isValidComparisonSegment = (segment, maxLength) =>
  typeof segment === 'string' && segment.length <= maxLength && SEGMENT_PATTERN.test(segment);

export const isObjectIdString = (value) =>
  typeof value === 'string' && /^[a-f0-9]{24}$/.test(value) && mongoose.isValidObjectId(value);

/**
 * The one URL segment for a set of item keys. Sorted, so "a vs b" and "b vs a"
 * share a canonical URL; the order items were picked in carries no meaning.
 */
export const canonicalComparisonSegment = (keys) =>
  [...new Set(keys.map(String))].sort().join(COMPARISON_SEPARATOR);

/**
 * Every way to read a segment as 2–4 keys. A slug may itself contain "-vs-"
 * ("brand-vs-series-kit"), so "a-vs-b-vs-c" can mean [a, b, c] or [a-vs-b, c]
 * or [a, b-vs-c]. Returns the readings with the most keys first; the caller
 * takes the first whose keys all exist.
 *
 * @returns {string[][]} at most 2^(parts-1) readings; parts are capped by the
 *   caller's segment length limit.
 */
export const comparisonSegmentReadings = (segment) => {
  const parts = segment.split(COMPARISON_SEPARATOR);
  if (parts.some((part) => !part)) return [];

  const readings = [];
  const gaps = parts.length - 1;
  // Each bit of `mask` says whether the gap after that part splits two keys.
  for (let mask = 0; mask < 1 << gaps; mask += 1) {
    const keys = [];
    let current = parts[0];
    for (let i = 0; i < gaps; i += 1) {
      if (mask & (1 << i)) {
        keys.push(current);
        current = parts[i + 1];
      } else {
        current = `${current}${COMPARISON_SEPARATOR}${parts[i + 1]}`;
      }
    }
    keys.push(current);
    if (keys.length >= COMPARISON_MIN_ITEMS && keys.length <= COMPARISON_MAX_ITEMS) {
      readings.push(keys);
    }
  }
  return readings.sort((a, b) => b.length - a.length);
};

/** Every distinct key that appears in any reading, for one batched lookup. */
export const comparisonCandidateKeys = (readings) => [...new Set(readings.flat())];

/**
 * Catalog attributes as display rows keyed by the same normalized key the
 * product projection uses (specificationKey), so "Weight", "weight" and
 * "WEIGHT" land on one row. Empty values are dropped, never filled in.
 *
 * @param {Map|object} attributes  MasterProduct.attributes
 * @returns {Array<{key: string, label: string, value: unknown}>}
 */
export const attributeRows = (attributes) => {
  const entries = attributes instanceof Map ? [...attributes.entries()] : Object.entries(attributes || {});
  const rows = new Map();
  for (const [rawKey, value] of entries) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    const key = specificationKey(rawKey);
    if (!key || rows.has(key)) continue;
    rows.set(key, { key, label: humanizeSpecificationKey(rawKey), value });
  }
  return [...rows.values()];
};

/**
 * Selection options (size, colour…) offered across a product's listings, as
 * {key, label, values}. Values are unioned in first-seen order.
 */
export const mergeListingOptions = (listings) => {
  const merged = new Map();
  for (const listing of listings) {
    for (const option of listing.options || []) {
      const key = specificationKey(option.key || option.label);
      if (!key) continue;
      const entry = merged.get(key) || { key, label: option.label || humanizeSpecificationKey(key), values: [] };
      for (const value of option.values || []) {
        const text = String(value ?? '').trim();
        if (text && !entry.values.includes(text)) entry.values.push(text);
      }
      merged.set(key, entry);
    }
  }
  return [...merged.values()].filter((entry) => entry.values.length > 0);
};

/** Lowest and highest listed price, or null when nothing is listed. */
export const priceRange = (listings) => {
  const prices = listings.map((l) => Number(l.price)).filter((p) => Number.isFinite(p) && p >= 0);
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
};

/**
 * Pairs among the top `perGroup` items of each group, in group order. Used to
 * pick the bounded set of indexable comparisons.
 *
 * @param {Array<{group: string, id: string, weight: number, name: string}>} rows
 * @returns {Array<{group: string, ids: [string, string]}>}
 */
export const topPairsPerGroup = (rows, perGroup) => {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }
  const pairs = [];
  for (const [group, members] of groups) {
    const top = members
      .sort((a, b) => b.weight - a.weight || String(a.name).localeCompare(String(b.name)))
      .slice(0, perGroup);
    for (let i = 0; i < top.length; i += 1) {
      for (let j = i + 1; j < top.length; j += 1) {
        pairs.push({ group, ids: [String(top[i].id), String(top[j].id)] });
      }
    }
  }
  return pairs;
};
