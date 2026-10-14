/**
 * npm run test:metadata — unit tests for the page metadata builders
 * (src/seo/metadata.js) and the robots/title policy (src/seo/config.js).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SCHEMA_API_URL = 'https://api.buyntra.in/api/v1';
const { formatTitle, robotsFor, canonicalUrl } = await import('../src/seo/config.js');
const M = await import('../src/seo/metadata.js');

const shop = { _id: 's'.repeat(24), name: 'Fresh Mart', businessCategory: 'grocery', address: { city: 'Pune' }, description: 'Vegetables, dairy and staples. Open daily.', isDeliveryAvailable: true, images: ['/media/shop.jpg'] };
const product = { _id: 'p'.repeat(24), name: 'Basmati Rice 5kg', brand: 'India Gate', price: 650, description: 'Aged long grain rice. Ideal for biryani.', meta: { catalogSubcategoryName: 'Rice' }, images: [{ url: '/media/rice.jpg' }] };

test('text cleaning: no tags, control characters or "undefined"', () => {
  assert.equal(M.cleanText('Fresh <b>Mart</b>\n undefined [object Object]'), 'Fresh Mart');
  assert.equal(M.cleanText(null), '');
  assert.equal(M.cleanText({ a: 1 }), '');
  assert.equal(M.clamp('word '.repeat(60), 50).length <= 50, true);
  assert.ok(M.clamp('word '.repeat(60), 50).endsWith('…'));
});

test('titles: brand appended only when it fits', () => {
  assert.equal(formatTitle('Fresh Mart in Pune'), 'Fresh Mart in Pune | Buyntra');
  const long = 'A'.repeat(55);
  assert.equal(formatTitle(long), long);
  assert.equal(formatTitle('About Buyntra'), 'About Buyntra');
  assert.match(formatTitle(''), /^Buyntra — /);
});

test('product: name, brand, category, shop, city and the real price', () => {
  const m = M.productMeta({ product, shop });
  assert.equal(m.title, 'Basmati Rice 5kg at Fresh Mart');
  assert.equal(m.description, 'Basmati Rice 5kg by India Gate (Rice) from Fresh Mart in Pune on Buyntra. Listed at ₹650. Aged long grain rice.');
  assert.equal(m.path, `/products/${product._id}`);
  assert.equal(m.type, 'product');
  assert.equal(m.image.url, 'https://api.buyntra.in/media/rice.jpg');
  assert.equal(m.noindex, false);
  assert.ok(m.description.length <= 160);
});

test('product with differently priced variants says "from" the lowest active price', () => {
  const p = { ...product, variantCombinations: [{ price: 900 }, { price: 600 }, { price: 100, isActive: false }] };
  assert.match(M.productMeta({ product: p, shop }).description, /Listed from ₹600\./);
});

test('product: no invented facts, and a thin product still gets factual text', () => {
  const bare = { _id: product._id, name: 'Rice 1', price: 0 };
  const m = M.productMeta({ product: bare, shop: null, indexable: false });
  assert.equal(m.title, 'Rice 1');
  assert.equal(m.description, 'Rice 1 on Buyntra.');
  assert.equal(m.noindex, true);
  assert.doesNotMatch(JSON.stringify(m), /undefined|null|rating|review|delivery in/i);
});

test('reviewed AI metadata is used only if it names the entity and fits', () => {
  const good = { content: { metadata: { seoTitle: 'India Gate Basmati Rice 5kg in Pune', metaDescription: 'Basmati Rice 5kg by India Gate at Fresh Mart, Pune. Aged long grain rice listed on Buyntra.' } } };
  const m = M.productMeta({ product, shop, ai: good });
  assert.equal(m.title, 'India Gate Basmati Rice 5kg in Pune');
  assert.equal(m.description, good.content.metadata.metaDescription);
  const offTopic = { content: { metadata: { seoTitle: 'Premium rice for every kitchen', metaDescription: good.content.metadata.metaDescription } } };
  assert.equal(M.productMeta({ product, shop, ai: offTopic }).title, 'Basmati Rice 5kg at Fresh Mart', 'a title that does not name the product falls back');
  const named = { content: { metadata: { seoTitle: 'Basmati Rice 5kg from a Pune grocer', metaDescription: 'short' } } };
  const m2 = M.productMeta({ product, shop, ai: named });
  assert.equal(m2.title, 'Basmati Rice 5kg from a Pune grocer');
  assert.match(m2.description, /^Basmati Rice 5kg by India Gate/, 'too-short AI description falls back');
});

test('shop and service', () => {
  const s = M.shopMeta({ shop });
  assert.equal(s.title, 'Fresh Mart, Grocery / Kirana in Pune');
  assert.match(s.description, /^Fresh Mart is a grocery \/ kirana shop in Pune on Buyntra\. Vegetables, dairy and staples\./);
  const v = M.serviceMeta({ service: { _id: 'v'.repeat(24), name: 'Haircut', durationMinutes: 45, description: 'Cut and style.' }, shop: { name: 'Shine Salon' }, city: 'Pune', price: 400, categoryName: 'Salon' });
  assert.equal(v.title, 'Haircut at Shine Salon');
  assert.equal(v.description, 'Book Haircut (salon) with Shine Salon in Pune on Buyntra. ₹400, 45 min. Cut and style.');
});

test('catalogue, city and city + category pages', () => {
  const page = { name: 'Mobiles', path: '/products/c/electronics/mobiles', parent: { name: 'Electronics' }, counts: { products: 42, shops: 5 }, priceRange: { min: 7999, max: 54999 }, cities: [{ name: 'Pune' }, { name: 'Mumbai' }], indexable: true };
  const c = M.catalogMeta({ page, kind: 'catalogSubcategory' });
  assert.equal(c.title, 'Mobiles (Electronics) – Local Shops & Prices');
  assert.equal(c.description, '42 products from 5 shops in 2 cities (Pune, Mumbai) on Buyntra. Listed prices ₹7,999 – ₹54,999. See stock, compare shops and order or pick up locally.');
  assert.equal(M.catalogMeta({ page: { ...page, indexable: false }, kind: 'catalogSubcategory' }).noindex, true);

  const city = { state: { name: 'Maharashtra', path: '/locations/maharashtra' }, city: { name: 'Pune', path: '/locations/maharashtra/pune', indexable: true }, counts: { shops: 12, products: 40, services: 3 }, categories: [{ value: 'grocery' }, { value: 'salon' }] };
  const cm = M.cityMeta({ data: city });
  assert.equal(cm.title, 'Shops & Services in Pune, Maharashtra');
  assert.match(cm.description, /12 shops, 40 products and 3 services/);
  const cat = M.cityMeta({ data: { ...city, category: { value: 'grocery', slug: 'grocery', shopCount: 3 }, indexable: true } });
  assert.equal(cat.path, '/locations/maharashtra/pune/grocery');
  assert.match(cat.title, /^Grocery \/ Kirana Shops in Pune/);
  assert.notEqual(cat.description, cm.description);
});

test('research: data period always stated; publication date kept separate', () => {
  const report = { title: 'Product demand from orders in Pune, Q3 2026', summary: 'x '.repeat(120), path: '/research/demand', indexable: true, datePublished: '2027-01-10T00:00:00Z', dateModified: '2027-01-12T00:00:00Z' };
  const m = M.researchMeta({ report, snapshot: { period: { label: 'July 2026 – September 2026' } } });
  assert.ok(m.description.endsWith('Data: July 2026 – September 2026.'));
  assert.ok(m.description.length <= 160);
  assert.equal(m.type, 'article');
  assert.equal(m.publishedTime, '2027-01-10T00:00:00Z');
  assert.doesNotMatch(m.title, /2027/);
});

test('comparison: factual, never indexed, no winner', () => {
  const m = M.comparisonMeta({ names: ['Rice A', 'Rice B'], aspects: ['price', 'shop'], path: '/compare/products/a-vs-b' });
  assert.equal(m.title, 'Rice A vs Rice B: comparison');
  assert.equal(m.noindex, true);
  assert.doesNotMatch(m.description, /best|winner|#1/i);
});

test('robots policy', () => {
  assert.equal(robotsFor('/products/abc').content, 'index, follow, max-image-preview:large');
  assert.equal(robotsFor('/admin/ai-content').content, 'noindex, nofollow');
  assert.equal(robotsFor('/checkout').content, 'noindex, nofollow');
  assert.equal(robotsFor('/delivery/3f9c2a7b').content, 'noindex, nofollow', 'token delivery links are private');
  assert.equal(robotsFor('/delivery-dashboard').content, 'noindex, nofollow');
  assert.equal(robotsFor('/login').content, 'noindex, follow');
  assert.equal(robotsFor('/search', '?q=rice').content, 'noindex, follow');
  assert.equal(robotsFor('/products', '?categoryId=1&sortBy=price').reason, 'query parameters: categoryId, sortBy');
  assert.equal(robotsFor('/shops', '?utm_source=reddit&gclid=x').index, true, 'tracking parameters are ignored');
  assert.equal(robotsFor('/shops/abc', '', true).index, false, 'a page can add noindex');
  assert.equal(robotsFor('/cart', '', false).index, false, 'a page cannot make a private path indexable');
  assert.equal(canonicalUrl('/shops/abc/?utm_source=x'), 'https://www.buyntra.in/shops/abc');
});
