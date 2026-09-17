/**
 * Single source of truth for turning whatever the API hands back into a URL an
 * <img> can actually load.
 *
 * Product/shop/service images arrive in three shapes depending on the endpoint:
 * a base64 data URI (how uploads are currently stored), an absolute http(s) URL,
 * or a server-relative path like "/uploads/x.jpg". Only the last needs the API
 * origin prefixed, and prefixing the other two corrupts them.
 *
 * Placeholders are inline SVG rather than files under /images/. There is no
 * public/images directory, so every /images/*-placeholder.jpg reference in the
 * app resolved to a 404 and rendered as a broken-image icon.
 */

const API_BASE =
  import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const svgPlaceholder = (label, { width = 600, height = 600, bg = '#f1f5f9', fg = '#94a3b8' } = {}) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
      `<rect width="${width}" height="${height}" fill="${bg}"/>` +
      `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ` +
      `font-family="system-ui, sans-serif" font-size="${Math.round(width / 16)}" fill="${fg}">${label}</text>` +
      '</svg>'
  );

export const PLACEHOLDERS = {
  product: svgPlaceholder('No image'),
  shop: svgPlaceholder('Shop', { width: 800, height: 600 }),
  service: svgPlaceholder('Service', { width: 800, height: 600 }),
  avatar: svgPlaceholder('', { width: 128, height: 128, bg: '#e2e8f0' }),
};

/**
 * @param {string|null|undefined} url  Raw value from the API.
 * @param {string} fallback            Used when url is empty.
 */
export const resolveImageUrl = (url, fallback = PLACEHOLDERS.product) => {
  if (!url || typeof url !== 'string') return fallback;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  // Already-resolved placeholders and bundled assets must not get the API origin.
  if (url.startsWith('blob:')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

/** Pulls the primary image off an entity that carries an `images[]` array. */
const primaryImage = (entity) => {
  if (!entity) return null;
  const images = entity.images;
  if (!Array.isArray(images) || images.length === 0) return null;
  // Respect an explicit isPrimary flag when one is set; otherwise take the first.
  const primary = images.find((img) => img?.isPrimary) || images[0];
  return typeof primary === 'string' ? primary : primary?.url || null;
};

export const getProductImage = (product) =>
  resolveImageUrl(
    primaryImage(product) ||
      product?.image ||
      product?.productImage?.primaryUrl ||
      product?.productImage?.gallery?.[0]?.url,
    PLACEHOLDERS.product
  );

export const getShopImage = (shop) =>
  resolveImageUrl(primaryImage(shop) || shop?.image, PLACEHOLDERS.shop);

export const getServiceImage = (service) =>
  resolveImageUrl(primaryImage(service) || service?.image, PLACEHOLDERS.service);

/**
 * onError handler. A URL can be well-formed and still 404 (deleted upload,
 * expired remote host), which leaves the browser's broken-image glyph unless we
 * swap in the placeholder. Clearing onerror first prevents an infinite loop if
 * the placeholder itself ever fails.
 */
export const handleImageError = (fallback = PLACEHOLDERS.product) => (event) => {
  event.target.onerror = null;
  event.target.src = fallback;
};
