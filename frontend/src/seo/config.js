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
  /^\/(about|contact|faq|sell|shipping-returns|privacy|terms)\/?$/,
];

export const isIndexablePath = (pathname) =>
  INDEXABLE_PATTERNS.some((pattern) => pattern.test(pathname));

/** Brand-suffixed page title, without doubling the brand. */
export const formatTitle = (title) => {
  if (!title) return DEFAULT_TITLE;
  return title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
};

/** Absolute canonical URL for a path; drops query strings and trailing slashes. */
export const canonicalUrl = (pathname = '/') => {
  const clean = pathname.split(/[?#]/)[0].replace(/\/+$/, '');
  return `${SITE_URL}${clean || '/'}`;
};
