/**
 * Server-rendered entry HTML for dynamic public pages (Vercel serverless function).
 *
 * vercel.json rewrites first loads of /shops/:id, /products/:id,
 * /services/:id, /locations/…, /products/c/…, /brands/…, /research/… and
 * /compare/… here, for every visitor. The response is the app's own built
 * index.html with that page's head tags, structured data and content filled
 * in (src/seo/prerender.js), so search engines, AI crawlers and link-preview
 * bots read the real page without running JavaScript, while people get the
 * normal app (it boots from this HTML exactly as from index.html).
 *
 * Missing or non-public items answer 404. If the API cannot be reached the
 * plain shell is served, so an outage never turns live pages into 404s.
 * Responses are cached briefly at Vercel's edge.
 */
import { buildPage, renderPage, UNAVAILABLE } from '../src/seo/prerender.js';

const API = (process.env.PREVIEW_API_URL || process.env.VITE_API_URL || 'https://shopnear-bd.kodeneurons.in/api/v1').replace(/\/+$/, '');
// The schema builders resolve uploaded image paths against this.
process.env.SCHEMA_API_URL = process.env.SCHEMA_API_URL || API;

const API_TIMEOUT_MS = 2500;
const SHELL_TTL_MS = 5 * 60 * 1000;
const CATALOG_TTL_MS = 10 * 60 * 1000;

const get = async (path) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(`${API}${path}`, { signal: controller.signal, headers: { Accept: 'application/json' } });
    return { status: res.status, data: res.ok ? (await res.json()).data : null };
  } catch {
    return { status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
};

// Which catalogue pages exist, so product breadcrumbs use the same clean URLs
// as the page (hooks/useCatalogPages.js). Kept per instance.
let catalogIndex = { at: 0, pathFor: null };
const catalogPath = async () => {
  if (catalogIndex.pathFor && Date.now() - catalogIndex.at < CATALOG_TTL_MS) return catalogIndex.pathFor;
  const res = await get('/seo/pages');
  const byKey = new Map((res.data?.pages || []).map((p) => [`${p.template}:${p.id}`, p.path]));
  const pathFor = (template, id) => (id ? byKey.get(`${template}:${String(id)}`) || null : null);
  if (res.status === 200) catalogIndex = { at: Date.now(), pathFor };
  return pathFor;
};

// The built index.html of this deployment, fetched from the site itself (the
// static file is served before any rewrite). Hashed asset names change with
// every deploy, so it is never baked in.
let shellCache = { at: 0, origin: null, html: null };
const loadShell = async (req) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = `${proto}://${host}`;
  if (shellCache.html && shellCache.origin === origin && Date.now() - shellCache.at < SHELL_TTL_MS) return shellCache.html;
  const headers = {};
  // Preview deployments behind Vercel Deployment Protection.
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  const res = await fetch(`${origin}/index.html`, { headers });
  if (!res.ok) throw new Error(`shell fetch failed: ${res.status}`);
  const html = await res.text();
  shellCache = { at: Date.now(), origin, html };
  return html;
};

const CACHE = {
  ok: 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400',
  missing: 'public, max-age=0, s-maxage=120',
  fallback: 'public, max-age=0, s-maxage=30',
};

export default async function handler(req, res) {
  // vercel.json passes the original path; accept only a plain site path.
  const raw = String(req.query?.path || '/');
  const path = /^\/[a-zA-Z0-9/_-]{0,300}$/.test(raw) ? raw.toLowerCase().replace(/\/+$/, '') || '/' : '/';
  // The visitor's own query string (minus our `path`), for the robots policy.
  const search = new URLSearchParams(
    Object.entries(req.query || {})
      .filter(([k]) => k !== 'path')
      .flatMap(([k, v]) => [].concat(v).map((x) => [k, String(x)]))
  ).toString();

  let shell;
  try {
    shell = await loadShell(req);
  } catch (err) {
    console.error('[page] could not load the app shell', err);
    // Without the shell there is no app to serve; ask the client to retry.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Retry-After', '5');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(503).send('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="5"><title>Buyntra</title><p>Loading Buyntra… If this page does not load, refresh it.</p>');
    return;
  }

  let page = null;
  try {
    page = await buildPage(path, get, { catalogPath, apiUrl: API });
  } catch (err) {
    console.error('[page] render failed', path, err);
    page = UNAVAILABLE;
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (!page || page === UNAVAILABLE) {
    res.setHeader('Cache-Control', CACHE.fallback);
    res.status(200).send(shell);
    return;
  }
  res.setHeader('Cache-Control', page.status === 200 ? CACHE.ok : CACHE.missing);
  res.status(page.status).send(renderPage(shell, page, path, search));
}
