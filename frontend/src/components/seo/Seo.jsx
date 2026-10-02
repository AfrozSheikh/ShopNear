import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SITE_NAME,
  SITE_URL,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
  isIndexablePath,
  clampDescription,
  robotsFor,
} from '../../seo/config';
import { serializeJsonLd, staticPageSchema } from '../../seo/schema';
import { validateSchemaGraph } from '../../seo/schemaValidation.mjs';

const IS_DEV = process.env.NODE_ENV !== 'production';

const buildTags = ({ title, description, path, image, type = 'website', noindex, jsonLd }, routePath, search = '') => {
  const pathname = path || routePath;
  // Same decision as the server metadata (seo/config.js robotsFor): private
  // areas noindex,nofollow; thin, filtered or staging pages noindex,follow.
  const robots = robotsFor({ pathname: routePath, search, indexable: !(noindex ?? !isIndexablePath(pathname)) });
  const shouldNoindex = !robots.index;
  const fullTitle = formatTitle(title);
  const desc = clampDescription(description || DEFAULT_DESCRIPTION);
  const url = canonicalUrl(pathname);
  const img = image?.url ? image : DEFAULT_IMAGE;

  return {
    title: fullTitle,
    // A noindexed page must not also declare itself canonical.
    canonical: shouldNoindex ? null : url,
    // Structured data only on pages that may be indexed (seo/schema.js).
    jsonLd: shouldNoindex ? [] : [].concat(jsonLd || []).filter(Boolean),
    meta: [
      ['name', 'description', desc],
      ['name', 'robots', shouldNoindex ? `noindex, ${robots.follow ? 'follow' : 'nofollow'}` : 'index, follow, max-image-preview:large'],
      ['property', 'og:site_name', SITE_NAME],
      ['property', 'og:type', type],
      ['property', 'og:title', fullTitle],
      ['property', 'og:description', desc],
      ['property', 'og:url', url],
      ['property', 'og:image', img.url],
      ['property', 'og:image:width', img.width ? String(img.width) : null],
      ['property', 'og:image:height', img.height ? String(img.height) : null],
      ['property', 'og:image:alt', img.alt || fullTitle],
      ['property', 'og:locale', 'en_IN'],
      ['name', 'twitter:card', img === DEFAULT_IMAGE ? 'summary' : 'summary_large_image'],
      ['name', 'twitter:title', fullTitle],
      ['name', 'twitter:description', desc],
      ['name', 'twitter:image', img.url],
      ['name', 'twitter:image:alt', img.alt || fullTitle],
    ],
  };
};

// Writes the tags into <head>, reusing the tag the server rendered for each
// key (Next.js metadata) so every page ends up with exactly one title,
// description, robots, canonical and og/twitter tag of each kind. React 19
// hoists every <title>/<meta> it renders without de-duplicating them, which is
// why the head is managed here rather than by rendering tags.
const applyTags = (tags) => {
  const { head } = document;
  document.title = tags.title;

  const upsert = (selector, create, update) => {
    const found = head.querySelectorAll(selector);
    found.forEach((el, i) => { if (i > 0) el.remove(); });
    if (update == null) { found[0]?.remove(); return; }
    const el = found[0] || head.appendChild(create());
    update(el);
  };

  for (const [attr, key, content] of tags.meta) {
    upsert(
      `meta[${attr}="${key}"]`,
      () => { const el = document.createElement('meta'); el.setAttribute(attr, key); return el; },
      content == null ? null : (el) => el.setAttribute('content', content),
    );
  }

  upsert(
    'link[rel="canonical"]',
    () => { const el = document.createElement('link'); el.setAttribute('rel', 'canonical'); return el; },
    tags.canonical == null ? null : (el) => el.setAttribute('href', tags.canonical),
  );

  // Also the copy the server rendered into the page (<JsonLd>), so there is
  // only ever one graph.
  document.querySelectorAll('script[data-seo-jsonld]').forEach((el) => el.remove());
  for (const data of tags.jsonLd) {
    if (IS_DEV) {
      const issues = validateSchemaGraph(data, { siteUrl: SITE_URL, canonical: tags.canonical });
      if (issues.length) console.warn('[schema]', window.location.pathname, issues);
    }
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-seo-jsonld', '');
    el.textContent = serializeJsonLd(data);
    head.appendChild(el);
  }
};

// A page's own <Seo> owns the head while it is mounted; the app-level fallback
// instance fills in route defaults (noindex outside the public allowlist) only
// when no page has claimed it.
let pageOwners = 0;
let fallbackTags = null;

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Per-page head tags. Rendered once at the app root with `fallback` for route
 * defaults, then by any page that knows more about itself — the page's tags
 * win while it is mounted. Renders nothing itself.
 *
 * @param {boolean} [fallback]     App-level defaults; yields to any page-level <Seo>.
 * @param {string}  [title]        Page title; the brand is appended.
 * @param {string}  [description]
 * @param {string}  [path]         Canonical path; defaults to the current route.
 * @param {object}  [image]        { url, width, height, alt } — url must be absolute http(s).
 * @param {string}  [type]         og:type, e.g. "website", "product".
 * @param {boolean} [noindex]      Defaults to true for routes outside the public allowlist.
 * @param {object}  [jsonLd]       The page's structured data: one graph from seo/schema.js pageSchema().
 */
const Seo = ({ fallback = false, ...props }) => {
  const location = useLocation();
  const tags = buildTags(props, location.pathname, location.search);
  const key = JSON.stringify(tags);

  // Layout effects run child-first, so a page claims the head before the
  // fallback's (passive) effect checks whether anyone has.
  useIsomorphicLayoutEffect(() => {
    if (fallback) return undefined;
    pageOwners += 1;
    applyTags(tags);
    return () => {
      pageOwners -= 1;
      if (pageOwners === 0 && fallbackTags) applyTags(fallbackTags);
    };
  }, [key, fallback]);

  useEffect(() => {
    if (!fallback) return;
    fallbackTags = tags;
    if (pageOwners === 0) applyTags(tags);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, fallback]);

  return null;
};

/**
 * Tags for a page listed in STATIC_PAGES (the same text the server renders),
 * with the same structured data the server renders for it.
 */
export const StaticPageSeo = ({ path, ...rest }) => (
  <Seo path={path} {...STATIC_PAGES[path]} jsonLd={staticPageSchema(path)} {...rest} />
);

export default Seo;
