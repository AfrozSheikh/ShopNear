/**
 * npm run test:schema — unit tests for the structured-data builders and the
 * validator (src/seo/schema.js, src/seo/schemaValidate.js). Node's built-in
 * test runner; no browser or API needed.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.SCHEMA_API_URL = 'https://api.buyntra.in/api/v1';
const {
  buildPageGraph, breadcrumbSchema, itemListSchema, localBusinessSchema, productSchema,
  serviceSchema, faqQuestions, gtinProperty, openingHours, absoluteImageUrl, businessType, researchSchemas,
} = await import('../src/seo/schema.js');
const { validateSchemaGraph } = await import('../src/seo/schemaValidate.js');

const SITE = 'https://www.buyntra.in';
const shop = {
  _id: '6ab7ed48d6ccffdde9c7fcc2',
  name: '  Fresh   Mart ',
  businessCategory: 'grocery',
  contactNumber: '9876543210',
  address: { street: '12 MG Road', city: 'Pune', state: 'Maharashtra', pincode: '411001', country: 'India' },
  location: { type: 'Point', coordinates: [73.85, 18.52] },
  businessHours: {
    monday: { open: '09:00', close: '21:00' },
    tuesday: { open: '09:00', close: '21:00' },
    wednesday: { closed: true },
    thursday: { open: '9am', close: '9pm' },
    sunday: { open: '10:00', close: '14:00' },
  },
  rating: { average: 4.8, count: 12 },
  images: ['/media/a.jpg', 'data:image/png;base64,xx'],
};
const product = {
  _id: '6ab7ed48d6ccffdde9c7fccc',
  name: 'Basmati Rice 5kg',
  description: 'Long grain rice.',
  price: 650,
  isInStock: true,
  brand: 'India Gate',
  barcode: '4006381333931',
  images: [{ url: '/media/rice.jpg' }],
  rating: { average: 5, count: 3 },
};
const nodes = (graph) => graph['@graph'];
const byType = (graph, type) => nodes(graph).find((n) => n['@type'] === type);
const errors = (graph) => validateSchemaGraph(graph).filter((i) => i.level === 'error');

test('product page graph links WebPage, Product, seller and breadcrumb by @id', () => {
  const path = `/products/${product._id}`;
  const graph = buildPageGraph({
    path, title: 'Basmati Rice | Buyntra', description: 'Long grain rice.',
    nodes: [productSchema(product, shop), breadcrumbSchema([{ name: 'Home', to: '/' }, { name: 'Products', to: '/products' }, { name: product.name }], path)],
  });
  const page = byType(graph, 'ItemPage');
  const item = byType(graph, 'Product');
  assert.equal(graph['@context'], 'https://schema.org');
  assert.equal(page.mainEntity['@id'], `${SITE}${path}#product`);
  assert.equal(page.breadcrumb['@id'], `${SITE}${path}#breadcrumb`);
  assert.equal(item.offers.seller['@id'], `${SITE}/shops/${shop._id}#business`);
  assert.equal(item.offers.seller['@type'], 'GroceryStore');
  assert.equal(item.offers.price, '650.00');
  assert.equal(item.offers.priceCurrency, 'INR');
  assert.equal(item.brand.name, 'India Gate');
  assert.equal(item.gtin13, '4006381333931');
  assert.deepEqual(item.image, ['https://api.buyntra.in/media/rice.jpg']);
  assert.deepEqual(errors(graph), []);
});

test('no ratings or reviews are emitted, even when the data has them', () => {
  const json = JSON.stringify([productSchema(product, shop), localBusinessSchema(shop)]);
  assert.ok(!json.includes('aggregateRating'));
  assert.ok(!json.includes('"review'));
});

test('differently priced variants become an AggregateOffer with the visible range', () => {
  const p = { ...product, variantCombinations: [
    { price: 120, isActive: true, availableQuantity: 0 },
    { price: 90, isActive: true, availableQuantity: 4 },
    { price: 10, isActive: false },
  ] };
  const offers = productSchema(p, shop).offers;
  assert.equal(offers['@type'], 'AggregateOffer');
  assert.equal(offers.lowPrice, '90.00');
  assert.equal(offers.highPrice, '120.00');
  assert.equal(offers.offerCount, 2);
});

test('same-priced variants stay a single Offer; a missing price means no offer', () => {
  const same = productSchema({ ...product, variantCombinations: [{ price: 99 }, { price: 99 }] }, shop);
  assert.equal(same.offers['@type'], 'Offer');
  assert.equal(same.offers.price, '99.00');
  assert.equal(productSchema({ ...product, price: 0 }, shop).offers, undefined);
});

test('out-of-stock products say so', () => {
  assert.equal(productSchema({ ...product, isInStock: false }, shop).offers.availability, 'https://schema.org/OutOfStock');
});

test('GTIN only for valid GS1 check digits', () => {
  assert.deepEqual(gtinProperty('4006381333931'), { gtin13: '4006381333931' });
  assert.equal(gtinProperty('4006381333932'), undefined);
  assert.equal(gtinProperty('ABC123'), undefined);
  assert.deepEqual(gtinProperty('96385074'), { gtin8: '96385074' });
});

test('local business: address, geo, grouped hours; bad hours and data-URI images left out', () => {
  const b = localBusinessSchema(shop);
  assert.equal(b['@type'], 'GroceryStore');
  assert.equal(b.name, 'Fresh Mart');
  assert.equal(b.address.postalCode, '411001');
  assert.equal(b.address.addressCountry, 'IN');
  assert.deepEqual(b.geo, { '@type': 'GeoCoordinates', latitude: 18.52, longitude: 73.85 });
  assert.deepEqual(b.image, ['https://api.buyntra.in/media/a.jpg']);
  assert.equal(b.openingHoursSpecification.length, 2);
  assert.deepEqual(b.openingHoursSpecification[0].dayOfWeek, ['https://schema.org/Monday', 'https://schema.org/Tuesday']);
  assert.equal(b.openingHoursSpecification[1].dayOfWeek, 'https://schema.org/Sunday');
});

test('business type falls back to Store / LocalBusiness', () => {
  assert.equal(businessType({ businessCategory: 'salon' }), 'BeautySalon');
  assert.equal(businessType({ businessCategory: 'other', businessType: 'service_center' }), 'LocalBusiness');
  assert.equal(businessType({ businessCategory: 'other' }), 'Store');
  assert.equal(openingHours({}), undefined);
});

test('service: shop provider, or a named person; price from what the page shows', () => {
  const s = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', name: 'Haircut', description: 'Cut.' };
  const withShop = serviceSchema(s, { price: 400, shop: { ...shop, businessCategory: 'salon' }, city: 'Pune' });
  assert.equal(withShop.provider['@type'], 'BeautySalon');
  assert.equal(withShop.offers.price, '400.00');
  assert.equal(withShop.areaServed.name, 'Pune');
  const independent = serviceSchema(s, { price: 0, providerName: 'Asha K' });
  assert.deepEqual(independent.provider, { '@type': 'Person', name: 'Asha K' });
  assert.equal(independent.offers, undefined);
});

test('breadcrumbs: canonical URLs, filtered links dropped, null when too short', () => {
  const b = breadcrumbSchema([
    { name: 'Home', to: '/' }, { name: 'Shops', to: '/shops?category=grocery' }, { name: 'Fresh Mart' },
  ], '/shops/x/');
  assert.deepEqual(b.itemListElement.map((i) => i.item), [`${SITE}/`, `${SITE}/shops/x`]);
  assert.deepEqual(b.itemListElement.map((i) => i.position), [1, 2]);
  assert.equal(breadcrumbSchema([{ name: 'Home', to: '/' }]), null);
  assert.equal(breadcrumbSchema([]), null);
});

test('item lists: stable @id per list, empty list is null', () => {
  const l = itemListSchema('Shops', [{ name: 'A', path: '/shops/a' }, { name: '' }], '/locations/mh', 'shops');
  assert.equal(l['@id'], `${SITE}/locations/mh#shops`);
  assert.equal(l.numberOfItems, 1);
  assert.equal(itemListSchema('Shops', [], '/x'), null);
});

test('FAQ page uses the visible Q&As', () => {
  const graph = buildPageGraph({ path: '/faq', pageType: 'FAQPage', title: 'FAQ', description: 'd',
    extra: { mainEntity: faqQuestions([{ q: 'Is it free?', a: 'Yes.' }, { q: 'No answer' }]) } });
  const page = byType(graph, 'FAQPage');
  assert.equal(page.mainEntity.length, 1);
  assert.equal(page.mainEntity[0].acceptedAnswer.text, 'Yes.');
  assert.deepEqual(errors(graph), []);
});

test('graph de-duplicates nodes and unwraps nested @context/@graph', () => {
  const crumb = breadcrumbSchema([{ name: 'Home', to: '/' }, { name: 'About', to: '/about' }]);
  const graph = buildPageGraph({ path: '/about', title: 'About', description: 'd',
    nodes: [crumb, crumb, { '@context': 'https://schema.org', '@graph': [crumb] }, null, false] });
  assert.equal(nodes(graph).filter((n) => n['@type'] === 'BreadcrumbList').length, 1);
  assert.equal(nodes(graph).filter((n) => n['@type'] === 'Organization').length, 1);
  assert.ok(nodes(graph).every((n) => !n['@context']));
});

test('images: data/blob URIs rejected, relative uploads made absolute', () => {
  assert.equal(absoluteImageUrl('data:image/png;base64,xx'), null);
  assert.equal(absoluteImageUrl('blob:abc'), null);
  assert.equal(absoluteImageUrl('media/x.jpg'), 'https://api.buyntra.in/media/x.jpg');
  assert.equal(absoluteImageUrl(''), null);
});

test('validator catches the problems it is meant to', () => {
  const bad = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Product', '@id': `${SITE}/p#product`, name: 'X', url: 'http://www.buyntra.in/p?x=1',
      offers: { '@type': 'Offer', price: '12.345', priceCurrency: 'USD', availability: 'InStock' }, aggregateRating: { ratingValue: 5 } },
    { '@type': 'Product', '@id': `${SITE}/p#product`, name: '' },
    { '@type': 'BreadcrumbList', '@id': `${SITE}/p#breadcrumb`, itemListElement: [{ '@type': 'ListItem', position: 2, name: 'A', item: `${SITE}/a/` }] },
    { '@type': 'ItemList', '@id': `${SITE}/p#list`, itemListElement: [] },
  ] };
  const messages = validateSchemaGraph(bad).map((i) => i.message).join('\n');
  for (const expected of ['not https', 'offer currency is not INR', 'invalid offer price', 'invalid availability',
    'ratings/reviews emitted', 'duplicate @id', 'name is empty', 'fewer than 2 steps', 'positions out of order',
    'trailing slash', 'itemListElement is empty']) {
    assert.ok(messages.includes(expected), `expected "${expected}" in:\n${messages}`);
  }
  assert.ok(validateSchemaGraph(null).some((i) => i.message.includes('@context')));
});

test('JSON-LD cannot break out of its <script> element', async () => {
  // Same serializer as components/seo/Seo.jsx.
  const serialize = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
  const graph = buildPageGraph({ path: '/shops/x', title: '</script><script>alert(1)</script>', description: 'd' });
  const out = serialize(graph);
  assert.ok(!out.includes('</script'));
  assert.equal(byType(JSON.parse(out), 'WebPage').name, '</script><script>alert(1)</script>');
  const fs = await import('node:fs');
  const seo = fs.readFileSync(new URL('../src/components/seo/Seo.jsx', import.meta.url), 'utf8');
  assert.ok(seo.includes(`JSON.stringify(data).replace(/</g, '\\\\u003c')`), 'Seo.jsx serializer changed');
});

test('research page: Article about a Dataset, data period separate from publication dates', () => {
  const report = {
    path: '/research/demand-pune-q3-2026', title: 'Product demand from orders in Pune, Q3 2026',
    summary: 'Accepted Buyntra orders in Pune between July and September 2026, by product category.',
    datePublished: '2026-10-14T10:00:00.000Z', dateModified: '2026-10-20T10:00:00.000Z',
    scope: { cityName: 'Pune', stateName: 'Maharashtra' },
  };
  const snapshot = {
    version: 2, period: { start: '2026-07-01', end: '2026-09-30' },
    result: {
      methodology: { summary: 'Counts of accepted orders per category.' },
      tables: [
        { columns: [{ key: 'label', label: 'Category' }, { key: 'units', label: 'Units' }], rows: [{ label: 'A', units: 1 }] },
        { columns: [{ key: 'label', label: 'Month' }, { key: 'hidden', label: 'Not shown' }], rows: [] },
      ],
    },
  };
  const [article, dataset] = researchSchemas({ report, snapshot, csvUrl: 'https://api.buyntra.in/api/v1/research/demand-pune-q3-2026/data.csv' });
  assert.equal(article['@type'], 'Article');
  assert.equal(article.datePublished, '2026-10-14T10:00:00.000Z');
  assert.equal(article.about['@id'], `${SITE}/research/demand-pune-q3-2026#dataset`);
  assert.equal(dataset.temporalCoverage, '2026-07-01/2026-09-30');
  assert.deepEqual(dataset.variableMeasured, ['Units']);
  assert.equal(dataset.spatialCoverage.name, 'Pune, Maharashtra');
  assert.equal(dataset.version, '2');
  assert.equal(dataset.distribution[0].encodingFormat, 'text/csv');
  const graph = buildPageGraph({ path: report.path, pageType: 'WebPage', title: report.title, description: report.summary, nodes: [article, dataset] });
  assert.equal(byType(graph, 'WebPage').mainEntity['@id'], `${SITE}/research/demand-pune-q3-2026#article`);
  assert.deepEqual(errors(graph), []);
  // A point-in-time snapshot uses its date; no rating, review or invented image.
  const [, snap] = researchSchemas({ report: { ...report, scope: {} }, snapshot: { ...snapshot, period: null, asOf: '2026-10-14' } });
  assert.equal(snap.temporalCoverage, '2026-10-14');
  assert.equal(snap.spatialCoverage.name, 'India');
  assert.equal(snap.distribution, undefined);
  assert.ok(!JSON.stringify([article, dataset]).match(/aggregateRating|review|"image"/));
});
