/**
 * Link previews for shared pages (Vercel serverless function).
 *
 * Reddit, WhatsApp, Facebook, X, LinkedIn, Slack, Telegram and Discord build
 * a link's preview card from the page's HTML <meta> tags without running
 * JavaScript, so shop, product, service, location and comparison links all
 * showed the site's generic title. vercel.json sends only those preview bots
 * (by user agent) here; people and search engines keep getting the normal
 * app, which sets the same tags in the browser.
 *
 * Everything shown comes from the public API. Anything that is not public
 * (unapproved shop, missing product) gets the generic site card.
 *
 * Titles and descriptions come from the same builders the pages use
 * (src/seo/metadata.js), so a shared card always matches the page's own tags.
 */
import {
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  formatTitle,
  canonicalUrl,
} from '../src/seo/config.js';
import {
  clamp, productMeta, shopMeta, serviceMeta, catalogMeta, cityMeta, stateMeta, researchMeta, comparisonMeta,
} from '../src/seo/metadata.js';

const API = (process.env.PREVIEW_API_URL || process.env.VITE_API_URL || 'https://shopnear-bd.kodeneurons.in/api/v1').replace(/\/+$/, '');
const API_ORIGIN = (() => { try { return new URL(API).origin; } catch { return ''; } })();
// The metadata builders resolve uploaded image paths against this.
process.env.SCHEMA_API_URL = process.env.SCHEMA_API_URL || API;
const ID = '[a-f\\d]{24}';
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';

const escapeHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Builder output → card fields. Only absolute https images are used. */
const fromMeta = (meta) => ({
  title: meta.title,
  description: meta.description,
  type: ['article', 'product'].includes(meta.type) ? meta.type : 'website',
  image: meta.image?.url && /^https:\/\//.test(meta.image.url) ? meta.image.url : null,
  indexable: !meta.noindex,
});

/** Absolute http(s) URL for an uploaded image, or null (data: URIs cannot be previewed). */
const imageUrl = (entity) => {
  const raw = entity?.images?.[0]?.url || entity?.images?.[0];
  if (typeof raw !== 'string') return null;
  if (/^https?:\/\//.test(raw)) return raw;
  return raw.startsWith('/') && API_ORIGIN ? `${API_ORIGIN}${raw}` : null;
};

const fetchJson = async (path) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API}${path}`, { signal: controller.signal, headers: { Accept: 'application/json' } });
    return res.ok ? (await res.json()).data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Tags for a path, or null for the generic card.
 * @returns {Promise<{title, description, image?, indexable}|null>}
 */
export const buildPreview = async (path, get = fetchJson) => {
  let m;
  // Reviewed AI metadata for a page, if any (same rules as the page itself).
  const ai = (type, id) => get(`/ai-content?type=${type}&id=${encodeURIComponent(id)}`);
  if ((m = path.match(new RegExp(`^/shops/(${ID})$`)))) {
    const [data, aiData] = await Promise.all([get(`/shops/${m[1]}`), ai('shop', m[1])]);
    const shop = data?.shop;
    if (!shop || shop.status !== 'approved' || shop.isActive === false) return null;
    return fromMeta(shopMeta({ shop, ai: aiData }));
  }
  if ((m = path.match(new RegExp(`^/products/(${ID})$`)))) {
    const [data, aiData] = await Promise.all([get(`/products/${m[1]}`), ai('product', m[1])]);
    const product = data?.product;
    if (!product) return null;
    return fromMeta(productMeta({ product, shop: product.shopDetails, ai: aiData }));
  }
  if ((m = path.match(new RegExp(`^/services/(${ID})$`)))) {
    const [data, aiData] = await Promise.all([get(`/services/${m[1]}`), ai('service', m[1])]);
    const service = data?.service;
    if (!service || service.status !== 'approved' || service.isActive === false) return null;
    const shop = service.shop?._id ? service.shop : null;
    if (shop && (shop.status !== 'approved' || shop.isActive === false)) return null;
    const price = service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice;
    return fromMeta(serviceMeta({
      service, shop, providerName: !shop ? service.owner?.fullName : null, city: service.address?.city || shop?.address?.city,
      price, categoryName: service.categoryDetails?.name, ai: aiData,
    }));
  }
  if ((m = path.match(new RegExp(`^/locations/(${SLUG})(?:/(${SLUG}))?(?:/(${SLUG}))?$`)))) {
    const [, state, city, category] = m;
    const key = [state, city, category].filter(Boolean).join('/');
    const data = await get(`/locations/${key}`);
    if (!data) return null;
    if (city) return fromMeta(cityMeta({ data, ai: await ai('location', key) }));
    return fromMeta(stateMeta({ data }));
  }
  if ((m = path.match(new RegExp(`^/products/c/(${SLUG})(?:/(${SLUG}))?$`))) || (m = path.match(new RegExp(`^/brands/(${SLUG})$`)))) {
    const isBrand = path.startsWith('/brands/');
    const key = `${m[1]}${m[2] ? `/${m[2]}` : ''}`;
    const [page, aiData] = await Promise.all([
      get(isBrand ? `/seo/pages/brand/${m[1]}` : `/seo/pages/category/${key}`),
      isBrand ? null : ai('category', key),
    ]);
    if (!page) return null;
    return fromMeta(catalogMeta({ page, kind: isBrand ? 'brand' : m[2] ? 'catalogSubcategory' : 'catalogCategory', ai: aiData }));
  }
  if ((m = path.match(new RegExp(`^/research/(${SLUG})$`)))) {
    const [data, aiData] = await Promise.all([get(`/research/${m[1]}`), ai('research', m[1])]);
    if (!data) return null;
    return fromMeta(researchMeta({ report: data.report, snapshot: data.snapshot, ai: aiData }));
  }
  if ((m = path.match(new RegExp(`^/compare/(products|services|shops)/(${ID}(?:-vs-${ID}){1,3})$`)))) {
    const data = await get(`/compare/${m[1]}?ids=${m[2].split('-vs-').join(',')}`);
    if (!data || data.items.length < 2) return null;
    return { ...fromMeta(comparisonMeta({ names: data.items.map((i) => i.name), path })), image: imageUrl(data.items[0]) };
  }
  return null;
};

export const renderHtml = (path, preview) => {
  const title = preview ? formatTitle(preview.title) : DEFAULT_TITLE;
  const description = clamp(preview?.description || DEFAULT_DESCRIPTION);
  const url = canonicalUrl(path);
  const image = preview?.image || DEFAULT_IMAGE.url;
  const indexable = Boolean(preview?.indexable);
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<meta name="robots" content="${indexable ? 'index, follow' : 'noindex, follow'}">`,
    indexable && `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:type" content="${preview?.type || 'website'}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
    '<meta property="og:locale" content="en_IN">',
    `<meta name="twitter:card" content="${preview?.image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
  ].filter(Boolean).join('\n    ');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    ${tags}
  </head>
  <body>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(description)}</p>
    <p><a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>
  </body>
</html>
`;
};

export default async function handler(req, res) {
  // vercel.json passes the original path; accept only a plain site path.
  const raw = String(req.query?.path || '/');
  const path = /^\/[a-zA-Z0-9/_-]{0,200}$/.test(raw) ? raw.toLowerCase().replace(/\/+$/, '') || '/' : '/';
  let preview = null;
  try { preview = await buildPreview(path); } catch { preview = null; }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // Preview bots re-fetch rarely; let Vercel's edge cache the card briefly.
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.status(200).send(renderHtml(path, preview));
}
