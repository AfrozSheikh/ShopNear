/**
 * Review register for the hand-written public pages.
 *
 * Shop, product and service pages are not listed: their text comes from the
 * database and is checked by the admin content-health report instead.
 *
 * Fields
 *   contentUpdatedAt  'YYYY-MM-DD' the copy last changed in a meaningful way
 *                     (not layout or code changes), or null if unknown. Bump it
 *                     whenever you edit what a page says. `npm run content:check`
 *                     warns when a page's file changed after this date.
 *   reviewWhen        what should trigger a review of this page.
 *   reviewEveryDays   a scheduled re-check for pages that describe how the app
 *                     works; null for pages reviewed only when facts change
 *                     (legal text, company details). A due review means
 *                     "check it", not "rewrite it".
 *   openIssues        known problems awaiting a decision. Remove an item once
 *                     it is settled.
 *
 * Review outcomes (who checked, when, notes) are recorded by admins at
 * /admin/content and stored by the backend, keyed by `path`.
 */
export const CONTENT_PAGES = [
  {
    path: '/',
    title: 'Home',
    file: 'src/pages/Home.jsx',
    type: 'marketing',
    reviewWhen: 'When the main customer or seller journeys change.',
    reviewEveryDays: 180,
    contentUpdatedAt: '2026-10-13',
    openIssues: [],
  },
  {
    path: '/about',
    title: 'About Buyntra',
    file: 'src/pages/About.jsx',
    type: 'company',
    reviewWhen: 'When the team, mission or the features it describes change.',
    reviewEveryDays: null,
    contentUpdatedAt: '2026-10-13',
    openIssues: [
      'Team list is hardcoded and ends with a "+ Many More" card. Confirm the names are current.',
    ],
  },
  {
    path: '/contact',
    title: 'Contact Buyntra',
    file: 'src/pages/Contact.jsx',
    type: 'help',
    reviewWhen: 'When support addresses or channels change. Its FAQs come from content/faqs.js.',
    reviewEveryDays: 180,
    contentUpdatedAt: '2026-10-13',
    openIssues: [
      'Says "remote-first, no single office" while Privacy and Terms name a registered office in Chhatrapati Sambhajinagar.',
      'The phone number 9075588610 appears only on the legal pages, not here.',
    ],
  },
  {
    path: '/faq',
    title: 'Frequently Asked Questions',
    file: 'src/content/faqs.js',
    type: 'help',
    reviewWhen: 'When checkout, cancellation, refunds, delivery, sign-up or shop registration change.',
    reviewEveryDays: 180,
    contentUpdatedAt: '2026-10-13',
    openIssues: [
      'Commission answer (5–10%, no monthly fees) conflicts with /sell (5/7/8/10% by category) and /terms (one-time onboarding fee, no commission). The code applies one platform-wide percentage (PLATFORM_COMMISSION_PERCENT).',
      '"Verification takes 24–48 hours" is a service promise; the code has no SLA and does not notify owners on approval.',
    ],
  },
  {
    path: '/sell',
    title: 'Sell on Buyntra',
    file: 'src/pages/SellOnBuyntra.jsx',
    type: 'marketing',
    reviewWhen: 'When pricing, onboarding steps or seller features change.',
    reviewEveryDays: 180,
    contentUpdatedAt: null,
    openIssues: [
      'Commission table (5/7/8/10% by category) does not match the FAQ, the Terms or the code, and its four groups do not cover all 23 shop categories.',
      '"Rates may vary for high-volume sellers" and "Cancel anytime": the code has no per-shop rate and no subscription to cancel.',
      '"Takes 5 minutes", "24–48 hr onboarding", "Dedicated support" are service promises to confirm.',
    ],
  },
  {
    path: '/shipping-returns',
    title: 'Shipping & Returns',
    file: 'src/pages/ShippingReturns.jsx',
    type: 'policy',
    reviewWhen: 'When delivery, pickup, cancellation or refund rules change.',
    reviewEveryDays: null,
    contentUpdatedAt: '2026-10-13',
    openIssues: [
      'Return reasons, non-returnable items and the 24-hour window are policy statements with no flow in the app. Confirm they are current policy.',
    ],
  },
  {
    path: '/privacy',
    title: 'Privacy Policy',
    file: 'src/pages/Privacy.jsx',
    type: 'legal',
    reviewWhen: 'When data collected, processors or DPDP obligations change. Legal sign-off required.',
    reviewEveryDays: null,
    contentUpdatedAt: '2026-10-04',
    openIssues: [],
  },
  {
    path: '/terms',
    title: 'Terms of Service',
    file: 'src/pages/TermsOfService.jsx',
    type: 'legal',
    reviewWhen: 'When fees, seller obligations or payment flows change. Legal sign-off required.',
    reviewEveryDays: null,
    contentUpdatedAt: '2026-10-04',
    openIssues: [
      'Sections 8 and 14 describe a one-time onboarding fee and no commission, which conflicts with /sell and /faq.',
      'Page heading says "Terms & Conditions" while the title and footer say "Terms of Service".',
    ],
  },
];

export const CONTENT_PAGE_BY_PATH = Object.fromEntries(CONTENT_PAGES.map((p) => [p.path, p]));

/** 'YYYY-MM-DD' as a local date (avoids the UTC shift of new Date('YYYY-MM-DD')). */
export const parseContentDate = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

export const REVIEW_STATUS_LABELS = {
  fresh: 'Fresh',
  review_due: 'Review due',
  needs_update: 'Needs update',
  not_reviewed: 'Not reviewed yet',
};

/**
 * Where a page stands, from its register entry and the admin's last review.
 * Age alone never makes a page "needs update" — only a reviewer can say that.
 *   needs_update  the last review found something wrong
 *   not_reviewed  no review recorded
 *   review_due    the copy changed after the last review, or a scheduled
 *                 re-check date has passed
 *   fresh         reviewed, unchanged since, nothing due
 */
export const reviewStatus = (page, review, now = new Date()) => {
  if (review?.status === 'needs_update') return 'needs_update';
  const reviewedAt = review?.lastReviewedAt ? new Date(review.lastReviewedAt) : null;
  if (!reviewedAt) return 'not_reviewed';
  // contentUpdatedAt is a day (local midnight), so a review any time on or
  // after the day the copy changed covers that change.
  const changedAt = parseContentDate(page.contentUpdatedAt);
  if (changedAt && reviewedAt < changedAt) return 'review_due';
  if (review.nextReviewAt && new Date(review.nextReviewAt) < now) return 'review_due';
  return 'fresh';
};

/** Default next scheduled check after a review, or null for event-driven pages. */
export const defaultNextReview = (page, from = new Date()) => {
  if (!page.reviewEveryDays) return null;
  const next = new Date(from);
  next.setDate(next.getDate() + page.reviewEveryDays);
  return next;
};
