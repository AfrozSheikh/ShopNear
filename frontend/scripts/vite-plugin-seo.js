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
 *  3. Dynamic pages (shops, products, services, locations, catalogue, research)
 *     are served by api/page.js, which fills the same marked head block of
 *     this shell per request (see src/seo/prerender.js).
 *
 * The tags come from src/seo/head.js, shared with api/page.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION, STATIC_PAGES, STATIC_PAGE_TYPES, formatTitle } from '../src/seo/config.js';
import { buildPageGraph } from '../src/seo/schema.js';
import { renderHeadTags, replaceHead } from '../src/seo/head.js';

const PLACEHOLDER = '<!--seo-head-->';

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
          renderHeadTags({ title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION })
      );
    },

    closeBundle() {
      const shellPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(shellPath)) return; // dev server or failed build
      const shell = fs.readFileSync(shellPath, 'utf8');

      for (const [pathname, meta] of Object.entries(STATIC_PAGES)) {
        if (pathname === '/') continue; // served by the shell itself
        // The same @graph <StaticPageSeo> emits. The FAQ page's questions are
        // added by the page itself, so before JavaScript it is a plain WebPage
        // (an FAQPage with no questions is invalid).
        const jsonLd = buildPageGraph({
          path: pathname,
          pageType: pathname === '/faq' ? undefined : STATIC_PAGE_TYPES[pathname],
          title: formatTitle(meta.title),
          description: meta.description,
        });
        const html = replaceHead(shell, renderHeadTags({ ...meta, path: pathname, jsonLd }));
        const target = path.join(outDir, pathname.replace(/^\//, ''), 'index.html');
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, html);
      }
    },
  };
}
