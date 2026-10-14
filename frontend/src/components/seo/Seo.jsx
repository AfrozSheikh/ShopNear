import React, { useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { buildPageGraph } from '../../seo/schema';
import { validateSchemaGraph } from '../../seo/schemaValidate';
import {
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
  robotsFor,
} from '../../seo/config';
import { clamp, cleanText } from '../../seo/metadata';

// Images in head tags must be fetchable by crawlers and link-preview bots:
// absolute https, and never a local development host in a production build.
const isShareableImage = (url) => {
  try {
    const u = new URL(url);
    if (!import.meta.env.PROD) return /^https?:$/.test(u.protocol);
    return u.protocol === 'https:' && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u.hostname);
  } catch {
    return false;
  }
};

// `<` is escaped so user-supplied text (a shop name, say) can never close the
// script element the JSON-LD lives in. (JSON-LD is parsed as JSON, never run as JS.)
const serializeJsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

// In development, report structured-data problems in the console.
const reportSchemaIssues = (graph, url) => {
  const issues = validateSchemaGraph(graph);
  if (issues.length) {
    console.warn(`[schema] ${url}\n${issues.map((i) => `  ${i.level}: ${i.node} — ${i.message}`).join('\n')}`);
  }
};

/**
 * Per-page head tags. Rendered once at the app root with defaults, then again
 * by any page that knows more about itself — Helmet lets the deepest instance
 * win per tag, so a page only passes what it wants to override.
 *
 * @param {string}  [title]        Page title; the brand is appended.
 * @param {string}  [description]
 * @param {string}  [path]         Canonical path; defaults to the current route.
 * @param {object}  [image]        { url, width, height, alt } — url must be absolute http(s).
 * @param {string}  [type]         og:type, e.g. "website", "product".
 * @param {boolean} [noindex]      Defaults to true for routes outside the public allowlist.
 * @param {object|object[]} [jsonLd] Page entities from seo/schema.js builders
 *   (Product, LocalBusiness, BreadcrumbList, ItemList…). Organization, WebSite
 *   and WebPage are added here, and everything is emitted as one @graph —
 *   only on indexable pages, since noindexed pages are never search results.
 * @param {string}  [pageType]     WebPage subtype (CollectionPage, AboutPage,
 *   ContactPage, FAQPage…); ItemPage is inferred for product/shop/service pages.
 * @param {object}  [pageSchema]   Extra WebPage properties, e.g. FAQPage mainEntity.
 * @param {boolean} [fallback]     The app-wide defaults instance. It emits no
 *   canonical: Helmet cannot remove a tag set by a shallower instance, so a page
 *   that later turns out to be noindex would keep a canonical it must not have.
 *   Every indexable page renders its own <Seo> with the canonical.
 */
const Seo = ({ title, description, path, image, type = 'website', noindex, jsonLd, pageType, pageSchema, fallback = false, publishedTime, modifiedTime }) => {
  const location = useLocation();
  const pathname = path || location.pathname;
  // One policy (seo/config.js robotsFor): private areas, non-landing routes and
  // filtered/search URLs can never be made indexable by a page — a page can
  // only add noindex.
  const robots = robotsFor(location.pathname, location.search, Boolean(noindex) || !robotsFor(pathname).index);
  const shouldNoindex = !robots.index;

  const fullTitle = formatTitle(cleanText(title));
  const desc = clamp(description || DEFAULT_DESCRIPTION);
  const url = canonicalUrl(pathname);
  const img = image?.url && isShareableImage(image.url) ? image : DEFAULT_IMAGE;

  const graph = useMemo(() => {
    if (shouldNoindex || fallback) return null;
    return buildPageGraph({
      path: pathname,
      pageType,
      title: fullTitle,
      description: desc,
      image: image?.url,
      extra: pageSchema,
      nodes: [].concat(jsonLd || []),
    });
  }, [shouldNoindex, fallback, pathname, pageType, fullTitle, desc, image?.url, pageSchema, jsonLd]);

  const json = graph ? serializeJsonLd(graph) : null;
  useEffect(() => {
    if (graph && import.meta.env.DEV) reportSchemaIssues(graph, url);
  }, [json]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta name="robots" content={robots.content} />
      {/* A noindexed page must not also declare itself canonical. */}
      {!shouldNoindex && !fallback && <link rel="canonical" href={url} />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img.url} />
      {img.width && <meta property="og:image:width" content={String(img.width)} />}
      {img.height && <meta property="og:image:height" content={String(img.height)} />}
      <meta property="og:image:alt" content={img.alt || fullTitle} />
      <meta property="og:locale" content="en_IN" />
      {type === 'article' && publishedTime && <meta property="article:published_time" content={new Date(publishedTime).toISOString()} />}
      {type === 'article' && modifiedTime && <meta property="article:modified_time" content={new Date(modifiedTime).toISOString()} />}

      <meta name="twitter:card" content={img === DEFAULT_IMAGE ? 'summary' : 'summary_large_image'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img.url} />
      <meta name="twitter:image:alt" content={img.alt || fullTitle} />

      {json && <script type="application/ld+json">{json}</script>}
    </Helmet>
  );
};

/** Tags for a page listed in STATIC_PAGES (the same text the build prerenders). */
// WebPage subtype per static page (anything else is a plain WebPage).
const STATIC_PAGE_TYPES = {
  '/about': 'AboutPage',
  '/contact': 'ContactPage',
  '/faq': 'FAQPage',
  '/shops': 'CollectionPage',
  '/products': 'CollectionPage',
  '/services': 'CollectionPage',
};

export const StaticPageSeo = ({ path, ...rest }) => (
  <Seo path={path} pageType={STATIC_PAGE_TYPES[path]} {...STATIC_PAGES[path]} {...rest} />
);

export default Seo;
