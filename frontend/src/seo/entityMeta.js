/**
 * Title, description and indexability for shop, product and service pages.
 * Shared by the server-rendered metadata (app/[[...slug]]/page.tsx), which is
 * what link previews on Reddit, WhatsApp and other apps read since their
 * fetchers do not run JavaScript, and by the <Seo> tags each page sets itself,
 * so both always agree. Built only from the listing's own data.
 */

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

export const shopPageMeta = (shop, categoryLabel) => {
  const name = plainText(shop.name);
  const city = plainText(shop.address?.city);
  return {
    title: city ? `${name} in ${city}` : name,
    description: plainText(shop.description)
      || `${name}${categoryLabel ? ` — ${categoryLabel}` : ''}${city ? ` in ${city}` : ''}. See products, opening hours and contact details on Buyntra.`,
  };
};

export const productPageMeta = (product, shop) => {
  const name = plainText(product.name);
  const shopName = plainText(shop?.name);
  const city = plainText(shop?.address?.city);
  const brand = plainText(product.brand);
  return {
    title: shopName ? `${name} at ${shopName}` : name,
    description: plainText(product.description)
      || `Buy ${name}${brand ? ` by ${brand}` : ''}${shopName ? ` from ${shopName}` : ''}${city ? `, ${city}` : ''} on Buyntra.`,
  };
};

export const servicePageMeta = (service, shop) => {
  const name = plainText(service.name);
  const shopName = plainText(shop?.name);
  const city = plainText((service.address || shop?.address)?.city);
  return {
    title: shopName ? `${name} at ${shopName}` : name,
    description: plainText(service.description)
      || `Book ${name}${shopName ? ` at ${shopName}` : ''}${city ? ` in ${city}` : ''} on Buyntra.`,
  };
};
