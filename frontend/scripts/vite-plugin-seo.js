/**
 * Build-time head tags for a client-rendered app.
 *
 * Google renders JavaScript, but link-preview bots (WhatsApp, Facebook, X,
 * LinkedIn) and some other crawlers do not — they only see the HTML file. So:
 *
 *  1. index.html's <!--seo-head--> placeholder is filled with site defaults.
 *     That file is also Vercel's fallback for every client-side route, so it
 *     carries no canonical/og:url: a shop page served from it must not claim to
 *     be the home page. The <Seo> component adds the right canonical at runtime.
 *
 *  2. After the build, each static public page in STATIC_PAGES gets its own
 *     copy (dist/about/index.html, ...) with that page's title, description and
 *     canonical. Vercel serves these files before its SPA rewrite applies. The
 *     app boots from them exactly as it does from index.html.
 *
 * Tags are marked data-rh="true" so react-helmet-async adopts and replaces them
 * rather than leaving duplicates beside its own.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_IMAGE,
  STATIC_PAGES,
  formatTitle,
  canonicalUrl,
} from '../src/seo/config.js';

const PLACEHOLDER = '<!--seo-head-->';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const renderHead = ({ title, description, pathname }) => {
  const fullTitle = escapeHtml(title === DEFAULT_TITLE ? title : formatTitle(title));
  const desc = escapeHtml(description);
  const url = pathname ? escapeHtml(canonicalUrl(pathname)) : null;
  const rh = 'data-rh="true"';

  return [
    `<title>${fullTitle}</title>`,
    `<meta ${rh} name="description" content="${desc}" />`,
    `<meta ${rh} name="robots" content="index, follow, max-image-preview:large" />`,
    url && `<link ${rh} rel="canonical" href="${url}" />`,
    `<meta ${rh} property="og:site_name" content="${SITE_NAME}" />`,
    `<meta ${rh} property="og:type" content="website" />`,
    `<meta ${rh} property="og:title" content="${fullTitle}" />`,
    `<meta ${rh} property="og:description" content="${desc}" />`,
    url && `<meta ${rh} property="og:url" content="${url}" />`,
    `<meta ${rh} property="og:image" content="${DEFAULT_IMAGE.url}" />`,
    `<meta ${rh} property="og:image:width" content="${DEFAULT_IMAGE.width}" />`,
    `<meta ${rh} property="og:image:height" content="${DEFAULT_IMAGE.height}" />`,
    `<meta ${rh} property="og:image:alt" content="${escapeHtml(DEFAULT_IMAGE.alt)}" />`,
    `<meta ${rh} property="og:locale" content="en_IN" />`,
    `<meta ${rh} name="twitter:card" content="summary" />`,
    `<meta ${rh} name="twitter:title" content="${fullTitle}" />`,
    `<meta ${rh} name="twitter:description" content="${desc}" />`,
    `<meta ${rh} name="twitter:image" content="${DEFAULT_IMAGE.url}" />`,
    `<meta ${rh} name="twitter:image:alt" content="${escapeHtml(DEFAULT_IMAGE.alt)}" />`,
  ]
    .filter(Boolean)
    .join('\n    ');
};

const apiPreconnect = (apiUrl) => {
  try {
    const { origin } = new URL(apiUrl);
    // Two connections: API calls are CORS requests, while <img> loads of the
    // uploaded photos (/media on the same host) are not, and browsers keep the
    // two in separate pools.
    return `<link rel="preconnect" href="${origin}" crossorigin />\n    <link rel="preconnect" href="${origin}" />\n    `;
  } catch {
    return ''; // relative or unset (local dev through the Vite proxy)
  }
};

export default function seoPlugin({ apiUrl } = {}) {
  let outDir = 'dist';

  return {
    name: 'buyntra-seo',

    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },

    transformIndexHtml(html) {
      return html.replace(
        PLACEHOLDER,
        apiPreconnect(apiUrl) +
          renderHead({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, pathname: null })
      );
    },

    closeBundle() {
      const shellPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(shellPath)) return; // dev server or failed build
      const shell = fs.readFileSync(shellPath, 'utf8');
      const headStart = shell.indexOf('<title>');
      const headEnd = shell.lastIndexOf('<meta data-rh="true" name="twitter:image:alt"');
      if (headStart === -1 || headEnd === -1) {
        throw new Error('[buyntra-seo] could not find the generated head block in dist/index.html');
      }
      const tagEnd = shell.indexOf('/>', headEnd) + 2;

      for (const [pathname, meta] of Object.entries(STATIC_PAGES)) {
        if (pathname === '/') continue; // served by the shell itself
        const html =
          shell.slice(0, headStart) +
          renderHead({ ...meta, pathname }) +
          shell.slice(tagEnd);
        const target = path.join(outDir, pathname.replace(/^\//, ''), 'index.html');
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, html);
      }
    },
  };
}
