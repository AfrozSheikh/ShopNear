import mongoose from 'mongoose';

export const normalizeName = (value) =>
  (value ?? '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const slugify = (value = '') => {
  const normalized = normalizeName(value)
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || 'item';
};

export const escapeRegex = (value = '') =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const parsePagination = (
  query = {},
  { defaultPage = 1, defaultLimit = 20, maxLimit = 100 } = {}
) => {
  const page = Math.max(parseInt(query.page, 10) || defaultPage, 1);
  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || defaultLimit, 1),
    maxLimit
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

export const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => parseStringArray(item))
      .filter(Boolean);
  }

  if (value === undefined || value === null) {
    return [];
  }

  if (typeof value !== 'string') {
    return [String(value).trim()].filter(Boolean);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => String(item).trim())
          .filter(Boolean);
      }
    } catch {
      // Fall back to comma-separated parsing.
    }
  }

  return trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

export const toObjectId = (value) => new mongoose.Types.ObjectId(value);

export const normalizeUnitValue = (value) => {
  const numeric = Number(value);

  return Number.isFinite(numeric)
    ? String(numeric)
    : String(value ?? '').trim();
};

// Identity fingerprint of a catalog record. Subcategory and SKU are part of it
// so that two genuinely different records - the same shirt in another
// subcategory, or the next size with its own SKU - do not collide.
export const buildDuplicateKey = ({
  brandName = '',
  productName = '',
  unitType = '',
  unitValue = '',
  subcategoryId = '',
  sku = '',
}) =>
  [
    normalizeName(brandName || 'unbranded'),
    normalizeName(productName),
    normalizeName(unitType),
    normalizeUnitValue(unitValue),
    String(subcategoryId ?? '').trim() || 'any-subcategory',
    normalizeName(sku) || 'no-sku',
  ].join('::');

export const generateUniqueSlug = async (
  Model,
  baseValue,
  { excludeId = null, extraFilter = {} } = {}
) => {
  const baseSlug = slugify(baseValue);
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const filter = { slug: candidate, ...extraFilter };
    if (excludeId) {
      filter._id = { $ne: excludeId };
    }

    const exists = await Model.exists(filter);
    if (!exists) {
      return candidate;
    }

    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
};

export const MAX_SHOP_SPECIFICATIONS = 25;

// The catalogue importer records where each product came from ("Source
// Catalogue", "Source Page", "Source ID") in its attributes. That is admin
// bookkeeping, never something a customer should read on the spec sheet.
export const isInternalSpecificationKey = (keyOrLabel) =>
  /^source(_|$)/.test(specificationKey(keyOrLabel));

// Specification labels are free text typed by shop owners, so "Screen Size",
// "screen size" and "screen-size" all have to collapse onto the same key for a
// shop override to replace the matching catalog attribute.
export const specificationKey = (label) =>
  (label ?? '')
    .toString()
    .trim()
    .toLowerCase()
    // Letters and digits of any script, so "रंग" or "Größe" keep a key.
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '');

export const humanizeSpecificationKey = (key = '') =>
  key
    .toString()
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());

// Normalizes whatever the dashboard posted into storable {key, label, value}
// rows: blank rows dropped, later duplicates of a key overwrite earlier ones,
// and the list is capped so one listing cannot grow unbounded.
export const normalizeSpecifications = (
  input,
  { max = MAX_SHOP_SPECIFICATIONS } = {}
) => {
  if (!Array.isArray(input)) {
    return [];
  }

  const byKey = new Map();

  input.forEach((entry) => {
    if (!entry || typeof entry !== 'object') {
      return;
    }

    const label = String(entry.label ?? '').trim();
    const value =
      entry.value === undefined || entry.value === null
        ? ''
        : String(entry.value).trim();
    const key = specificationKey(label);

    if (!key || !value) {
      return;
    }

    byKey.set(key, {
      key,
      label: label.slice(0, 60),
      value: value.slice(0, 200),
      ...(entry.hidden === true || entry.hidden === 'true' ? { hidden: true } : {}),
    });
  });

  return Array.from(byKey.values()).slice(0, max);
};
