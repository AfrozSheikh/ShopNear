/**
 * Head tags as an HTML string, for HTML that is built outside React: the
 * build-time shell (scripts/vite-plugin-seo.js) and the server-rendered pages
 * (api/page.js via seo/prerender.js). Same tags, in the same order, as the
 * <Seo> component, so what a crawler reads before JavaScript runs is what the
 * page itself sets afterwards.
 *
 * Every tag is marked data-rh="true" so react-helmet-async adopts and replaces
 * it instead of leaving a duplicate beside its own. The block sits between
 * HEAD_START and HEAD_END markers so later steps can swap it out.
 *
 * This file must stay importable outside Vite (no React, no browser APIs).
 */
import { SITE_NAME, DEFAULT_IMAGE, formatTitle, canonicalUrl } from './config.js';

export const HEAD_START = '<!--seo:start-->';
export const HEAD_END = '<!--seo:end-->';

export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// `<` is escaped so text from the data (a shop name, say) can never close the
// script element. Same as Seo.jsx.
export const serializeJsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

/**
 * @param {object}  page
 * @param {string}  page.title        Full or bare title; the brand is added by formatTitle.
 * @param {string}  page.description
 * @param {string}  [page.path]       Canonical path. Omit for the shared shell, which
 *                                    must not claim any URL as its own.
 * @param {string}  [page.robots]     robots content; defaults to indexable.
 * @param {string}  [page.type]       og:type
 * @param {object}  [page.image]      { url, width?, height?, alt? } absolute https
 * @param {object}  [page.jsonLd]     a complete JSON-LD document (@context + @graph)
 * @param {string}  [page.publishedTime] / [page.modifiedTime]  for articles
 */
export const renderHeadTags = ({
  title, description, path, robots = 'index, follow, max-image-preview:large', type = 'website',
  image, jsonLd, publishedTime, modifiedTime,
}) => {
  const fullTitle = escapeHtml(formatTitle(title));
  const desc = escapeHtml(description);
  const indexable = !/noindex/.test(robots);
  const url = path ? escapeHtml(canonicalUrl(path)) : null;
  const img = image?.url ? image : DEFAULT_IMAGE;
  const alt = escapeHtml(img.alt || formatTitle(title));
  const iso = (d) => { try { return new Date(d).toISOString(); } catch { return null; } };
  const rh = 'data-rh="true"';

  return [
    HEAD_START,
    `<title>${fullTitle}</title>`,
    `<meta ${rh} name="description" content="${desc}" />`,
    `<meta ${rh} name="robots" content="${escapeHtml(robots)}" />`,
    // A noindexed page must not also declare itself canonical.
    url && indexable && `<link ${rh} rel="canonical" href="${url}" />`,
    `<meta ${rh} property="og:site_name" content="${SITE_NAME}" />`,
    `<meta ${rh} property="og:type" content="${escapeHtml(type)}" />`,
    `<meta ${rh} property="og:title" content="${fullTitle}" />`,
    `<meta ${rh} property="og:description" content="${desc}" />`,
    url && `<meta ${rh} property="og:url" content="${url}" />`,
    `<meta ${rh} property="og:image" content="${escapeHtml(img.url)}" />`,
    img.width && `<meta ${rh} property="og:image:width" content="${img.width}" />`,
    img.height && `<meta ${rh} property="og:image:height" content="${img.height}" />`,
    `<meta ${rh} property="og:image:alt" content="${alt}" />`,
    `<meta ${rh} property="og:locale" content="en_IN" />`,
    type === 'article' && publishedTime && iso(publishedTime) && `<meta ${rh} property="article:published_time" content="${iso(publishedTime)}" />`,
    type === 'article' && modifiedTime && iso(modifiedTime) && `<meta ${rh} property="article:modified_time" content="${iso(modifiedTime)}" />`,
    `<meta ${rh} name="twitter:card" content="${img === DEFAULT_IMAGE ? 'summary' : 'summary_large_image'}" />`,
    `<meta ${rh} name="twitter:title" content="${fullTitle}" />`,
    `<meta ${rh} name="twitter:description" content="${desc}" />`,
    `<meta ${rh} name="twitter:image" content="${escapeHtml(img.url)}" />`,
    `<meta ${rh} name="twitter:image:alt" content="${alt}" />`,
    jsonLd && `<script ${rh} type="application/ld+json">${serializeJsonLd(jsonLd)}</script>`,
    HEAD_END,
  ]
    .filter(Boolean)
    .join('\n    ');
};

/** Swaps the marked head block in a built HTML file for `tags`. */
export const replaceHead = (html, tags) => {
  const start = html.indexOf(HEAD_START);
  const end = html.indexOf(HEAD_END);
  if (start === -1 || end === -1) throw new Error('seo head markers not found in the HTML shell');
  return html.slice(0, start) + tags + html.slice(end + HEAD_END.length);
};
