/**
 * Title, description and indexability for shop, product and service pages.
 * Shared by the server-rendered metadata (app/[[...slug]]/page.tsx), which is
 * what link previews on Reddit, WhatsApp and other apps read since their
 * fetchers do not run JavaScript, and by the <Seo> tags each page sets itself,
 * so both always agree. Built only from the listing's own data.
 */

import { categoryPath } from '../utils/catalogUrls';

// Text fields are stored HTML-escaped by the API's input sanitiser; a title is
// plain text, so turn the common entities back into characters.
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'", '&#x2F;': '/', '&#47;': '/' };
export const plainText = (value) =>
  String(value || '').replace(/&(amp|lt|gt|quot|#x27|#39|#x2F|#47);/g, (m) => ENTITIES[m]).trim();

const isLive = (entity) => Boolean(entity) && entity.isActive !== false;

/** Verified, live shops belong in search results. */
export const isPublicShop = (shop) => isLive(shop) && shop.status === 'approved';

export const isPublicProduct = (product, shop) => isLive(product) && isPublicShop(shop);

export const isPublicService = (service, shop) =>
  isLive(service) && service.status === 'approved' && (!shop || isPublicShop(shop));

/**
 * A meta description from the listing's own text: led by the listing's name
 * when the text does not mention it (shops often reuse one description for
 * several products, which would otherwise give identical descriptions), and
 * completed with where it is listed when the text is very short. Nothing is
 * added that the page does not show.
 */
const describe = (ownText, name, context) => {
  let text = plainText(ownText);
  if (!text) return '';
  if (name && !text.toLowerCase().includes(name.toLowerCase())) text = `${name}: ${text}`;
  if (text.length < 90 && context && !text.toLowerCase().includes(context.toLowerCase())) {
    text = `${text.replace(/[.\s]+$/, '')}. ${context}.`;
  }
  return text;
};

export const shopPageMeta = (shop, categoryLabel) => {
  const name = plainText(shop.name);
  const city = plainText(shop.address?.city);
  const where = [categoryLabel ? `${categoryLabel} shop` : 'Shop', city ? `in ${city}` : '', 'on Buyntra'].filter(Boolean).join(' ');
  return {
    title: city ? `${name} in ${city}` : name,
    description: describe(shop.description, name, where)
      || `${name}${categoryLabel ? ` — ${categoryLabel}` : ''}${city ? ` in ${city}` : ''}. See products, opening hours and contact details on Buyntra.`,
  };
};

export const productPageMeta = (product, shop) => {
  const name = plainText(product.name);
  const shopName = plainText(shop?.name);
  const city = plainText(shop?.address?.city);
  const brand = plainText(product.brand);
  const where = shopName ? `Listed by ${shopName}${city ? ` in ${city}` : ''} on Buyntra` : '';
  return {
    title: shopName ? `${name} at ${shopName}` : name,
    description: describe(product.description, name, where)
      || `Buy ${name}${brand ? ` by ${brand}` : ''}${shopName ? ` from ${shopName}` : ''}${city ? `, ${city}` : ''} on Buyntra.`,
  };
};

/**
 * Home › Products › Category › Subcategory › Product, as the product page shows
 * it. A category level links to its page only once that page is known (the
 * catalogue entry with its slug); otherwise `path` is null and the level is
 * plain text — and left out of the structured-data trail.
 *
 * @param {object} product
 * @param {object|null} category     catalogue category matching product.meta.catalogCategoryId
 * @param {object|null} subcategory  catalogue subcategory matching product.meta.catalogSubcategoryId
 */
export const productBreadcrumbs = (product, category, subcategory) => {
  const categoryCrumb = product.meta?.catalogCategoryName
    ? { name: product.meta.catalogCategoryName, path: category?.slug ? categoryPath(category.slug) : null }
    : null;
  const subcategoryCrumb = categoryCrumb && product.meta?.catalogSubcategoryName
    ? {
      name: product.meta.catalogSubcategoryName,
      path: category?.slug && subcategory?.slug ? categoryPath(category.slug, subcategory.slug) : null,
    }
    : null;
  return [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    categoryCrumb,
    subcategoryCrumb,
    { name: plainText(product.name), path: `/products/${product._id}` },
  ].filter(Boolean);
};

export const shopBreadcrumbs = (shop) => [
  { name: 'Home', path: '/' },
  { name: 'Shops', path: '/shops' },
  { name: plainText(shop.name), path: `/shops/${shop._id}` },
];

export const serviceBreadcrumbs = (service) => [
  { name: 'Home', path: '/' },
  { name: 'Services', path: '/services' },
  { name: plainText(service.name), path: `/services/${service._id}` },
];

/**
 * Title/description from published, reviewed AI-assisted content, when it has
 * them; used the same way by the server metadata and the page's <Seo>.
 */
export const aiMetaOverride = (fields) => ({
  ...(fields?.seoTitle?.trim() ? { title: plainText(fields.seoTitle) } : {}),
  ...(fields?.metaDescription?.trim() ? { description: plainText(fields.metaDescription) } : {}),
});

export const servicePrice = (service) =>
  (service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice);

export const servicePageMeta = (service, shop) => {
  const name = plainText(service.name);
  const shopName = plainText(shop?.name);
  const city = plainText((service.address || shop?.address)?.city);
  return {
    title: shopName ? `${name} at ${shopName}` : name,
    description: describe(service.description, name, `Book${shopName ? ` at ${shopName}` : ''}${city ? ` in ${city}` : ''} on Buyntra`)
      || `Book ${name}${shopName ? ` at ${shopName}` : ''}${city ? ` in ${city}` : ''} on Buyntra.`,
  };
};
