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
