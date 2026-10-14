import mongoose from 'mongoose';
import { escapeRegex } from './catalog.js';

const toObjectId = (value) => (
  mongoose.isValidObjectId(value) ? new mongoose.Types.ObjectId(value) : null
);

const parseAttributeFilters = (rawAttributes) => {
  if (!rawAttributes) return {};
  if (typeof rawAttributes === 'object' && !Array.isArray(rawAttributes)) {
    return rawAttributes;
  }

  try {
    const parsed = JSON.parse(rawAttributes);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
};

const sanitizeAttributeKey = (key) => String(key || '').replace(/[.$]/g, '').trim();

export const buildCatalogProductMatch = (query = {}) => {
  const match = {};

  const categoryId = toObjectId(query.categoryId || query.catalogCategoryId);
  const subcategoryId = toObjectId(query.subcategoryId || query.catalogSubcategoryId);
  const productTypeId = toObjectId(query.productTypeId || query.catalogProductTypeId);
  const masterProductId = toObjectId(
    query.masterProductId || query.catalogProductId
  );
  const productVariantId = toObjectId(
    query.productVariantId || query.catalogProductVariantId
  );

  if (categoryId) {
    match['meta.catalogCategoryId'] = categoryId;
  }
  if (subcategoryId) {
    match['meta.catalogSubcategoryId'] = subcategoryId;
  }
  if (productTypeId) {
    match['meta.catalogProductTypeId'] = productTypeId;
  }
  if (masterProductId) {
    match['meta.masterProductId'] = masterProductId;
  }
  if (productVariantId) {
    match['meta.productVariantId'] = productVariantId;
  }
  // Catalog brand (set on products sold from the master catalog).
  const brandId = toObjectId(query.brandId);
  if (brandId) {
    match['meta.brandId'] = brandId;
  }

  const attributes = parseAttributeFilters(query.attributes || query.attributeFilters);
  Object.entries(attributes).forEach(([rawKey, rawValue]) => {
    const key = sanitizeAttributeKey(rawKey);
    if (!key || rawValue === undefined || rawValue === null || rawValue === '') {
      return;
    }

    const values = Array.isArray(rawValue)
      ? rawValue
      : String(rawValue).split(',').map((value) => value.trim());
    const cleanValues = values.filter((value) => value !== '');

    if (cleanValues.length === 0) {
      return;
    }

    const path = `meta.catalogAttributes.${key}`;
    const candidates = cleanValues.flatMap((value) => {
      const stringValue = String(value);
      const numberValue = Number(stringValue);
      return Number.isNaN(numberValue)
        ? [new RegExp(`^${escapeRegex(stringValue)}$`, 'i')]
        : [numberValue, new RegExp(`^${escapeRegex(stringValue)}$`, 'i')];
    });
    match[path] = { $in: candidates };
  });

  return match;
};
