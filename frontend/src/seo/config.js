/**
 * Site-wide SEO settings, shared by the <Seo> component at runtime and by the
 * build-time head prerender in vite.config.js — so this file must stay plain
 * JS with no JSX and no import.meta.env.
 */

// The canonical origin. The apex (buyntra.in) 308-redirects here, so every
// canonical/og:url points at www to avoid splitting signals across hosts.
// NEXT_PUBLIC_SITE_URL may override it (e.g. a new domain), but only with an
// https URL that is not local, so a dev or staging host can never end up in
// canonical or Open Graph URLs. Staging deploys should keep the production
// origin and set NEXT_PUBLIC_NOINDEX=true instead.
const PRODUCTION_URL = 'https://www.buyntra.in';
const configuredSiteUrl = () => {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return PRODUCTION_URL;
  try {
    const u = new URL(raw);
    const local = /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u.hostname) || u.hostname.endsWith('.local');
    return u.protocol === 'https:' && !local && u.pathname === '/' ? u.origin : PRODUCTION_URL;
  } catch {
    return PRODUCTION_URL;
  }
};
export const SITE_URL = configuredSiteUrl();

// A whole deployment kept out of search (staging, previews): every page noindex.
export const SITE_NOINDEX = process.env.NEXT_PUBLIC_NOINDEX === 'true';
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
    title: 'About Buyntra',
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
    description: 'How Buyntra collects, uses and protects your personal data.',
  },
  '/terms': {
    title: 'Terms of Service',
    description: 'Plain-language terms for using the Buyntra platform, for customers and shop owners.',
  },
};

/**
 * Routes that may be indexed. Anything else (accounts, carts, dashboards,
 * auth screens, search results) gets `noindex` by default, so a new private
 * page is safe even if nobody remembers to add SEO tags to it.
 */
const INDEXABLE_PATTERNS = [
  /^\/$/,
  /^\/(shops|products|services)(\/[^/]+)?\/?$/,
  // Product category pages: /products/c/<category>[/<subcategory>]
  /^\/products\/c\/[^/]+(\/[^/]+)?\/?$/,
  // Location pages: /locations[/<state>[/<city>[/<category>]]]. Whether a
  // given one is indexed is decided from its data (see locationService).
  /^\/locations(\/[^/]+){0,3}\/?$/,
  /^\/(about|contact|faq|sell|shipping-returns|privacy|terms)\/?$/,
  // Research: /research and published reports. A draft has no public page; an
  // archived report and an empty index are noindexed from their data.
  /^\/research(\/[a-z0-9-]+)?\/?$/,
];

export const RESEARCH_INDEX = {
  title: 'Buyntra Research',
  description: 'Original research from Buyntra’s own data on local shops — listed prices, stock, shop supply and orders — with the data period, sample, method and limits of every report.',
};

/**
 * Title and description of a research report. The description always names
 * the data period, so a page never looks newer than the data it analyses.
 */
export const researchMeta = (report) => {
  const day = (d) => (d ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)) : '');
  const start = day(report.dataStart);
  const end = day(report.dataEnd);
  const period = start === end ? `Data as of ${end}.` : `Data: ${start} – ${end}.`;
  const clean = (t) => String(t || '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
  return {
    title: clean(report.title),
    description: `${period} ${clean(report.summary)}`.trim(),
  };
};

/**
 * Title and description for a product category page. Shared by the
 * server-rendered metadata (app/[[...slug]]/page.tsx) and the <Seo> tags the
 * page sets itself, so both always agree. Built only from the category's own
 * data: its admin-written description when there is one, otherwise a plain
 * statement of what the page lists.
 */
export const categoryPageMeta = (category, subcategory) => {
  const name = subcategory?.name || category?.name || 'Products';
  const count = subcategory ? subcategory.productCount : category?.productCount;
  const title = subcategory
    ? `${subcategory.name} – ${category.name} From Shops Near You`
    : `${name} From Shops Near You`;
  const listed = Number.isFinite(count) && count > 0
    ? ` (${count} ${count === 1 ? 'product' : 'products'} listed)`
    : '';
  const description = (!subcategory && category?.description?.trim())
    || `Shop ${name} from local stores on ${SITE_NAME}${listed}. Compare prices, check stock and order from a store near you.`;
  const hasProducts = Number.isFinite(count) && count > 0;
  // The API decides indexability (bd/src/services/catalogSeoService.js: enough
  // products, and a subcategory that is not just its parent's list); an older
  // API without the flag falls back to "has products".
  const indexable = (subcategory || category)?.indexable ?? hasProducts;
  return { title, description, hasProducts, indexable };
};

/**
 * H1 for a location page. Shared by the app page and the server-rendered view
 * so both show the same heading.
 */
export const locationHeading = (data, labelFor) => {
  if (!data?.level) return 'Shops & Services by Location';
  const { counts = {} } = data;
  if (data.level === 'category') return `${labelFor(data.category.value)} in ${data.city.name}`;
  if (data.level === 'city') return counts.services ? `Shops, Products & Services in ${data.city.name}` : `Shops & Products in ${data.city.name}`;
  return `Shops & Products in ${data.state.name}`;
};

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const listNames = (names, max = 3) =>
  names.length <= max ? names.join(', ') : `${names.slice(0, max).join(', ')} and ${names.length - max} more`;

/**
 * Title and description for a location page, built only from what the page
 * lists (real counts, city names and business categories) — no "best" or
 * "top" claims. Shared by server metadata and the page's <Seo>.
 *
 * @param {object} data       Payload from GET /api/v1/locations[/...] (data field).
 * @param {(value: string) => string} labelFor  Business category value → label.
 */
export const locationPageMeta = (data, labelFor) => {
  if (!data?.level) {
    const states = data?.states || [];
    const cityCount = states.reduce((n, s) => n + s.cities.length, 0);
    return {
      title: 'Shops & Services by Location',
      description: cityCount
        ? `Find local shops, products and services on ${SITE_NAME} by state and city — ${plural(cityCount, 'city', 'cities')} across ${plural(states.length, 'state')}.`
        : `Find local shops, products and services on ${SITE_NAME} by state and city.`,
    };
  }
  const { counts = {} } = data;
  const productsPart = counts.products ? `, with ${plural(counts.products, 'product')} listed` : '';
  if (data.level === 'state') {
    const cities = listNames((data.cities || []).map((c) => c.name));
    return {
      title: `Shops & Products in ${data.state.name}`,
      description: `Browse ${plural(counts.shops, 'local shop')} in ${cities}, ${data.state.name} on ${SITE_NAME}${productsPart}.`,
    };
  }
  if (data.level === 'city') {
    const where = `${data.city.name}, ${data.state.name}`;
    const categories = listNames((data.categories || []).map((c) => labelFor(c.value)));
    const servicesPart = counts.services ? ` and ${plural(counts.services, 'service')}` : '';
    return {
      title: counts.services ? `Shops, Products & Services in ${where}` : `Shops & Products in ${where}`,
      description: `${plural(counts.shops, 'local shop')} in ${data.city.name} on ${SITE_NAME}${categories ? ` (${categories})` : ''}${productsPart}${servicesPart}.`,
    };
  }
  const label = labelFor(data.category.value);
  return {
    title: `${label} in ${data.city.name}, ${data.state.name}`,
    description: `${plural(counts.shops, `${label} shop`)} in ${data.city.name} on ${SITE_NAME}${productsPart}.`,
  };
};

export const isIndexablePath = (pathname) =>
  INDEXABLE_PATTERNS.some((pattern) => pattern.test(pathname));

/**
 * Private areas: account, checkout, staff tools and sign-in screens. They are
 * noindex AND nofollow (their links lead to more private screens), on top of
 * being behind login and disallowed in robots.txt.
 */
const PRIVATE_PATTERNS = [
  /^\/(admin|dashboard|delivery|delivery-dashboard)(\/|$)/,
  /^\/(cart|checkout|orders|order-confirmation|payment|book|my-bookings|profile|account|favorites|notifications|credit-accounts|change-password)(\/|$)/,
  /^\/(login|register|verify-otp|forgot-password|reset-password|unauthorized)(\/|$)/,
];
export const isPrivatePath = (pathname) => PRIVATE_PATTERNS.some((pattern) => pattern.test(pathname));

/**
 * Query parameters that do not change what a page shows: analytics tags and
 * click ids. A URL carrying only these is the same page as without them (its
 * canonical drops them). Any other parameter — search, sort, filters, price,
 * radius, page — makes a variant of a listing that is noindexed rather than a
 * new indexable page, so faceted navigation cannot multiply indexable URLs.
 */
const TRACKING_PARAM = /^(utm_[a-z]+|gclid|fbclid|msclkid|ref|source)$/i;
export const hasFacetParams = (search) => {
  const params = new URLSearchParams(typeof search === 'string' ? search : '');
  for (const key of params.keys()) if (!TRACKING_PARAM.test(key)) return true;
  return false;
};

/**
 * The robots decision for a page, shared by the server metadata and <Seo>.
 * @param {object} p
 * @param {string}  p.pathname
 * @param {string}  [p.search]     query string, e.g. "?sort=price"
 * @param {boolean} p.indexable    what the page's own data says (thin, archived, missing → false)
 * @returns {{ index: boolean, follow: boolean }}
 */
export const robotsFor = ({ pathname, search = '', indexable }) => {
  if (isPrivatePath(pathname)) return { index: false, follow: false };
  if (SITE_NOINDEX || !indexable || hasFacetParams(search)) return { index: false, follow: true };
  return { index: true, follow: true };
};

/** Brand-suffixed page title, without doubling the brand. */
export const formatTitle = (title) => {
  if (!title) return DEFAULT_TITLE;
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
};

/**
 * Keeps descriptions inside the length search engines display, cutting at a
 * word boundary rather than mid-word.
 */
export const clampDescription = (text, max = 160) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
};

/**
 * Absolute canonical URL for a path; drops query strings and trailing slashes,
 * so a link carrying utm_* tags (e.g. shared on Reddit) still declares the one
 * clean URL as canonical and never becomes a separate page in search.
 */
export const canonicalUrl = (pathname = '/') => {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, '');
  return `${SITE_URL}${clean || '/'}`;
};
