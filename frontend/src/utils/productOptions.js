// Customer-selectable product options ("specialities") — Size, Color, Storage…
// The backend validates every pick against the product; these helpers only
// shape data for the UI and the cart.

export const MAX_PRODUCT_OPTIONS = 5;
export const MAX_OPTION_VALUES = 30;

export const optionKey = (label) =>
  (label ?? '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const getProductOptions = (product) =>
  (Array.isArray(product?.options) ? product.options : [])
    .filter((option) => option?.label && option.values?.length)
    .map((option) => ({ ...option, key: option.key || optionKey(option.label) }));

export const hasProductOptions = (product) => getProductOptions(product).length > 0;

// Labels of options the customer has not picked yet, in product order.
export const missingOptionLabels = (product, selection = {}) =>
  getProductOptions(product)
    .filter((option) => !selection[option.key])
    .map((option) => option.label);

// Cart / display form: [{ key, label, value }] in product order.
export const selectionToVariants = (product, selection = {}) =>
  getProductOptions(product)
    .filter((option) => selection[option.key])
    .map((option) => ({ key: option.key, label: option.label, value: selection[option.key] }));

// Request form sent to POST /orders: { size: 'XL', color: 'White' }.
export const variantsToSelection = (variants = []) =>
  Object.fromEntries((variants || []).map((variant) => [variant.key, variant.value]));

// Same product with the same picks is one cart line; different picks are separate lines.
export const cartLineId = (productId, variants = []) =>
  variants?.length
    ? `${productId}::${variants.map((variant) => `${variant.key}=${String(variant.value).toLowerCase()}`).join('|')}`
    : String(productId);

export const formatVariants = (variants = [], separator = ' · ') =>
  (variants || [])
    .filter((variant) => variant?.value)
    .map((variant) => `${variant.label}: ${variant.value}`)
    .join(separator);

// Editor rows ⇄ API shape. Values are edited as one comma-separated string.
export const optionsToRows = (options = []) =>
  (options || []).map((option) => ({ label: option.label || '', values: (option.values || []).join(', ') }));

export const rowsToOptions = (rows = []) =>
  rows
    .map((row) => ({
      label: row.label.trim(),
      values: [...new Set(row.values.split(',').map((value) => value.trim()).filter(Boolean))],
    }))
    .filter((row) => row.label && row.values.length);

export const validateOptionRows = (rows = []) => {
  const keys = new Set();
  for (const row of rows) {
    const label = row.label.trim();
    const values = row.values.split(',').map((value) => value.trim()).filter(Boolean);
    if (!label && !values.length) continue;
    if (!label) return 'Every option needs a name, e.g. Size or Color';
    if (!values.length) return `Add at least one choice for ${label}`;
    if (values.length > MAX_OPTION_VALUES) return `${label} can have at most ${MAX_OPTION_VALUES} choices`;
    if (values.some((value) => value.length > 60)) return `Choices for ${label} must be 60 characters or fewer`;
    const key = optionKey(label);
    if (keys.has(key)) return `"${label}" is listed twice`;
    keys.add(key);
  }
  return '';
};

// "Today, 6:30 PM" / "Tomorrow, 11:00 AM" / "Mon, 29 Sep, 6:30 PM"
export const formatExpectedDelivery = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);

  if (dayDiff === 0) return `Today, ${time}`;
  if (dayDiff === 1) return `Tomorrow, ${time}`;
  return `${date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
};

// The image snapshotted on the order line, or the product's own image when the
// line has none (uploaded images aren't copied onto orders).
export const getOrderItemImage = (item) => {
  if (item?.image) return item.image;
  const images = typeof item?.product === 'object' ? item.product?.images : null;
  if (!images?.length) return null;
  return (images.find((image) => image.isPrimary) || images[0])?.url || null;
};

// Brand, category and description for an order line: the order's snapshot
// first, falling back to the populated product.
export const getOrderItemDetails = (item) => {
  const product = typeof item?.product === 'object' ? item.product : null;
  return {
    brand: item?.brand || product?.brand || '',
    category: product?.category || '',
    description: item?.description || product?.description || '',
  };
};
