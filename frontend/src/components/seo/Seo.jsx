import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import {
  SITE_NAME,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
  isIndexablePath,
} from '../../seo/config';

// Keeps descriptions inside the length search engines display, cutting at a
// word boundary rather than mid-word.
const clampDescription = (text, max = 160) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')) || cut}…`;
};

// `<` is escaped so user-supplied text (a shop name, say) can never close the
// script element the JSON-LD lives in.
const serializeJsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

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
 * @param {object|object[]} [jsonLd] Structured data.
 */
const Seo = ({ title, description, path, image, type = 'website', noindex, jsonLd }) => {
  const location = useLocation();
  const pathname = path || location.pathname;
  const shouldNoindex = noindex ?? !isIndexablePath(pathname);

  const fullTitle = formatTitle(title);
  const desc = clampDescription(description || DEFAULT_DESCRIPTION);
  const url = canonicalUrl(pathname);
  const img = image?.url ? image : DEFAULT_IMAGE;
  const schemas = [].concat(jsonLd || []).filter(Boolean);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta name="robots" content={shouldNoindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'} />
      {/* A noindexed page must not also declare itself canonical. */}
      {!shouldNoindex && <link rel="canonical" href={url} />}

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

      <meta name="twitter:card" content={img === DEFAULT_IMAGE ? 'summary' : 'summary_large_image'} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img.url} />
      <meta name="twitter:image:alt" content={img.alt || fullTitle} />

      {schemas.map((schema, i) => (
        <script key={i} type="application/ld+json">{serializeJsonLd(schema)}</script>
      ))}
    </Helmet>
  );
};

/** Tags for a page listed in STATIC_PAGES (the same text the build prerenders). */
export const StaticPageSeo = ({ path, ...rest }) => (
  <Seo path={path} {...STATIC_PAGES[path]} {...rest} />
);

export default Seo;
