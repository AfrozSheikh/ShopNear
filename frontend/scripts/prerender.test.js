/**
 * npm run test:prerender — unit tests for the server-rendered entry HTML
 * (src/seo/prerender.js, served by api/page.js), against a fake API.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SCHEMA_API_URL = 'https://api.buyntra.in/api/v1';
const { buildPage, renderPage, UNAVAILABLE } = await import('../src/seo/prerender.js');
const { renderHeadTags } = await import('../src/seo/head.js');

const SHELL = `<!doctype html><html><head>${renderHeadTags({ title: 'Buyntra — Discover Local Shops, Products & Services Near You', description: 'Generic.' })}</head>`
  + '<body><div id="root"><div id="app-splash"></div><!--ssr-content--></div><script type="module" src="/assets/index-abc.js"></script></body></html>';

const SHOP_ID = 'a'.repeat(24);
const PRODUCT_ID = 'b'.repeat(24);
const shop = {
  _id: SHOP_ID, name: 'Fresh <Mart>', status: 'approved', isActive: true, businessCategory: 'grocery',
  description: 'Vegetables, dairy and staples. Open daily.', contactNumber: '+91 98765 43210',
  address: { street: '12 MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001' },
  location: { type: 'Point', coordinates: [73.85, 18.52] },
  businessHours: { monday: { open: '09:00', close: '21:00' }, sunday: { closed: true } },
  images: [{ url: '/media/shop.jpg' }],
};
const product = {
  _id: PRODUCT_ID, name: 'Basmati Rice 5kg', brand: 'India Gate', price: 650, isInStock: true,
  description: 'Aged long grain rice.', images: [{ url: '/media/rice.jpg' }], shopDetails: shop,
};

/** Fake API: path → { status, data }; anything else 404. */
const api = (routes) => async (path) => routes[path] || { status: 404, data: null };

test('shop page: head, JSON-LD, content and 200', async () => {
  const get = api({
    [`/shops/${SHOP_ID}`]: { status: 200, data: { shop } },
    [`/products/shop/${SHOP_ID}?limit=24`]: { status: 200, data: { products: [product] } },
  });
  const page = await buildPage(`/shops/${SHOP_ID}`, get);
  assert.equal(page.status, 200);
  const html = renderPage(SHELL, page, `/shops/${SHOP_ID}`);

  // Titles drop tag-like text (metadata.js cleanText); the content keeps it, escaped.
  assert.match(html, /<title>Fresh, Grocery \/ Kirana in Pune \| Buyntra<\/title>/);
  assert.match(html, new RegExp(`<link data-rh="true" rel="canonical" href="https://www.buyntra.in/shops/${SHOP_ID}" />`));
  assert.match(html, /name="robots" content="index, follow/);
  assert.equal((html.match(/<title>/g) || []).length, 1, 'the shell title is replaced, not duplicated');
  assert.ok(!html.includes('Generic.'));

  const ld = JSON.parse(html.match(/<script data-rh="true" type="application\/ld\+json">(.*?)<\/script>/)[1]);
  const types = ld['@graph'].map((n) => n['@type']);
  assert.ok(types.includes('GroceryStore') && types.includes('BreadcrumbList') && types.includes('ItemPage'));
  assert.ok(!html.includes('<Mart>'), 'names are escaped everywhere, including JSON-LD');

  assert.match(html, /<main id="ssr-content"><nav aria-label="Breadcrumb">/);
  assert.match(html, /<h1>Fresh &lt;Mart&gt;<\/h1>/);
  assert.match(html, new RegExp(`<a href="/products/${PRODUCT_ID}">Basmati Rice 5kg</a> — ₹650`));
  assert.match(html, /Monday 09:00–21:00; Sunday closed/);
  assert.match(html, /<script type="module" src="\/assets\/index-abc.js">/, 'the app still boots');
});

test('product page: offer data and link back to the shop', async () => {
  const get = api({ [`/products/${PRODUCT_ID}`]: { status: 200, data: { product } } });
  const page = await buildPage(`/products/${PRODUCT_ID}`, get);
  const html = renderPage(SHELL, page, `/products/${PRODUCT_ID}`);
  assert.match(html, /property="og:type" content="product"/);
  assert.match(html, /"@type":"Offer".*"price":"650.00"/);
  assert.match(html, /<dt>Availability<\/dt><dd>In stock<\/dd>/);
  assert.match(html, new RegExp(`<a href="/shops/${SHOP_ID}">Fresh &lt;Mart&gt;</a>`));
});

test('missing or non-public items answer 404 with noindex and no canonical', async () => {
  const gone = await buildPage(`/products/${PRODUCT_ID}`, api({}));
  assert.equal(gone.status, 404);
  const html = renderPage(SHELL, gone, `/products/${PRODUCT_ID}`);
  assert.match(html, /content="noindex, follow"/);
  assert.ok(!html.includes('rel="canonical"'));
  assert.ok(!html.includes('application/ld+json'));

  const pending = await buildPage(`/shops/${SHOP_ID}`, api({ [`/shops/${SHOP_ID}`]: { status: 200, data: { shop: { ...shop, status: 'pending' } } } }));
  assert.equal(pending.status, 404);
});

test('an API outage serves the plain shell, never a 404', async () => {
  const down = async () => ({ status: 0, data: null });
  assert.equal(await buildPage(`/shops/${SHOP_ID}`, down), UNAVAILABLE);
  const error = async () => ({ status: 503, data: null });
  assert.equal(await buildPage(`/products/${PRODUCT_ID}`, error), UNAVAILABLE);
});

test('filtered URLs stay noindex; tracking parameters do not', async () => {
  const get = api({ [`/shops/${SHOP_ID}`]: { status: 200, data: { shop } } });
  const page = await buildPage(`/shops/${SHOP_ID}`, get);
  assert.match(renderPage(SHELL, page, `/shops/${SHOP_ID}`, 'tab=reviews'), /content="noindex, follow"/);
  assert.match(renderPage(SHELL, page, `/shops/${SHOP_ID}`, 'utm_source=whatsapp'), /rel="canonical"/);
});

test('routes this module does not render return null', async () => {
  assert.equal(await buildPage('/products/search', api({})), null);
  assert.equal(await buildPage('/shops', api({})), null);
});
