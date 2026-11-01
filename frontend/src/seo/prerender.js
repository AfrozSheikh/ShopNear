/**
 * Server-rendered HTML for the dynamic public pages (api/page.js).
 *
 * The app renders in the browser, so without this every shop, product,
 * service, location, catalogue and research URL was answered with the same
 * generic shell: the home page's title, no canonical, no structured data, no
 * text, and HTTP 200 even for a product that no longer exists. Google renders
 * JavaScript later and only for some pages; Bing renders unreliably; AI
 * crawlers (GPTBot, ClaudeBot, PerplexityBot) and link-preview bots not at all.
 *
 * For those URLs api/page.js now serves the real app shell with:
 *   - the page's own title, description, robots, canonical, Open Graph and
 *     Twitter tags (same builders as the page: seo/metadata.js);
 *   - its JSON-LD graph (same builders: seo/schema.js), on indexable pages;
 *   - the page's main content as plain semantic HTML (heading, facts, text,
 *     breadcrumb and links to related pages) inside #root, under the loading
 *     splash. React replaces it on its first render, so people see the normal
 *     app; crawlers that do not run JavaScript read the same facts the page
 *     shows. Everyone gets the same HTML, so this is not cloaking.
 *   - a real 404 status for missing or non-public items.
 *
 * Everything comes from the public API. Nothing is invented: a missing value
 * is left out, as in the builders.
 *
 * This file must stay importable outside Vite (no React, no browser APIs).
 */
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION, formatTitle, robotsFor } from './config.js';
import {
  clamp, cleanText, inr, businessLabel, describeCounts,
  productMeta, shopMeta, serviceMeta, catalogMeta, cityMeta, stateMeta, researchMeta, comparisonMeta,
} from './metadata.js';
import {
  buildPageGraph, breadcrumbSchema, itemListSchema, productSchema, localBusinessSchema, serviceSchema,
  researchSchemas, productPrices,
} from './schema.js';
import { productCategoryLink, serviceCategoryLink, shopCategoryLink } from './links.js';
import { renderHeadTags, replaceHead, escapeHtml } from './head.js';

export const CONTENT_MARKER = '<!--ssr-content-->';

const ID = '[a-f\\d]{24}';
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const BODY_TEXT_MAX = 1200;

// ── HTML helpers ─────────────────────────────────────────────────────────────
const esc = escapeHtml;
const link = (to, text) => `<a href="${esc(to)}">${esc(text)}</a>`;
const para = (text) => (cleanText(text) ? `<p>${esc(clamp(text, BODY_TEXT_MAX))}</p>` : '');

/** Visible breadcrumb trail, Home first, the current page last (unlinked). */
const breadcrumbHtml = (items) => {
  const steps = items.filter((i) => i?.name);
  if (steps.length < 2) return '';
  return `<nav aria-label="Breadcrumb"><ol>${steps
    .map((s, i) => `<li>${i < steps.length - 1 && s.to ? link(s.to, s.name) : esc(s.name)}</li>`)
    .join('')}</ol></nav>`;
};

/** Definition list of facts; rows with no value are left out. Values are text. */
const factsHtml = (rows) => {
  const shown = rows.filter(([, v]) => cleanText(v));
  return shown.length ? `<dl>${shown.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(cleanText(v))}</dd>`).join('')}</dl>` : '';
};

/** A titled list of internal links: [{ name, to, note? }]. */
const linkSection = (heading, items) => {
  const list = (items || []).filter((i) => i?.name && typeof i.to === 'string' && i.to.startsWith('/'));
  if (!list.length) return '';
  return `<section><h2>${esc(heading)}</h2><ul>${list
    .map((i) => `<li>${link(i.to, i.name)}${cleanText(i.note) ? ` — ${esc(cleanText(i.note))}` : ''}</li>`)
    .join('')}</ul></section>`;
};

// Site sections, so even a thin or missing page links into the site.
const SITE_LINKS = [
  { name: 'Shops', to: '/shops' },
  { name: 'Products', to: '/products' },
  { name: 'Services', to: '/services' },
  { name: 'Locations', to: '/locations' },
  { name: 'About Buyntra', to: '/about' },
];
const siteNav = () => `<nav aria-label="Explore Buyntra"><ul>${SITE_LINKS.map((l) => `<li>${link(l.to, l.name)}</li>`).join('')}</ul></nav>`;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** "Monday 09:00–21:00; Sunday closed" — only days the shop has set. */
const hoursText = (businessHours) => {
  if (!businessHours || typeof businessHours !== 'object') return '';
  return DAYS.map((d) => {
    const h = businessHours[d];
    if (!h) return null;
    const day = `${d[0].toUpperCase()}${d.slice(1)}`;
    if (h.closed) return `${day} closed`;
    return HHMM.test(h.open || '') && HHMM.test(h.close || '') ? `${day} ${h.open}–${h.close}` : null;
  }).filter(Boolean).join('; ');
};

const addressText = (a) => (a && typeof a === 'object'
  ? [a.street, a.area, a.city, a.state, a.pincode].map(cleanText).filter(Boolean).join(', ')
  : '');

const priceText = (product) => {
  const { low, high } = productPrices(product);
  if (low !== null && high !== low) return `From ${inr(low)}`;
  const p = Number(low ?? product?.price);
  return p > 0 ? inr(p) : '';
};

const arrayOf = (data, key) => (Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : []);

// ── Page builders ────────────────────────────────────────────────────────────
// Each returns { status, meta, nodes?, pageType?, body } or null when the path
// is not one this module renders. `get(apiPath)` resolves to
// { status, data } — status 0 means the API could not be reached.

const notFound = (heading = 'Page not found') => ({
  status: 404,
  meta: { title: heading, description: undefined, noindex: true },
  body: `<h1>${esc(heading)}</h1><p>This page is not available on Buyntra any more, or the address has changed.</p>`,
});

// The API was unreachable or failed: answer with the generic shell rather than
// telling crawlers a live page is gone.
const UNAVAILABLE = { status: 'unavailable' };
const failed = (r) => !r || r.status === 0 || r.status >= 500;
const missing = (r) => r && (r.status === 404 || r.status === 400);

const ai = (get, type, id) => get(`/ai-content?type=${type}&id=${encodeURIComponent(id)}`).then((r) => r?.data || null);

const shopPage = async (id, get) => {
  const [res, aiData, productsRes, servicesRes] = await Promise.all([
    get(`/shops/${id}`), ai(get, 'shop', id), get(`/products/shop/${id}?limit=24`), get(`/services/shop/${id}?limit=12`),
  ]);
  if (failed(res)) return UNAVAILABLE;
  const shop = res.data?.shop;
  if (missing(res) || !shop || shop.status !== 'approved' || shop.isActive === false) return notFound('Shop not found');

  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Shops', to: '/shops' }, shopCategoryLink(shop), { name: shop.name }].filter(Boolean);
  const products = arrayOf(productsRes?.data, 'products').filter((p) => p?._id && p.name);
  const services = arrayOf(servicesRes?.data, 'services').filter((s) => s?._id && s.name && (!s.status || s.status === 'approved') && s.isActive !== false);
  const label = businessLabel(shop.businessCategory);

  return {
    status: 200,
    meta: shopMeta({ shop, ai: aiData }),
    nodes: [localBusinessSchema(shop), breadcrumbSchema(crumbs, `/shops/${shop._id}`)],
    body: [
      breadcrumbHtml(crumbs),
      `<article><h1>${esc(shop.name)}</h1>`,
      `<p>${esc(label)}${shop.address?.city ? ` in ${esc(cleanText(shop.address.city))}` : ''}</p>`,
      para(shop.description),
      factsHtml([
        ['Address', addressText(shop.address)],
        ['Phone', shop.contactNumber],
        ['Opening hours', hoursText(shop.businessHours)],
        ['Delivery', shop.isDeliveryAvailable ? 'Home delivery available' : ''],
      ]),
      linkSection(`Products at ${cleanText(shop.name)}`, products.map((p) => ({ name: p.name, to: `/products/${p._id}`, note: priceText(p) }))),
      linkSection(`Services at ${cleanText(shop.name)}`, services.map((s) => ({ name: s.name, to: `/services/${s._id}` }))),
      '</article>',
    ].join(''),
  };
};

const productPage = async (id, get, catalogPath) => {
  const [res, aiData] = await Promise.all([get(`/products/${id}`), ai(get, 'product', id)]);
  if (failed(res)) return UNAVAILABLE;
  const product = res.data?.product;
  const shop = product?.shopDetails;
  if (missing(res) || !product || product.isActive === false || !shop
    || shop.status !== 'approved' || shop.isActive === false) return notFound('Product not found');

  const pathFor = await catalogPath();
  const categoryLink = productCategoryLink(product, { pathFor });
  const subcategoryLink = productCategoryLink(product, { withSubcategory: true, pathFor });
  // Same steps as ProductDetails.jsx.
  const crumbs = [
    { name: 'Home', to: '/' },
    { name: 'Products', to: '/products' },
    categoryLink,
    subcategoryLink && subcategoryLink.to !== categoryLink?.to ? subcategoryLink : null,
    { name: product.name },
  ].filter(Boolean);
  const brand = cleanText(product.brand || product.meta?.brandName);

  return {
    status: 200,
    meta: productMeta({ product, shop, ai: aiData }),
    nodes: [productSchema(product, shop), breadcrumbSchema(crumbs, `/products/${product._id}`)],
    body: [
      breadcrumbHtml(crumbs),
      `<article><h1>${esc(product.name)}</h1>`,
      factsHtml([
        ['Price', priceText(product)],
        ['Availability', product.isInStock ? 'In stock' : 'Out of stock'],
        ['Brand', brand],
        ['Category', product.meta?.catalogSubcategoryName || product.meta?.catalogCategoryName],
        ['Sold by', [shop.name, shop.address?.city].map(cleanText).filter(Boolean).join(', ')],
      ]),
      para(product.description),
      linkSection('Where to buy', [{ name: shop.name, to: `/shops/${shop._id}`, note: addressText(shop.address) }]),
      '</article>',
    ].join(''),
  };
};

const servicePage = async (id, get) => {
  const [res, aiData] = await Promise.all([get(`/services/${id}`), ai(get, 'service', id)]);
  if (failed(res)) return UNAVAILABLE;
  const service = res.data?.service;
  if (missing(res) || !service || service.status !== 'approved' || service.isActive === false) return notFound('Service not found');
  const shop = service.shop?._id ? service.shop : null;
  if (shop && (shop.status !== 'approved' || shop.isActive === false)) return notFound('Service not found');

  // Same values as ServiceDetails.jsx.
  const price = service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice;
  const providerName = !shop && service.owner?.fullName ? service.owner.fullName : null;
  const address = service.address || shop?.address || null;
  const city = address?.city;
  const crumbs = [
    { name: 'Home', to: '/' },
    { name: 'Services', to: '/services' },
    serviceCategoryLink(service),
    shop?._id && { name: shop.name, to: `/shops/${shop._id}` },
    { name: service.name },
  ].filter(Boolean);

  return {
    status: 200,
    meta: serviceMeta({ service, shop, providerName, city, price, categoryName: service.categoryDetails?.name, ai: aiData }),
    nodes: [serviceSchema(service, { price, shop, providerName, city }), breadcrumbSchema(crumbs, `/services/${service._id}`)],
    body: [
      breadcrumbHtml(crumbs),
      `<article><h1>${esc(service.name)}</h1>`,
      factsHtml([
        ['Price', Number(price) > 0 ? inr(price) : ''],
        ['Duration', Number(service.durationMinutes) > 0 ? `${service.durationMinutes} minutes` : ''],
        ['Category', service.categoryDetails?.name],
        ['Provider', shop?.name || providerName],
        ['Location', addressText(address)],
      ]),
      para(service.description),
      shop ? linkSection('Offered by', [{ name: shop.name, to: `/shops/${shop._id}` }]) : '',
      '</article>',
    ].join(''),
  };
};

const locationPage = async ([state, city, category], get) => {
  const key = [state, city, category].filter(Boolean).join('/');
  const [res, aiData] = await Promise.all([get(`/locations/${key}`), city ? ai(get, 'location', key) : null]);
  if (failed(res)) return UNAVAILABLE;
  const data = res.data;
  if (missing(res) || !data) return notFound();

  if (!city) {
    const { state: st, counts, cities = [], categories = [] } = data;
    return {
      status: 200,
      pageType: 'CollectionPage',
      meta: stateMeta({ data }),
      nodes: [
        breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Locations', path: '/locations' }, { name: st.name, path: st.path }]),
        itemListSchema(`Cities in ${st.name}`, cities.map((c) => ({ name: c.name, path: c.path })), st.path, 'cities'),
      ],
      body: [
        breadcrumbHtml([{ name: 'Home', to: '/' }, { name: 'Locations', to: '/locations' }, { name: st.name }]),
        `<h1>Shops and services in ${esc(st.name)}</h1>`,
        para(`${describeCounts(counts || {})} from local businesses in ${st.name}.`),
        linkSection(`Cities in ${st.name}`, cities.map((c) => ({ name: c.name, to: c.path }))),
        linkSection('Shop categories', categories.filter((c) => c.path).map((c) => ({ name: businessLabel(c.value), to: c.path }))),
      ].join(''),
    };
  }

  const { state: st, city: ct, counts } = data;
  const cat = data.category;
  const label = cat ? businessLabel(cat.value) : null;
  const path = cat ? `${ct.path}/${cat.slug}` : ct.path;
  const crumbs = [
    { name: 'Home', to: '/' }, { name: 'Locations', to: '/locations' },
    { name: st.name, to: st.path }, { name: ct.name, to: ct.path }, cat && { name: label },
  ].filter(Boolean);
  const chips = (cat ? data.otherCategories : data.categories) || [];
  return {
    status: 200,
    pageType: 'CollectionPage',
    meta: cityMeta({ data, ai: aiData }),
    nodes: [breadcrumbSchema(crumbs.map((c, i) => ({ name: c.name, path: i === crumbs.length - 1 ? path : c.to })))],
    body: [
      breadcrumbHtml(crumbs),
      `<h1>${esc(cat ? `${label} shops in ${ct.name}` : `Shops, products and services in ${ct.name}`)}</h1>`,
      para(cat
        ? `${cat.shopCount} ${label.toLowerCase()} shops in ${ct.name}, ${st.name} on Buyntra.`
        : `${describeCounts(counts || {})} from local businesses in ${ct.name}, ${st.name}.`),
      linkSection(cat ? `Other shop categories in ${ct.name}` : `Shop categories in ${ct.name}`,
        chips.filter((c) => c.path).map((c) => ({ name: businessLabel(c.value), to: c.path, note: c.shopCount ? `${c.shopCount} shops` : '' }))),
    ].join(''),
  };
};

const catalogPage = async (isBrand, [first, second], get) => {
  const key = `${first}${second ? `/${second}` : ''}`;
  const [res, aiData] = await Promise.all([
    get(isBrand ? `/seo/pages/brand/${first}` : `/seo/pages/category/${key}`),
    isBrand ? null : ai(get, 'category', key),
  ]);
  if (failed(res)) return UNAVAILABLE;
  const page = res.data;
  if (missing(res) || !page) return notFound('No products listed here');

  const kind = isBrand ? 'brand' : second ? 'catalogSubcategory' : 'catalogCategory';
  const crumbs = [
    { name: 'Home', to: '/' }, { name: 'Products', to: '/products' },
    page.parent && { name: page.parent.name, to: page.parent.path }, { name: page.name },
  ].filter(Boolean);
  const meta = catalogMeta({ page, kind, ai: aiData });
  return {
    status: 200,
    pageType: 'CollectionPage',
    meta,
    nodes: [breadcrumbSchema(crumbs, page.path)],
    body: [
      breadcrumbHtml(crumbs),
      `<h1>${esc(page.name)}</h1>`,
      para(meta.description),
      linkSection(`In ${cleanText(page.name)}`, (page.subcategories || []).map((s) => ({ name: s.name, to: s.path }))),
      linkSection(`Shops selling ${cleanText(page.name)}`, (page.shops || []).filter((s) => s?._id).map((s) => ({ name: s.name, to: `/shops/${s._id}` }))),
      linkSection('Cities', (page.cities || []).map((c) => ({ name: c.name, to: c.path }))),
    ].join(''),
  };
};

const researchPage = async (slug, get, apiUrl) => {
  const [res, aiData] = await Promise.all([get(`/research/${slug}`), ai(get, 'research', slug)]);
  if (failed(res)) return UNAVAILABLE;
  const { report, snapshot } = res.data || {};
  if (missing(res) || !report || !snapshot) return notFound();
  const crumbs = [{ name: 'Home', to: '/' }, { name: 'Research', to: '/research' }, { name: report.title }];
  const meta = researchMeta({ report, snapshot, ai: aiData });
  return {
    status: 200,
    meta,
    nodes: [...researchSchemas({ report, snapshot, csvUrl: `${apiUrl}/research/${report.slug}/data.csv` }), breadcrumbSchema(crumbs, report.path)],
    body: [
      breadcrumbHtml(crumbs),
      `<article><h1>${esc(report.title)}</h1>`,
      para(report.summary),
      factsHtml([['Data period', snapshot.period?.label || snapshot.asOf]]),
      para(snapshot.result?.methodology?.summary),
      '</article>',
    ].join(''),
  };
};

const comparePage = async (kind, ids, path, get) => {
  const res = await get(`/compare/${kind}?ids=${ids.split('-vs-').join(',')}`);
  if (failed(res)) return UNAVAILABLE;
  const items = res.data?.items || [];
  if (missing(res) || items.length < 2) return notFound();
  const names = items.map((i) => i.name);
  return {
    status: 200,
    meta: comparisonMeta({ names, path }),
    body: `<h1>${esc(names.join(' vs '))}</h1>${linkSection('Compared', items.filter((i) => i._id).map((i) => ({ name: i.name, to: `/${kind}/${i._id}` })))}`,
  };
};

/**
 * Page data for a path, or null when it is not a server-rendered route.
 * @param {string} path      lower-case path, no trailing slash
 * @param {(apiPath: string) => Promise<{status: number, data: any}>} get
 * @param {object} [opts]
 * @param {() => Promise<Function>} [opts.catalogPath]  pathFor(template, id) from the /seo/pages index
 * @param {string} [opts.apiUrl]   public API base, for download links in structured data
 */
export const buildPage = async (path, get, { catalogPath = async () => () => null, apiUrl = '' } = {}) => {
  let m;
  if ((m = path.match(new RegExp(`^/shops/(${ID})$`)))) return shopPage(m[1], get);
  if ((m = path.match(new RegExp(`^/products/(${ID})$`)))) return productPage(m[1], get, catalogPath);
  if ((m = path.match(new RegExp(`^/services/(${ID})$`)))) return servicePage(m[1], get);
  if ((m = path.match(new RegExp(`^/locations/(${SLUG})(?:/(${SLUG}))?(?:/(${SLUG}))?$`)))) return locationPage(m.slice(1), get);
  if ((m = path.match(new RegExp(`^/products/c/(${SLUG})(?:/(${SLUG}))?$`)))) return catalogPage(false, m.slice(1), get);
  if ((m = path.match(new RegExp(`^/brands/(${SLUG})$`)))) return catalogPage(true, m.slice(1), get);
  if ((m = path.match(new RegExp(`^/research/(${SLUG})$`)))) return researchPage(m[1], get, apiUrl);
  if ((m = path.match(new RegExp(`^/compare/(products|services|shops)/(${ID}(?:-vs-${ID}){1,3})$`)))) return comparePage(m[1], m[2], path, get);
  return null;
};

/** Only absolute https images may go in head tags (Seo.jsx isShareableImage). */
const shareableImage = (image) => {
  try {
    return image?.url && new URL(image.url).protocol === 'https:' ? image : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The shell with this page's head tags and content filled in.
 * @param {string} shell   the built index.html
 * @param {object} page    from buildPage (not null / UNAVAILABLE)
 * @param {string} search  the request's query string, for the robots policy
 */
export const renderPage = (shell, page, path, search = '') => {
  const { meta } = page;
  const robots = robotsFor(path, search, page.status !== 200 || Boolean(meta.noindex));
  const title = cleanText(meta.title) || DEFAULT_TITLE;
  const description = clamp(meta.description || DEFAULT_DESCRIPTION);
  const image = shareableImage(meta.image);
  const canonicalPath = meta.path || path;

  const jsonLd = robots.index
    ? buildPageGraph({
      path: canonicalPath,
      pageType: page.pageType,
      title: formatTitle(title),
      description,
      image: image?.url,
      nodes: (page.nodes || []).filter(Boolean),
    })
    : undefined;

  const head = renderHeadTags({
    title,
    description,
    path: robots.index ? canonicalPath : undefined,
    robots: robots.content,
    type: meta.type || 'website',
    image,
    jsonLd,
    publishedTime: meta.publishedTime,
    modifiedTime: meta.modifiedTime,
  });
  const body = `<main id="ssr-content">${page.body || ''}${siteNav()}</main>`;
  return replaceHead(shell, head).replace(CONTENT_MARKER, body);
};

export { UNAVAILABLE };
