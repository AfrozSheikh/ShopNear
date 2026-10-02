/**
 * The one place a page's server-rendered metadata is assembled (Next.js
 * Metadata API). Routes resolve what a page is about — title, description,
 * whether its data makes it indexable, its image — with the shared builders
 * in seo/config.js and seo/entityMeta.js; buildMetadata() turns that into
 * title, description, canonical, robots, Open Graph and Twitter tags. The
 * client <Seo> uses the same builders and rules, so the tags agree after the
 * app loads.
 *
 * Rules applied here, for every page:
 *  - title: brand-suffixed once (formatTitle); never empty, "undefined" or "null"
 *  - description: whitespace-normalised and clamped at a word boundary
 *  - canonical: only on indexable pages, always the clean production URL
 *  - robots: private areas noindex,nofollow; thin/filtered/staging pages noindex,follow
 *  - Open Graph / Twitter: the same title, description, URL and image
 */
import type { Metadata } from 'next';
import {
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  formatTitle as formatTitleJs,
  canonicalUrl as canonicalUrlJs,
  clampDescription as clampDescriptionJs,
  robotsFor as robotsForJs,
} from './config';

// Plain-JS helpers: TypeScript misreads their JSDoc as parameter types.
const formatTitle = formatTitleJs as (title?: string) => string;
const canonicalUrl = canonicalUrlJs as (path?: string) => string;
const clampDescription = clampDescriptionJs as (text: unknown, max?: number) => string;
const robotsFor = robotsForJs as (p: { pathname: string; search?: string; indexable: boolean }) => { index: boolean; follow: boolean };

export type MetaImage = { url: string; width?: number; height?: number; alt?: string };

export type PageMeta = {
  /** Page title without the brand (it is appended once). */
  title?: string;
  description?: string;
  /** The URL actually requested (robots for private areas, query rules). */
  pathname: string;
  search?: string;
  /** Canonical path when it differs from the requested one (e.g. a comparison's item order). */
  canonicalPath?: string;
  /** What the page's own data says: false for thin, missing, archived or not-public pages. */
  indexable: boolean;
  image?: MetaImage;
  type?: 'website' | 'article';
  article?: { publishedTime?: string; modifiedTime?: string };
};

// Never let a missing value become the literal text "undefined".
const text = (value: unknown, fallback: string) => {
  const s = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return s && !/^(undefined|null|\[object Object\])$/.test(s) ? s : fallback;
};

// Only absolute http(s) image URLs (no data:, javascript: or relative paths).
const safeImage = (image?: MetaImage): MetaImage | null => {
  if (!image?.url) return null;
  try {
    const u = new URL(image.url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? { ...image, url: u.toString() } : null;
  } catch {
    return null;
  }
};

export const buildMetadata = (page: PageMeta): Metadata => {
  const title = formatTitle(text(page.title, '') || undefined) || DEFAULT_TITLE;
  const description = clampDescription(text(page.description, DEFAULT_DESCRIPTION));
  const robots = robotsFor({ pathname: page.pathname, search: page.search, indexable: page.indexable });
  const url = canonicalUrl(page.canonicalPath || page.pathname);
  const ownImage = safeImage(page.image);
  const image = ownImage || { url: DEFAULT_IMAGE.url, width: DEFAULT_IMAGE.width, height: DEFAULT_IMAGE.height, alt: DEFAULT_IMAGE.alt };
  const imageAlt = text(image.alt, title);

  return {
    title: { absolute: title },
    description,
    // A noindexed page must not also declare itself canonical.
    alternates: robots.index ? { canonical: url } : undefined,
    robots: robots.index
      ? { index: true, follow: true, 'max-image-preview': 'large' }
      : { index: false, follow: robots.follow },
    openGraph: {
      siteName: SITE_NAME,
      type: page.type === 'article' ? 'article' : 'website',
      ...(page.type === 'article' && page.article ? page.article : {}),
      title,
      description,
      url,
      images: [{ ...image, alt: imageAlt }],
      locale: 'en_IN',
    },
    twitter: {
      // The brand image is square; listing photos are shown large.
      card: ownImage ? 'summary_large_image' : 'summary',
      title,
      description,
      images: [{ url: image.url, alt: imageAlt }],
    },
  };
};
