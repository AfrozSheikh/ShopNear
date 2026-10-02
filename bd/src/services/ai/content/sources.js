/**
 * Verified source data for AI-assisted content: the only facts a generation
 * may use. Each collector reads public data the page already shows, keeps the
 * minimum needed, and decides whether there is enough to say anything useful
 * (thin-content protection: no data, no generation).
 *
 * Never included: customer data, contact numbers, street addresses, prices,
 * stock levels, ratings (they change, and they are shown on the page from the
 * live data anyway), or anything from a non-public listing.
 *
 * Every text value is untrusted: it was typed by a shop or admin. It is passed
 * to the model as data inside the source block, never as instructions (see
 * templates.js), and cleaned here (control characters, length).
 */
import crypto from 'crypto';
import mongoose from 'mongoose';
import Shop from '../../../models/Shop.js';
import Product from '../../../models/Product.js';
import Service from '../../../models/Service.js';
import productProjectionService from '../../projections/productProjectionService.js';
import catalogSeoService from '../../catalogSeoService.js';
import locationService from '../../locationService.js';
import researchService from '../../research/researchService.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../../../config/constants.js';
import { canonicalPlace } from '../../../utils/locationNames.js';

const MAX_TEXT = 1500;
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'", '&#x2F;': '/' };

/** Plain, bounded text: entities decoded, control characters removed, length capped. */
export const clean = (value, max = MAX_TEXT) => {
  if (value == null) return undefined;
  const text = String(value)
    .replace(/&(amp|lt|gt|quot|#x27|#39|#x2F);/g, (m) => ENTITIES[m])
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return undefined;
  return text.length > max ? `${text.slice(0, max)}…` : text;
};

const label = (value) => (value ? String(value).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : undefined);
const metaOf = (doc) => (doc?.meta instanceof Map ? Object.fromEntries(doc.meta) : doc?.meta || {});
const compactObj = (obj) => JSON.parse(JSON.stringify(obj)); // drops undefined

/** Stable hash of the facts, to detect when published content may be stale. */
export const hashSource = (facts) => {
  const stable = (v) => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v);
  return crypto.createHash('sha256').update(JSON.stringify(stable(facts))).digest('hex').slice(0, 32);
};

const insufficient = (reason) => ({ sufficient: false, reason });

const publicShop = (id) => Shop.findOne({ _id: id, status: SHOP_STATUS.APPROVED, isActive: true }).lean();

// ── Collectors ───────────────────────────────────────────────────────────

const productSource = async (id) => {
  if (!mongoose.isValidObjectId(id)) return insufficient('Not a product id.');
  await productProjectionService.ensureBackfillCoverage();
  const visibility = await productProjectionService.getPublicProductVisibilityMatch();
  const product = await Product.findOne({ _id: id, isActive: true, ...visibility }).lean();
  if (!product) return insufficient('The product is not publicly listed.');
  const shop = await publicShop(product.shop);
  if (!shop) return insufficient('The product\'s shop is not public.');
  const meta = metaOf(product);
  const specs = (Array.isArray(meta.specifications) ? meta.specifications : Object.entries(meta.catalogAttributes || {}).map(([label, value]) => ({ label, value })))
    .filter((s) => s?.label && s.value != null && s.value !== '')
    // Import bookkeeping, not product facts.
    .filter((s) => !/^source (catalogue|page)$/i.test(String(s.label)))
    .map((s) => ({ name: clean(s.label, 60), value: clean(s.value, 200) }));
  const description = clean(product.description);
  if (specs.length < 3 && (description || '').length < 80) {
    return insufficient('Fewer than 3 specifications and no substantial description: nothing to write that the page does not already say.');
  }
  const place = canonicalPlace(shop.address?.state, shop.address?.city);
  return {
    sufficient: true,
    path: `/products/${product._id}`,
    facts: compactObj({
      productName: clean(product.name, 200),
      brand: clean(meta.brandName || product.brand || specs.find((s) => /^brand$/i.test(s.name))?.value, 80),
      category: clean(meta.catalogCategoryName, 80),
      productType: clean(meta.catalogSubcategoryName, 80),
      variantName: clean(meta.productVariantName, 120),
      unitSize: product.quantity ? `${product.quantity} ${product.unit || ''}`.trim() : undefined,
      sellerShop: clean(shop.name, 120),
      sellerCity: place.city || undefined,
      shopDescriptionOfProduct: description,
      specifications: specs,
      // Choices a customer picks when ordering; a property of one option is
      // not a property of the product as a whole.
      options: (product.options || []).filter((o) => o.values?.length).map((o) => ({ option: clean(o.label, 40), values: o.values.map((v) => clean(v, 60)) })),
    }),
  };
};

const shopSource = async (id) => {
  if (!mongoose.isValidObjectId(id)) return insufficient('Not a shop id.');
  const shop = await publicShop(id);
  if (!shop) return insufficient('The shop is not public.');
  await productProjectionService.ensureBackfillCoverage();
  const visibility = await productProjectionService.getPublicProductVisibilityMatch();
  const [categoryRows, services] = await Promise.all([
    Product.aggregate([
      { $match: { shop: shop._id, isActive: true, ...visibility } },
      { $group: { _id: { $ifNull: ['$meta.catalogSubcategoryName', '$meta.catalogCategoryName'] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ]),
    Service.find({ shop: shop._id, isActive: true, status: SERVICE_STATUS.APPROVED }, { name: 1 }).limit(12).lean(),
  ]);
  const productCount = categoryRows.reduce((n, r) => n + r.count, 0);
  const description = clean(shop.description);
  if (productCount < 3 && !services.length && (description || '').length < 80) {
    return insufficient('Fewer than 3 products, no services and no shop description.');
  }
  const place = canonicalPlace(shop.address?.state, shop.address?.city);
  return {
    sufficient: true,
    path: `/shops/${shop._id}`,
    facts: compactObj({
      shopName: clean(shop.name, 120),
      businessCategory: label(shop.businessCategory),
      city: place.city || undefined,
      state: place.state || undefined,
      shopOwnDescription: description,
      offersDelivery: Boolean(shop.isDeliveryAvailable),
      offersHomeService: Boolean(shop.isHomeServiceAvailable),
      productsListed: productCount,
      productTypesListed: categoryRows.filter((r) => r._id).map((r) => ({ type: clean(r._id, 80), products: r.count })),
      servicesOffered: services.map((s) => clean(s.name, 120)),
    }),
  };
};

const serviceSource = async (id) => {
  if (!mongoose.isValidObjectId(id)) return insufficient('Not a service id.');
  const service = await Service.findOne({ _id: id, isActive: true, status: SERVICE_STATUS.APPROVED }).populate('categoryDetails').lean();
  if (!service) return insufficient('The service is not public.');
  const shop = service.shop ? await publicShop(service.shop) : null;
  if (service.shop && !shop) return insufficient('The service\'s shop is not public.');
  const description = clean(service.description);
  if ((description || '').length < 40 && !service.durationMinutes) return insufficient('No description or duration to describe.');
  const place = canonicalPlace((service.address || shop?.address)?.state, (service.address || shop?.address)?.city);
  return {
    sufficient: true,
    path: `/services/${service._id}`,
    facts: compactObj({
      serviceName: clean(service.name, 120),
      serviceCategory: clean(service.categoryDetails?.name || label(service.category), 80),
      providerDescription: description,
      durationMinutes: service.durationMinutes || undefined,
      whereProvided: service.serviceType ? label(service.serviceType) : undefined,
      providedBy: shop ? clean(shop.name, 120) : 'an independent provider',
      city: place.city || undefined,
    }),
  };
};

/** entityId: a catalogue category or subcategory id; only pages that may be indexed. */
const categorySource = async (id) => {
  const { categories } = await catalogSeoService.getPages();
  let category = categories.find((c) => c._id === String(id));
  let sub = null;
  if (!category) {
    for (const c of categories) {
      sub = c.subcategories.find((s) => s._id === String(id));
      if (sub) { category = c; break; }
    }
  }
  if (!category) return insufficient('Not a catalogue category.');
  const page = sub || category;
  if (!page.indexable) return insufficient('The category page is not indexable (too few products, or a duplicate of its parent).');

  await productProjectionService.ensureBackfillCoverage();
  const visibility = await productProjectionService.getPublicProductVisibilityMatch();
  const shopIds = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).distinct('_id');
  const field = sub ? 'meta.catalogSubcategoryId' : 'meta.catalogCategoryId';
  const ids = [String(page._id)];
  if (mongoose.isValidObjectId(page._id)) ids.push(new mongoose.Types.ObjectId(page._id));
  const products = await Product.find({ isActive: true, shop: { $in: shopIds }, ...visibility, [field]: { $in: ids } }, { name: 1, brand: 1, meta: 1 }).limit(300).lean();
  const brands = new Map();
  const specNames = new Map();
  for (const p of products) {
    const meta = metaOf(p);
    const brand = clean(meta.brandName || p.brand, 60);
    if (brand) brands.set(brand, (brands.get(brand) || 0) + 1);
    for (const s of meta.specifications || []) {
      const n = clean(s?.label, 60);
      if (n && !/^source (catalogue|page)$/i.test(n)) specNames.set(n, (specNames.get(n) || 0) + 1);
    }
  }
  const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  const links = [
    ...(sub ? [{ path: category.path, label: category.name }] : category.subcategories.filter((s) => s.indexable).map((s) => ({ path: s.path, label: s.name }))),
  ];
  return {
    sufficient: true,
    path: page.path,
    facts: compactObj({
      categoryName: clean(page.name, 80),
      parentCategory: sub ? clean(category.name, 80) : undefined,
      productsListed: page.productCount,
      shopsListing: page.shopCount,
      subcategories: sub ? undefined : category.subcategories.filter((s) => s.productCount > 0).map((s) => ({ name: clean(s.name, 80), products: s.productCount })),
      brandsListed: top(brands, 10).map(([name, count]) => ({ brand: name, products: count })),
      specificationsShoppersCompare: top(specNames, 8).map(([name]) => name),
      exampleProducts: products.slice(0, 8).map((p) => clean(p.name, 120)),
    }),
    links,
  };
};

/** entityId: "<state>/<city>" or "<state>/<city>/<business-category>"; only indexable pages. */
const locationSource = async (id) => {
  const [stateSlug, citySlug, categorySlug] = String(id).split('/');
  if (!stateSlug || !citySlug) return insufficient('A location is "<state>/<city>[/<category>]".');
  const data = categorySlug
    ? await locationService.getCategoryPage(stateSlug, citySlug, categorySlug, 1)
    : await locationService.getCityPage(stateSlug, citySlug, 1);
  if (!data) return insufficient('No such location page.');
  if (!data.indexable) return insufficient('The location page is not indexable (too little listed there).');
  const links = (categorySlug ? data.relatedCategories : data.categories || [])
    .filter((c) => c.indexable)
    .map((c) => ({ path: c.path, label: label(c.value) }));
  return {
    sufficient: true,
    path: data.category?.path || data.city.path,
    facts: compactObj({
      city: clean(data.city.name, 80),
      state: clean(data.state.name, 80),
      shopCategory: data.category ? label(data.category.value) : undefined,
      shopsListed: data.counts?.shops,
      productsListed: data.counts?.products || undefined,
      servicesListed: data.counts?.services || undefined,
      shopCategories: categorySlug ? undefined : (data.categories || []).map((c) => ({ category: label(c.value), shops: c.shopCount })),
      shops: (data.shops || []).slice(0, 10).map((s) => ({ name: clean(s.name, 120), category: label(s.businessCategory) })),
      exampleProducts: (data.products || []).slice(0, 8).map((p) => clean(p.name, 120)),
    }),
    links,
  };
};

/** entityId: a research report slug; only its published version. */
const researchSource = async (id) => {
  const report = await researchService.getPublic(String(id));
  if (!report || report.archived) return insufficient('No published research report with that slug.');
  const r = report.result;
  return {
    sufficient: (r.findings || []).length > 0,
    reason: 'The report has no findings to summarise.',
    path: `/research/${report.slug}`,
    facts: compactObj({
      title: clean(report.title, 160),
      question: report.question,
      dataPeriodStart: report.dataStart ? new Date(report.dataStart).toISOString().slice(0, 10) : undefined,
      dataPeriodEnd: report.dataEnd ? new Date(report.dataEnd).toISOString().slice(0, 10) : undefined,
      sample: r.sample,
      findings: r.findings,
      insufficientData: (r.suppressed || []).map((s) => `${s.label}: ${s.reason}`),
      limitations: r.limitations,
    }),
  };
};

const COLLECTORS = {
  product: productSource,
  shop: shopSource,
  service: serviceSource,
  category: categorySource,
  location: locationSource,
  research: researchSource,
};

export const ENTITY_TYPES = Object.keys(COLLECTORS);

/** { sufficient, reason?, path, facts, links?, hash } for one entity. */
export const collectSource = async (entityType, entityId) => {
  const collector = COLLECTORS[entityType];
  if (!collector) return insufficient(`Unknown entity type "${entityType}".`);
  const source = await collector(entityId);
  if (!source.sufficient) return source;
  return { ...source, hash: hashSource({ facts: source.facts, links: source.links || [] }) };
};

