/**
 * Site-wide SEO settings, shared by the <Seo> component at runtime and by the
 * build-time head prerender in vite.config.js — so this file must stay plain
 * JS with no JSX and no import.meta.env.
 */

// The canonical origin. The apex (buyntra.in) 308-redirects here, so every
// canonical/og:url points at www to avoid splitting signals across hosts.
export const SITE_URL = 'https://www.buyntra.in';
export const SITE_NAME = 'Buyntra';

export const DEFAULT_TITLE = 'Buyntra — Discover Local Shops, Products & Services Near You';
export const DEFAULT_DESCRIPTION =
  'Buyntra helps you find shops, products and services near you. Browse local stores, check what is in stock, and order or book from businesses in your area.';

// The only brand image we have. It is square, so cards use `summary`, not
// `summary_large_image`.
export const DEFAULT_IMAGE = {
  url: `${SITE_URL}/buyntra-logo.png`,
  width: 512,
  height: 512,
  alt: 'Buyntra logo',
};

/**
 * Titles and descriptions for the static public pages. The prerender step
 * writes each into its own HTML file so crawlers that do not run JavaScript
 * (social link previews) still see page-specific tags.
 */
export const STATIC_PAGES = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  '/shops': {
    title: 'Shops Near You',
    description: 'Browse local shops near you on Buyntra — groceries, electronics, fashion, pharmacies and more, grouped by category and distance.',
  },
  '/products': {
    title: 'Products From Shops Near You',
    description: 'Browse products from shops within your chosen radius on Buyntra. See prices and stock, then order from a store near you.',
  },
  '/services': {
    title: 'Local Services Near You',
    description: 'Find and book local services on Buyntra — salons, repairs, home services and more from providers in your area.',
  },
  '/about': {
    title: 'About Buyntra — Local Shops, Online',
    description: 'Buyntra bridges the gap between offline shops and online customers, so neighbourhood stores are visible and discoverable online.',
  },
  '/contact': {
    title: 'Contact Buyntra',
    description: 'Get in touch with the Buyntra team for help with orders, bookings or listing your shop. Email support@buyntra.in.',
  },
  '/faq': {
    title: 'Frequently Asked Questions',
    description: 'Answers to common questions about using Buyntra — for customers ordering from local shops and for shop owners selling on Buyntra.',
  },
  '/sell': {
    title: 'Sell on Buyntra — List Your Shop',
    description: 'List your shop on Buyntra and reach customers nearby. Manage products, stock, orders and service bookings from one dashboard.',
  },
  '/shipping-returns': {
    title: 'Shipping & Returns',
    description: 'How store delivery works on Buyntra, and what to do if something is not right with your order.',
  },
  '/privacy': {
    title: 'Privacy Policy',
    description: 'What personal data Buyntra collects and why, how it is shared with sellers and service providers, how long it is kept, and your rights under the DPDP Act.',
  },
  '/terms': {
    title: 'Terms of Service',
    description: 'Plain-language terms for using the Buyntra platform, for customers and shop owners.',
  },
};

// WebPage subtype per static page (anything else is a plain WebPage). Used by
// <StaticPageSeo> and the build-time prerender.
export const STATIC_PAGE_TYPES = {
  '/about': 'AboutPage',
  '/contact': 'ContactPage',
  '/faq': 'FAQPage',
  '/shops': 'CollectionPage',
  '/products': 'CollectionPage',
  '/services': 'CollectionPage',
};

/**
 * Routes that may be indexed. Anything else (accounts, carts, dashboards,
 * auth screens, search results) gets `noindex` by default, so a new private
 * page is safe even if nobody remembers to add SEO tags to it.
 */
const INDEXABLE_PATTERNS = [
  /^\/$/,
  /^\/(shops|products|services)(\/[^/]+)?\/?$/,
  /^\/(about|contact|faq|sell|shipping-returns|privacy|terms)\/?$/,
  // Location pages decide per page (thin pages pass noindex themselves).
  /^\/locations(\/[a-z0-9-]+){0,3}\/?$/,
  // Programmatic catalog pages; thin ones pass noindex themselves.
  /^\/products\/c\/[a-z0-9-]+(\/[a-z0-9-]+)?\/?$/,
  /^\/brands\/[a-z0-9-]+\/?$/,
  // Published research; archived or below-minimum reports pass noindex themselves.
  /^\/research(\/[a-z0-9-]+)?\/?$/,
];

export const isIndexablePath = (pathname) =>
  INDEXABLE_PATTERNS.some((pattern) => pattern.test(pathname));

/**
 * Signed-in, transactional and back-office areas: `noindex, nofollow`. They are
 * also disallowed in robots.txt, but robots.txt alone does not keep a URL out of
 * the index, so the tag is set too.
 */
const PRIVATE_PATTERNS = [
  /^\/(admin|dashboard|delivery-dashboard)(\/|$)/,
  /^\/(cart|checkout|order-confirmation|orders|payment|profile|favorites|change-password|my-bookings|notifications|credit-accounts|book|account)(\/|$)/,
  // Public delivery links (/delivery/:token) carry a secret token and show the
  // customer's name, phone and address: never indexed or followed.
  /^\/delivery\//,
];
export const isPrivatePath = (pathname) => PRIVATE_PATTERNS.some((p) => p.test(pathname));

/**
 * Query parameters.
 *  - Tracking parameters are ignored: the page stays indexable and its
 *    canonical is the clean URL.
 *  - Everything else on a public page — search (q), filters (category,
 *    categoryId, subcategoryId, minPrice, maxPrice, inStock, radius…), sorting
 *    (sortBy), tabs and pagination — makes that URL `noindex, follow`. Filtered
 *    views that deserve to rank already have their own clean URLs (catalogue,
 *    brand and location pages), so facets cannot multiply indexable URLs.
 *    Listings load more results in place; there are no ?page= URLs to index.
 */
export const TRACKING_PARAMS = /^(utm_[a-z_]+|gclid|fbclid|msclkid|dclid|mc_cid|mc_eid|ref|ref_src|igshid)$/i;
export const nonTrackingParams = (search = '') =>
  [...new URLSearchParams(search).keys()].filter((k) => !TRACKING_PARAMS.test(k));

/**
 * Robots directive for a URL.
 * @param {string} pathname
 * @param {string} [search]   location.search
 * @param {boolean} [noindex] the page's own decision (thin, unavailable…)
 */
export const robotsFor = (pathname, search = '', noindex = false) => {
  if (isPrivatePath(pathname)) return { index: false, follow: false, content: 'noindex, nofollow', reason: 'private area' };
  const params = nonTrackingParams(search);
  if (!isIndexablePath(pathname)) return { index: false, follow: true, content: 'noindex, follow', reason: 'not a public landing page' };
  if (params.length) return { index: false, follow: true, content: 'noindex, follow', reason: `query parameters: ${params.join(', ')}` };
  if (noindex) return { index: false, follow: true, content: 'noindex, follow', reason: 'page says noindex' };
  return { index: true, follow: true, content: 'index, follow, max-image-preview:large', reason: null };
};

/**
 * Brand-suffixed page title, without doubling the brand. The brand is left off
 * when adding it would push a title past ~60 characters (where results are
 * cut off); og:site_name still carries it.
 */
export const formatTitle = (title) => {
  if (!title) return DEFAULT_TITLE;
  if (title.includes(SITE_NAME)) return title;
  const full = `${title} | ${SITE_NAME}`;
  return full.length <= 60 ? full : title;
};

/** Absolute canonical URL for a path; drops query strings and trailing slashes. */
export const canonicalUrl = (pathname = '/') => {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, '');
  return `${SITE_URL}${clean || '/'}`;
};
