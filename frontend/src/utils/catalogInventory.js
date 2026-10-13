import { PLACEHOLDERS, resolveImageUrl } from './imageUrl';

export const getMasterProductImage = (product) => {
  if (!product) return PLACEHOLDERS.product;

  return resolveImageUrl(
    product.productImage?.primaryUrl || product.productImage?.gallery?.[0]?.url,
    PLACEHOLDERS.product
  );
};

export const getVariantImage = (variant) => variant?.image?.url;

export const getCatalogItemImage = (product, variant = null) =>
  getVariantImage(variant) || getMasterProductImage(product);

export const getMasterProductUnitLabel = (product) => {
  if (!product) return 'Unit not set';

  return (
    product.unit?.label ||
    [product.unit?.value, product.unit?.type].filter(Boolean).join(' ') ||
    'Unit not set'
  );
};

export const getCatalogItemUnitLabel = (product, variant = null) => {
  if (variant?.unit?.label) return variant.unit.label;
  if (variant?.unit?.value || variant?.unit?.type) {
    return [variant.unit?.value, variant.unit?.type].filter(Boolean).join(' ');
  }

  return getMasterProductUnitLabel(product);
};

export const getCatalogItemName = (product, variant = null) => {
  const productName = product?.productName || product?.name || 'Unnamed product';
  return variant?.variantName ? `${productName} - ${variant.variantName}` : productName;
};

export const getCatalogItemDefaultPrice = (product, variant = null) =>
  variant?.pricing?.defaultPrice ?? product?.pricing?.defaultPrice ?? 0;

export const formatAttributes = (attributes = {}) =>
  Object.entries(attributes || {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}: ${value}`)
    .join(', ');

export const getInventoryDisplayPrice = (item) => {
  if (!item) return 0;

  return (
    item.pricing?.discountPrice ??
    item.pricing?.effectivePrice ??
    item.productVariant?.pricing?.defaultPrice ??
    item.masterProduct?.pricing?.defaultPrice ??
    0
  );
};

export const getInventoryBasePrice = (item) => {
  if (!item) return 0;

  return (
    item.pricing?.effectivePrice ??
    item.productVariant?.pricing?.defaultPrice ??
    item.masterProduct?.pricing?.defaultPrice ??
    0
  );
};

export const getInventoryStockStatus = (item) => {
  const availableQuantity = item?.stock?.availableQuantity || 0;
  const minimumStockAlert = item?.stock?.minimumStockAlert ?? 5;

  if (availableQuantity <= 0) {
    return {
      label: 'Out of stock',
      color: 'text-red-700',
      bg: 'bg-red-50',
      border: 'border-red-200',
    };
  }

  if (availableQuantity <= minimumStockAlert) {
    return {
      label: 'Low stock',
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
    };
  }

  return {
    label: 'In stock',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  };
};

export const mapInventoryItemToSnapshotProduct = (item) => ({
  _id: item._id,
  name: getCatalogItemName(item.masterProduct, item.productVariant),
  price: getInventoryDisplayPrice(item),
  images: getCatalogItemImage(item.masterProduct, item.productVariant)
    ? [{ url: getCatalogItemImage(item.masterProduct, item.productVariant) }]
    : item.masterProduct?.productImage?.gallery || [],
  isInStock: (item.stock?.availableQuantity || 0) > 0,
});

export const MAX_SHOP_SPECIFICATIONS = 25;

// Mirrors the backend key rule so "Screen Size", "screen size" and
// "screen-size" all collapse onto one spec row.
export const specificationKey = (label) =>
  (label ?? '')
    .toString()
    .trim()
    .toLowerCase()
    // Letters and digits of any script, so "रंग" or "Größe" keep a key.
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '_')
    .replace(/^_+|_+$/g, '');

// Importer bookkeeping ("Source Catalogue", "Source Page", "Source ID") lives
// in catalog attributes but is not part of the product's spec sheet. Mirrors
// the backend rule; also applied on read so older projections stay clean.
export const isInternalSpecificationKey = (keyOrLabel) =>
  /^source(_|$)/.test(specificationKey(keyOrLabel));

export const humanizeSpecificationKey = (key = '') =>
  key
    .toString()
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());

// The admin-managed spec sheet a shop override starts from: master product
// attributes with the selected variant's attributes layered on top.
export const getCatalogSpecifications = (product, variant = null) => {
  const merged = {
    ...(product?.attributes || {}),
    ...(variant?.attributes || {}),
  };

  return Object.entries(merged)
    .filter(([key, value]) => value !== undefined && value !== null && value !== '' && !isInternalSpecificationKey(key))
    .map(([key, value]) => ({
      key: specificationKey(key) || key,
      label: humanizeSpecificationKey(key),
      value: String(value),
    }));
};

// What the storefront renders. Newer listings carry a ready-made ordered list
// on meta.specifications; older projections only have the flat attribute map.
export const getProductSpecifications = (product) => {
  const specifications = product?.meta?.specifications;

  if (Array.isArray(specifications) && specifications.length > 0) {
    return specifications
      .filter((spec) => spec?.label && spec?.value !== undefined && spec?.value !== null && spec?.value !== '')
      .filter((spec) => !isInternalSpecificationKey(spec.key || spec.label))
      .map((spec) => ({
        key: spec.key || specificationKey(spec.label),
        label: spec.label,
        value: String(spec.value),
        source: spec.source || 'catalog',
      }));
  }

  return Object.entries(product?.meta?.catalogAttributes || {})
    .filter(([key, value]) => value !== undefined && value !== null && value !== '' && !isInternalSpecificationKey(key))
    .map(([key, value]) => ({
      key: specificationKey(key) || key,
      label: humanizeSpecificationKey(key),
      value: String(value),
      source: 'catalog',
    }));
};
