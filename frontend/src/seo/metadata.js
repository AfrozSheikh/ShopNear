/**
 * Page metadata builders — the one place titles and descriptions are worded.
 *
 * Used by the pages (passed to <Seo>), the link-preview function
 * (api/link-preview.js) and the audits (scripts/metadata-audit.js), so a
 * search result, a shared link card and the audit all show the same text.
 *
 * Every builder takes the data the page already has and returns
 *   { title, description, path, type?, image?, noindex, publishedTime?, modifiedTime? }
 * <Seo> adds the brand, canonical, robots, Open Graph and Twitter tags.
 *
 * Rules
 *  - Only facts from the data: no ratings, reviews, delivery promises,
 *    discounts or invented features. Missing values are left out, never
 *    written as "undefined".
 *  - Titles name the entity first and stay under ~60 characters with the
 *    brand (formatTitle in config.js drops " | Buyntra" when it would not fit).
 *  - Descriptions aim for about 150–160 characters and are cut at a word.
 *  - Reviewed AI metadata (services/ai) is used only if it passes the same
 *    checks (acceptAiMetadata); otherwise the built text is used.
 *
 * This file must stay importable outside Vite (no React, no browser APIs).
 */
import { SITE_NAME, STATIC_PAGES } from './config.js';
import { BUSINESS_CATEGORIES } from '../utils/constants.js';
import { ogImage, productPrices } from './schema.js';

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;

// ── Text helpers ─────────────────────────────────────────────────────────────
const JUNK = /\[object Object\]|\b(undefined|null|NaN)\b/g;

/** Plain, single-line text: no tags, control characters or stray "undefined". */
export const cleanText = (value) => {
  if (value === null || value === undefined || typeof value === 'object') return '';
  return String(value)
    .replace(/<[^>]*>/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(JUNK, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Cut at a word boundary with an ellipsis. */
export const clamp = (value, max = DESCRIPTION_MAX) => {
  const clean = cleanText(value);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
};

/** First sentence of free text (e.g. a seller's description), or ''. */
export const firstSentence = (value, max = 120) => {
  const clean = cleanText(value);
  if (!clean) return '';
  const end = clean.search(/[.!?](\s|$)/);
  const s = end > 0 ? clean.slice(0, end + 1) : `${clean}.`;
  return s.length <= max ? s : '';
};

/** Joins sentences, adding later ones only while they fit. */
const fitSentences = (parts, max = DESCRIPTION_MAX) => {
  let out = '';
  for (const p of parts.map(cleanText).filter(Boolean)) {
    const next = out ? `${out} ${p}` : p;
    if (next.length <= max) out = next;
    else if (!out) return clamp(p, max);
  }
  return out;
};

/** First title that fits, else the last (shortest) one. */
const fitTitle = (candidates) => {
  const list = candidates.map(cleanText).filter(Boolean);
  return list.find((t) => t.length <= TITLE_MAX) || list[list.length - 1] || SITE_NAME;
};

export const inr = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const businessLabel = (value) => BUSINESS_CATEGORIES.find((c) => c.value === value)?.label || cleanText(value).replace(/_/g, ' ');

/** "3 shops, 40 products and 2 services". */
export const describeCounts = ({ shops = 0, products = 0, services = 0 }) => {
  const parts = [
    shops && plural(shops, 'shop'),
    products && plural(products, 'product'),
    services && plural(services, 'service'),
  ].filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
};

/**
 * Reviewed AI metadata, if it is still a sound description of this page:
 * the title must name the entity and fit; the description must be a usable
 * length. Anything else falls back to the built text.
 */
export const acceptAiMetadata = (ai, entityName) => {
  const m = ai?.content?.metadata || ai?.metadata || null;
  if (!m) return {};
  const title = cleanText(m.seoTitle);
  const description = cleanText(m.metaDescription);
  const name = cleanText(entityName).toLowerCase();
  return {
    title: title.length >= 10 && title.length <= TITLE_MAX && (!name || title.toLowerCase().includes(name)) ? title : undefined,
    description: description.length >= 50 && description.length <= 170 ? description : undefined,
  };
};

// ── Builders ─────────────────────────────────────────────────────────────────
/** Product listing at one shop. Price as on the page ("from ₹X" for variants). */
export const productMeta = ({ product, shop, indexable = true, ai = null }) => {
  const name = cleanText(product.name);
  const brand = cleanText(product.brand || product.meta?.brandName);
  const category = cleanText(product.meta?.catalogSubcategoryName || product.meta?.catalogCategoryName);
  const shopName = cleanText(shop?.name);
  const city = cleanText(shop?.address?.city);
  const { low, high } = productPrices(product);
  const price = low !== null && high !== low ? `from ${inr(low)}` : Number(low ?? product.price) > 0 ? inr(low ?? product.price) : '';
  const lead = `${name}${brand && !name.toLowerCase().includes(brand.toLowerCase()) ? ` by ${brand}` : ''}${category ? ` (${category})` : ''}`;
  const built = {
    title: fitTitle([shopName ? `${name} at ${shopName}` : name, name]),
    description: fitSentences([
      `${lead}${shopName ? ` from ${shopName}` : ''}${city ? ` in ${city}` : ''} on ${SITE_NAME}.`,
      price ? `Listed ${price.startsWith('from') ? price : `at ${price}`}.` : '',
      firstSentence(product.description),
    ]),
  };
  const ok = acceptAiMetadata(ai, name);
  return {
    title: ok.title || built.title,
    description: ok.description || built.description,
    path: `/products/${product._id}`,
    type: 'product',
    image: ogImage(product, ai?.content?.metadata?.imageAlt || name),
    noindex: !indexable,
  };
};

export const shopMeta = ({ shop, indexable = true, ai = null }) => {
  const name = cleanText(shop.name);
  const city = cleanText(shop.address?.city);
  const label = businessLabel(shop.businessCategory);
  const built = {
    title: fitTitle([city ? `${name}, ${label} in ${city}` : `${name}, ${label}`, city ? `${name} in ${city}` : name, name]),
    description: fitSentences([
      `${name} is a ${label.toLowerCase()} shop${city ? ` in ${city}` : ''} on ${SITE_NAME}.`,
      firstSentence(shop.description),
      shop.isDeliveryAvailable ? 'Home delivery offered.' : '',
      'See products, opening hours and contact details.',
    ]),
  };
  const ok = acceptAiMetadata(ai, name);
  return {
    title: ok.title || built.title,
    description: ok.description || built.description,
    path: `/shops/${shop._id}`,
    image: ogImage(shop, name),
    noindex: !indexable,
  };
};

export const serviceMeta = ({ service, shop, providerName, city, price, categoryName, indexable = true, ai = null }) => {
  const name = cleanText(service.name);
  const provider = cleanText(shop?.name || providerName);
  const place = cleanText(city);
  const duration = Number(service.durationMinutes) > 0 ? `${service.durationMinutes} min` : '';
  const built = {
    title: fitTitle([provider ? `${name} at ${provider}` : '', place ? `${name} in ${place}` : '', name]),
    description: fitSentences([
      `Book ${name}${categoryName ? ` (${cleanText(categoryName).toLowerCase()})` : ''}${provider ? ` with ${provider}` : ''}${place ? ` in ${place}` : ''} on ${SITE_NAME}.`,
      [Number(price) > 0 ? inr(price) : '', duration].filter(Boolean).join(', ') ? `${[Number(price) > 0 ? inr(price) : '', duration].filter(Boolean).join(', ')}.` : '',
      firstSentence(service.description),
    ]),
  };
  const ok = acceptAiMetadata(ai, name);
  return {
    title: ok.title || built.title,
    description: ok.description || built.description,
    path: `/services/${service._id}`,
    image: ogImage(service, name),
    noindex: !indexable,
  };
};

/** Catalogue category, subcategory or brand page (bd programmaticSeoService). */
export const catalogMeta = ({ page, kind, ai = null }) => {
  const name = cleanText(page.name);
  const { counts = {}, priceRange, cities = [] } = page;
  const price = priceRange && priceRange.max > 0
    ? (priceRange.min === priceRange.max ? inr(priceRange.min) : `${inr(priceRange.min)} – ${inr(priceRange.max)}`)
    : '';
  const where = cities.length === 1 ? ` in ${cities[0].name}` : cities.length > 1 ? ` in ${cities.length} cities (${cities.slice(0, 3).map((c) => c.name).join(', ')})` : '';
  const built = {
    title: kind === 'brand'
      ? fitTitle([`${name} Products at Local Shops`, `${name} Products`])
      : page.parent
        ? fitTitle([`${name} (${page.parent.name}) – Local Shops & Prices`, `${name} – Local Shops & Prices`, name])
        : fitTitle([`${name} – Products from Local Shops`, name]),
    description: fitSentences([
      `${plural(counts.products || 0, 'product')} from ${plural(counts.shops || 0, 'shop')}${where} on ${SITE_NAME}.`,
      price ? `Listed prices ${price}.` : '',
      'See stock, compare shops and order or pick up locally.',
    ]),
  };
  const ok = kind === 'brand' ? {} : acceptAiMetadata(ai, name);
  return { title: ok.title || built.title, description: ok.description || built.description, path: page.path, noindex: !page.indexable };
};

/** City page, or city + shop category page (bd locationService). */
export const cityMeta = ({ data, ai = null }) => {
  const { state: st, city: ct, counts } = data;
  const cat = data.category;
  const label = cat ? businessLabel(cat.value) : null;
  const top = (data.categories || []).slice(0, 3).map((c) => businessLabel(c.value));
  const built = cat
    ? {
      title: fitTitle([`${label} Shops in ${ct.name}, ${st.name}`, `${label} Shops in ${ct.name}`]),
      description: fitSentences([`${plural(cat.shopCount, `${label.toLowerCase()} shop`)} in ${ct.name}, ${st.name} on ${SITE_NAME}.`, 'See their products, delivery and pickup options.']),
    }
    : {
      title: fitTitle([`Shops & Services in ${ct.name}, ${st.name}`, `Shops & Services in ${ct.name}`]),
      description: fitSentences([`Browse ${describeCounts(counts)} from local businesses in ${ct.name}, ${st.name} on ${SITE_NAME}${top.length ? `, including ${top.join(', ')}` : ''}.`]),
    };
  const ok = acceptAiMetadata(ai, ct.name);
  return {
    title: ok.title || built.title,
    description: ok.description || built.description,
    path: cat ? `${ct.path}/${cat.slug}` : ct.path,
    noindex: !(cat ? data.indexable : ct.indexable),
  };
};

export const stateMeta = ({ data }) => {
  const { state: st, counts, cities } = data;
  const names = cities.slice(0, 4).map((c) => c.name);
  return {
    title: fitTitle([`Local Shops & Services in ${st.name}`]),
    description: fitSentences([`Browse ${describeCounts(counts)} on ${SITE_NAME} across ${cities.length === 1 ? cities[0].name : `${cities.length} cities in ${st.name}`}${cities.length > 1 ? `, including ${names.join(', ')}` : ''}.`]),
    path: st.path,
    noindex: !st.indexable,
  };
};

export const locationsIndexMeta = ({ data }) => {
  const cities = data.states.reduce((n, s) => n + s.cities.length, 0);
  const totals = data.states.reduce((t, s) => ({ shops: t.shops + s.shopCount, products: t.products + s.productCount, services: t.services + s.serviceCount }), { shops: 0, products: 0, services: 0 });
  return {
    title: 'Shops, Products & Services by Location',
    description: fitSentences([`Browse ${SITE_NAME} by state and city: ${describeCounts(totals)} across ${cities} ${cities === 1 ? 'city' : 'cities'} in ${plural(data.states.length, 'state')}.`]),
    path: '/locations',
    noindex: !data.indexable,
  };
};

/** Comparisons are built on request and never indexed; the text still describes them. */
export const comparisonMeta = ({ names, aspects = [], path }) => ({
  title: fitTitle([`${names.join(' vs ')}: comparison`, `${names.slice(0, 2).join(' vs ')}${names.length > 2 ? ' and more' : ''}`]),
  description: fitSentences([`Compare ${names.length > 2 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join(' and ')} side by side on ${SITE_NAME}${aspects.length ? `: ${aspects.slice(0, 4).join(', ')} and other listed details` : ''}.`]),
  path,
  noindex: true,
});

/**
 * Research report. The data period is always in the description, and the
 * publication date is never presented as the data date.
 */
export const researchMeta = ({ report, snapshot, ai = null }) => {
  const title = cleanText(report.title);
  const period = snapshot.period ? `${snapshot.period.label}` : `snapshot of ${snapshot.asOf}`;
  const ok = acceptAiMetadata(ai, '');
  const dataPart = `Data: ${cleanText(period)}.`;
  return {
    title: fitTitle([`${title} — ${SITE_NAME} Research`, title]),
    // The summary is shortened if needed; the data period is never dropped.
    description: `${clamp(ok.description || report.summary, DESCRIPTION_MAX - dataPart.length - 1)} ${dataPart}`.trim(),
    path: report.path,
    type: 'article',
    noindex: !report.indexable,
    publishedTime: report.datePublished || undefined,
    modifiedTime: report.dateModified || undefined,
  };
};

export const researchIndexMeta = ({ count }) => ({
  title: 'Research from Buyntra marketplace data',
  description: 'Research from Buyntra’s own marketplace data — orders, listings, shops and bookings — with the method, data period and limitations of every figure.',
  path: '/research',
  noindex: !count,
});

/** A page listed in STATIC_PAGES. */
export const staticMeta = (path) => ({ ...STATIC_PAGES[path], path, noindex: false });

/** Missing or unavailable entity: never indexed, no canonical. */
export const unavailableMeta = (title) => ({ title, description: undefined, path: undefined, noindex: true });
