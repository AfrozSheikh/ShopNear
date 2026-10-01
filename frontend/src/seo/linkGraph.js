/**
 * Internal-linking map for the public informational pages: which pages each one
 * points visitors to next, and the descriptive anchor text used for each
 * destination. Kept in one place so links stay consistent and no page ends up
 * as a dead end. Every path here is a canonical, indexable route (see
 * INDEXABLE_PATTERNS in ./config.js) — never a query-string variant.
 */

export const PAGE_LINKS = {
  '/shops': {
    label: 'Browse shops near you',
    description: 'Local stores grouped by category and distance.',
  },
  '/products': {
    label: 'See products in stock nearby',
    description: 'Prices and live stock from shops around you.',
  },
  '/services': {
    label: 'Find local services',
    description: 'Salons, repairs, tutoring and more you can book.',
  },
  '/sell': {
    label: 'List your shop on Buyntra',
    description: 'Reach nearby customers and take orders online.',
  },
  '/faq': {
    label: 'Read frequently asked questions',
    description: 'Ordering, payments, delivery and seller answers.',
  },
  '/about': {
    label: 'How Buyntra works',
    description: 'Our mission to bring neighbourhood shops online.',
  },
  '/contact': {
    label: 'Contact Buyntra support',
    description: 'Get help with an order, booking or listing.',
  },
  '/shipping-returns': {
    label: 'Delivery and returns policy',
    description: 'How shop delivery, cancellations and refunds work.',
  },
  '/privacy': {
    label: 'Privacy policy',
    description: 'What data we collect and how we protect it.',
  },
  '/terms': {
    label: 'Terms of service',
    description: 'The rules for customers and shop owners, including commission.',
  },
};

// Links each page does not already have in its own content, chosen for what a
// visitor on that page most likely wants next. Three at most per page.
export const RELATED_PAGES = {
  '/about': ['/products', '/sell', '/faq'],
  '/contact': ['/shipping-returns', '/sell'],
  '/sell': ['/faq', '/about', '/terms'],
  '/shipping-returns': ['/faq', '/terms', '/products'],
  '/privacy': ['/terms', '/faq'],
  '/terms': ['/privacy', '/shipping-returns', '/contact'],
};

export const relatedPagesFor = (path) =>
  (RELATED_PAGES[path] || [])
    .filter((to) => to !== path && PAGE_LINKS[to])
    .map((to) => ({ to, ...PAGE_LINKS[to] }));
