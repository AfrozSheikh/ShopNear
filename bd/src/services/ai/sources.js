/**
 * Fact sheets: the only data an AI generation ever sees.
 *
 * Each builder reuses the same public service the page itself uses, so the
 * facts are exactly what a visitor can see (unapproved shops, hidden
 * products and drafts throw 404 and cannot be written about). Private fields
 * — owner details, phone, email, GST, government id, customer data, stock
 * quantities — are never included. Stock status is left out too: it changes
 * far more often than content is reviewed, and the page shows it live.
 *
 * A sheet is:
 *   entity       { type, id, path, name }
 *   facts        structured, public data (sent to the model as JSON)
 *   statements   the same facts as plain sentences (used by the offline mock)
 *   faqSeeds     [question, answer] pairs answerable from the facts (mock only)
 *   names        product/brand/shop/place names (may contain digits; exempt
 *                from number checks, must be kept as-is in translations)
 *   links        validated internal link candidates [{ path, title }]
 *   eligibility  { ok, reasons } — thin-content protection
 *   sensitive    health/medicine/baby categories: always reviewed by a person
 */
import mongoose from 'mongoose';
import { describeDeliveryPricing, isDistanceBased } from '../../utils/deliveryCharge.js';
import Product from '../../models/Product.js';
import Shop from '../../models/Shop.js';
import Service from '../../models/Service.js';
import ServiceCategory from '../../models/ServiceCategory.js';
import Brand from '../../models/catalog/Brand.js';
import ProductService from '../productService.js';
import serviceService from '../serviceService.js';
import programmaticSeoService from '../programmaticSeoService.js';
import locationService from '../locationService.js';
import comparisonService from '../comparisonService.js';
import researchService from '../researchService.js';
import AppError from '../../utils/AppError.js';
import { SHOP_STATUS, SERVICE_STATUS } from '../../config/constants.js';
import { SENSITIVE_SHOP_CATEGORIES } from '../../config/ai.js';
import { isInternalSpecificationKey, humanizeSpecificationKey } from '../../utils/catalog.js';
import { normalizeLocation } from '../../utils/locations.js';
import { humanize } from '../../utils/research.js';

const MAX_LIST = 12;
const inr = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const clip = (s, n = 1000) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : undefined);
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const sheet = (s) => ({ statements: [], faqSeeds: [], names: [], links: [], sensitive: false, ...s, names: [...new Set((s.names || []).filter(Boolean))] });

const specsOf = (product) => {
  const specs = product?.meta?.specifications;
  if (Array.isArray(specs) && specs.length) {
    return specs.filter((s) => s?.label && s.value !== undefined && s.value !== null && s.value !== '' && !isInternalSpecificationKey(s.key || s.label))
      .map((s) => ({ label: s.label, value: String(s.value) }));
  }
  return Object.entries(product?.meta?.catalogAttributes || {})
    .filter(([k, v]) => v !== undefined && v !== null && v !== '' && !isInternalSpecificationKey(k))
    .map(([k, v]) => ({ label: humanizeSpecificationKey(k), value: String(v) }));
};

const hoursOf = (businessHours) => {
  if (!businessHours) return undefined;
  const out = DAYS.map((d) => {
    const h = businessHours[d];
    if (!h) return null;
    return h.closed ? `${humanize(d)}: closed` : h.open && h.close ? `${humanize(d)}: ${h.open}–${h.close}` : null;
  }).filter(Boolean);
  return out.length ? out : undefined;
};

/** City of a shop, as a location page link if that page is indexed. */
const cityLinkOf = async (address) => {
  const loc = normalizeLocation(address || {});
  if (!loc) return null;
  const index = await locationService.getIndex();
  const city = index.states.find((s) => s.slug === loc.state.slug)?.cities.find((c) => c.slug === loc.city.slug);
  return city ? { path: city.path, title: `Shops and services in ${city.name}`, indexable: city.indexable, city } : null;
};

const catalogPageById = async (id) => {
  if (!id) return null;
  const data = await programmaticSeoService.getData();
  return data.catalogPages.find((p) => p.id === String(id) && p.status !== 'skip') || null;
};

// ── Product ──────────────────────────────────────────────────────────────────
const productSheet = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Product not found', 404);
  const p = await ProductService.getProductById(id, true);
  const shop = p.shopDetails;
  const meta = p.meta || {};
  const specs = specsOf(p);
  const brand = clip(p.brand || meta.brandName, 80);
  const variants = (p.variantCombinations || []).filter((v) => v.isActive !== false).slice(0, 20).map((v) => compact({
    variant: (v.selection || []).map((s) => `${s.label}: ${s.value}`).join(', '),
    price: Number(v.price) > 0 ? inr(v.price) : undefined,
  }));
  const options = (p.options || []).map((o) => ({ option: o.label, values: (o.values || []).slice(0, 20) }));
  const facts = compact({
    name: clip(p.name, 200),
    brand,
    category: meta.catalogCategoryName,
    subcategory: meta.catalogSubcategoryName,
    model: meta.productVariantName,
    sellerDescription: clip(p.description),
    price: inr(p.price),
    mrp: Number(p.mrp) > Number(p.price) ? inr(p.mrp) : undefined,
    packSize: p.quantity && p.unit ? `${p.quantity} ${p.unit}` : undefined,
    specifications: specs.slice(0, 30),
    options,
    variants,
    variantCount: variants.length || undefined,
    shop: compact({ name: shop.name, city: shop.address?.city, state: shop.address?.state, homeDelivery: shop.isDeliveryAvailable ? 'available from this shop' : 'not offered by this shop' }),
    hasImage: Array.isArray(p.images) && p.images.length > 0,
  });

  const links = [{ path: `/shops/${shop._id}`, title: `${shop.name} shop page` }];
  const sub = await catalogPageById(meta.catalogSubcategoryId);
  const cat = await catalogPageById(meta.catalogCategoryId);
  if (sub) links.push({ path: sub.path, title: `${sub.name} products` });
  if (cat) links.push({ path: cat.path, title: `${cat.name} products` });
  const city = await cityLinkOf(shop.address);
  if (city?.indexable) links.push({ path: city.path, title: city.title });
  if (meta.catalogSubcategoryId || meta.catalogCategoryId) {
    const { match } = await programmaticSeoService.publicProductMatch();
    const field = meta.catalogSubcategoryId ? 'meta.catalogSubcategoryId' : 'meta.catalogCategoryId';
    const related = await Product.find({ ...match, _id: { $ne: p._id }, [field]: meta.catalogSubcategoryId || meta.catalogCategoryId }).select('name').limit(3).lean();
    related.forEach((r) => links.push({ path: `/products/${r._id}`, title: r.name }));
  }

  const reasons = [];
  if (!facts.sellerDescription && specs.length < 2 && !options.length && !facts.category) {
    reasons.push('Only a name and price are listed. Add a description, specifications or a catalogue category first.');
  }
  return sheet({
    entity: { type: 'product', id: String(p._id), path: `/products/${p._id}`, name: p.name },
    facts,
    statements: [
      `${p.name}${brand ? ` by ${brand}` : ''} is listed by ${shop.name}${shop.address?.city ? ` in ${shop.address.city}` : ''} on Buyntra.`,
      `Listed price: ${facts.price}${facts.packSize ? ` for ${facts.packSize}` : ''}.`,
      facts.mrp ? `MRP: ${facts.mrp}.` : null,
      ...specs.slice(0, 4).map((s) => `${s.label}: ${s.value}.`),
      variants.length ? `It is listed in ${variants.length} variants.` : null,
    ].filter(Boolean),
    faqSeeds: [
      ['Which shop sells this product on Buyntra?', `${shop.name}${shop.address?.city ? `, in ${shop.address.city}` : ''}.`],
      ['What is the listed price?', `${facts.price}${facts.packSize ? ` for ${facts.packSize}` : ''}.`],
      ['Is home delivery available?', shop.isDeliveryAvailable ? 'This shop offers home delivery; check the delivery area at checkout.' : 'This shop does not offer home delivery on Buyntra.'],
      ['Is there a warranty?', 'Warranty details are not listed on Buyntra.'],
    ],
    names: [p.name, brand, shop.name, meta.productVariantName, meta.catalogCategoryName, meta.catalogSubcategoryName, ...variants.map((v) => v.variant), ...links.map((l) => l.title)],
    links,
    eligibility: { ok: !reasons.length, reasons },
    sensitive: SENSITIVE_SHOP_CATEGORIES.includes(shop.businessCategory),
    sourceUpdatedAt: p.updatedAt,
  });
};

// ── Shop ─────────────────────────────────────────────────────────────────────
const shopSheet = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Shop not found', 404);
  const shop = await Shop.findOne({ _id: id, status: SHOP_STATUS.APPROVED, isActive: true })
    .select('name description businessCategory businessType address.city address.state isDeliveryAvailable deliveryRadius deliveryCharge deliveryBaseDistance deliveryChargePerKm maxDeliveryCharge freeDeliveryAbove minOrderAmount isHomeServiceAvailable businessHours images updatedAt')
    .lean();
  if (!shop) throw new AppError('Shop not found', 404);
  const { match } = await programmaticSeoService.publicProductMatch();
  const [productCount, categoryRows, services] = await Promise.all([
    Product.countDocuments({ ...match, shop: shop._id }),
    Product.aggregate([{ $match: { ...match, shop: shop._id } }, { $group: { _id: '$meta.catalogCategoryName', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]),
    Service.find({ shop: shop._id, isActive: true, status: SERVICE_STATUS.APPROVED }).select('name').limit(MAX_LIST).lean(),
  ]);
  const label = humanize(shop.businessCategory);
  const facts = compact({
    name: shop.name,
    businessCategory: label,
    businessType: humanize(shop.businessType),
    ownDescription: clip(shop.description),
    city: shop.address?.city,
    state: shop.address?.state,
    productsListed: productCount,
    productCategories: categoryRows.filter((c) => c._id).map((c) => `${c._id} (${c.n} products)`),
    services: services.map((s) => s.name),
    homeDelivery: shop.isDeliveryAvailable
      ? compact({ offered: 'yes', radius: shop.deliveryRadius ? `${shop.deliveryRadius} km` : undefined, charge: isDistanceBased(shop) ? describeDeliveryPricing(shop) : Number(shop.deliveryCharge) === 0 ? '₹0 (free delivery)' : shop.deliveryCharge ? inr(shop.deliveryCharge) : undefined, minimumOrder: shop.minOrderAmount ? inr(shop.minOrderAmount) : undefined })
      : 'not offered',
    serviceAtHome: shop.isHomeServiceAvailable ? 'offered' : undefined,
    openingHours: hoursOf(shop.businessHours),
  });
  const links = [];
  const city = await cityLinkOf(shop.address);
  if (city?.indexable) {
    links.push({ path: city.path, title: city.title });
    const cat = city.city.categories?.find((c) => c.value === shop.businessCategory && c.hasPage);
    if (cat) links.push({ path: `${city.path}/${cat.slug}`, title: `${label} shops in ${city.city.name}` });
  }
  const data = await programmaticSeoService.getData();
  categoryRows.forEach((c) => {
    const page = data.catalogPages.find((p) => p.template === 'catalogCategory' && p.name === c._id && p.status !== 'skip');
    if (page) links.push({ path: page.path, title: `${page.name} products` });
  });
  services.slice(0, 3).forEach((s) => links.push({ path: `/services/${s._id}`, title: s.name }));

  const reasons = productCount + services.length === 0 ? ['The shop has no public products or services yet.'] : [];
  return sheet({
    entity: { type: 'shop', id: String(shop._id), path: `/shops/${shop._id}`, name: shop.name },
    facts,
    statements: [
      `${shop.name} is a ${label.toLowerCase()} shop${shop.address?.city ? ` in ${shop.address.city}` : ''} on Buyntra.`,
      productCount ? `It lists ${productCount} products.` : null,
      services.length ? `Services: ${services.map((s) => s.name).join(', ')}.` : null,
      shop.isDeliveryAvailable ? 'It offers home delivery.' : 'It does not offer home delivery.',
    ].filter(Boolean),
    faqSeeds: [
      ['Where is the shop?', shop.address?.city ? `In ${shop.address.city}${shop.address.state ? `, ${shop.address.state}` : ''}.` : 'The location is not listed.'],
      ['Does it deliver?', shop.isDeliveryAvailable ? 'Yes, it offers home delivery on Buyntra.' : 'No, it does not offer home delivery on Buyntra.'],
    ],
    names: [shop.name, shop.address?.city, shop.address?.state, ...services.map((s) => s.name), ...categoryRows.map((c) => c._id), ...links.map((l) => l.title)],
    links,
    eligibility: { ok: !reasons.length, reasons },
    sensitive: SENSITIVE_SHOP_CATEGORIES.includes(shop.businessCategory),
    sourceUpdatedAt: shop.updatedAt,
  });
};

// ── Service ──────────────────────────────────────────────────────────────────
const serviceSheet = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError('Service not found', 404);
  const s = await serviceService.getServiceById(id);
  const shop = s.shop && s.shop._id ? s.shop : null;
  if (!s.isActive || s.status !== SERVICE_STATUS.APPROVED || (shop && (shop.status !== SHOP_STATUS.APPROVED || shop.isActive === false))) {
    throw new AppError('Service not found', 404);
  }
  const category = await ServiceCategory.findOne({ slug: s.category }).select('name').lean();
  const price = s.discountPrice && s.discountPrice < s.basePrice ? s.discountPrice : s.basePrice;
  const provider = shop ? shop.name : s.owner?.fullName;
  const city = shop?.address?.city || s.address?.city;
  const facts = compact({
    name: s.name,
    category: category?.name || humanize(s.category),
    description: clip(s.description),
    price: Number(price) > 0 ? inr(price) : undefined,
    regularPrice: s.discountPrice && s.discountPrice < s.basePrice ? inr(s.basePrice) : undefined,
    duration: s.durationMinutes ? `${s.durationMinutes} minutes` : undefined,
    serviceType: humanize(s.serviceType),
    menu: (s.items || []).filter((i) => i.isActive !== false).slice(0, 15).map((i) => compact({ item: i.name, price: Number(i.price) > 0 ? inr(i.price) : undefined, duration: i.durationMinutes ? `${i.durationMinutes} minutes` : undefined })),
    provider,
    city,
  });
  const links = [];
  if (shop) links.push({ path: `/shops/${shop._id}`, title: `${shop.name} shop page` });
  const cityLink = await cityLinkOf(shop?.address || s.address);
  if (cityLink?.indexable) links.push({ path: cityLink.path, title: cityLink.title });
  links.push({ path: '/services', title: 'All services on Buyntra' });

  const reasons = !facts.description && !facts.menu && !facts.duration ? ['Only a name and price are listed. Add a description, duration or menu first.'] : [];
  return sheet({
    entity: { type: 'service', id: String(s._id), path: `/services/${s._id}`, name: s.name },
    facts,
    statements: [
      `${s.name} is offered by ${provider || 'a provider'}${city ? ` in ${city}` : ''} on Buyntra.`,
      facts.price ? `Price: ${facts.price}.` : null,
      facts.duration ? `Duration: ${facts.duration}.` : null,
    ].filter(Boolean),
    faqSeeds: [
      ['How long does it take?', facts.duration ? `${facts.duration}.` : 'The duration is not listed.'],
      ['Who provides it?', provider ? `${provider}.` : 'The provider is not listed.'],
    ],
    names: [s.name, provider, city, category?.name, ...(facts.menu || []).map((m) => m.item), ...links.map((l) => l.title)],
    links,
    eligibility: { ok: !reasons.length, reasons },
    sensitive: shop ? SENSITIVE_SHOP_CATEGORIES.includes(shop.businessCategory) : false,
    sourceUpdatedAt: s.updatedAt,
  });
};

// ── Catalogue category / subcategory ─────────────────────────────────────────
const categorySheet = async (key) => {
  const [category, subcategory] = String(key).split('/');
  const page = await programmaticSeoService.getCategoryPage(category, subcategory);
  const range = page.priceRange;
  const facts = compact({
    name: page.name,
    parentCategory: page.parent?.name,
    products: page.counts?.products,
    shops: page.counts?.shops,
    priceRange: range?.min && range?.max ? `${inr(range.min)} to ${inr(range.max)}` : undefined,
    subcategories: (page.subcategories || page.siblings || []).slice(0, MAX_LIST).map((s) => `${s.name} (${s.products} products)`),
    brands: (page.brands || []).slice(0, MAX_LIST).map((b) => `${b.name} (${b.products} products)`),
    cities: (page.cities || []).slice(0, MAX_LIST).map((c) => `${c.name} (${c.shops} shops)`),
    shopNames: (page.shops || []).slice(0, MAX_LIST).map((s) => s.name),
  });
  const links = [
    ...(page.subcategories || []).filter((s) => s.path && s.indexable).slice(0, 6).map((s) => ({ path: s.path, title: `${s.name} products` })),
    ...(page.parent ? [{ path: page.parent.path, title: `All ${page.parent.name} products` }] : []),
    ...(page.brands || []).filter((b) => b.path && b.indexable).slice(0, 4).map((b) => ({ path: b.path, title: `${b.name} products` })),
    ...(page.cities || []).slice(0, 4).map((c) => ({ path: c.path, title: `Shops and services in ${c.name}` })),
  ];
  const reasons = page.indexable ? [] : ['This category page does not meet the programmatic SEO thresholds (it is noindex). Add products from more shops first.'];
  return sheet({
    entity: { type: 'category', id: key, path: page.path, name: page.name },
    facts,
    statements: [
      `Buyntra lists ${page.counts?.products} ${page.name} products from ${page.counts?.shops} shops.`,
      facts.priceRange ? `Listed prices range from ${facts.priceRange}.` : null,
      facts.subcategories ? `Subcategories: ${(page.subcategories || []).slice(0, 5).map((s) => s.name).join(', ')}.` : null,
    ].filter(Boolean),
    faqSeeds: [['How many shops list these products?', `${page.counts?.shops} shops on Buyntra.`]],
    names: [page.name, page.parent?.name, ...(page.subcategories || page.siblings || []).map((s) => s.name), ...(page.brands || []).map((b) => b.name), ...(page.cities || []).map((c) => c.name), ...(page.shops || []).map((s) => s.name), ...links.map((l) => l.title)],
    links,
    eligibility: { ok: !reasons.length, reasons },
    sourceUpdatedAt: page.lastmod,
  });
};

// ── Location (city, or city + shop category) ─────────────────────────────────
const locationSheet = async (key) => {
  const [state, cityslug, category] = String(key).split('/');
  const page = category ? await locationService.getCategoryPage(state, cityslug, category) : await locationService.getCityPage(state, cityslug);
  const index = await locationService.getIndex();
  const cityNode = index.states.find((s) => s.slug === state)?.cities.find((c) => c.slug === cityslug);
  const shopIds = category ? cityNode.categories.find((c) => c.slug === category)?.shopIds || [] : cityNode.shopIds;
  const shops = await Shop.find({ _id: { $in: shopIds.slice(0, 200) }, status: SHOP_STATUS.APPROVED, isActive: true }).select('name businessCategory').sort({ name: 1 }).limit(MAX_LIST).lean();
  const label = category ? humanize(page.category.value) : null;
  const name = category ? `${label} shops in ${page.city.name}` : `${page.city.name}, ${page.state.name}`;
  const facts = compact({
    place: `${page.city.name}, ${page.state.name}`,
    shopCategory: label,
    shops: category ? page.category.shopCount : page.counts.shops,
    products: category ? undefined : page.counts.products,
    services: category ? undefined : page.counts.services,
    shopCategories: category ? undefined : (page.categories || []).slice(0, MAX_LIST).map((c) => `${humanize(c.value)} (${c.shopCount} shops)`),
    shopNames: shops.map((s) => `${s.name} (${humanize(s.businessCategory)})`),
  });
  const links = [
    ...(category ? [{ path: page.city.path, title: `Shops and services in ${page.city.name}` }] : []),
    ...(page.categories || page.otherCategories || []).filter((c) => c.path).slice(0, 5).map((c) => ({ path: c.path, title: `${humanize(c.value)} shops in ${page.city.name}` })),
    ...shops.slice(0, 5).map((s) => ({ path: `/shops/${s._id}`, title: s.name })),
  ];
  const indexable = category ? page.indexable : page.city.indexable;
  const reasons = indexable ? [] : ['This location page is noindex (too few listings). Content would only pad a thin page.'];
  return sheet({
    entity: { type: 'location', id: key, path: category ? `${page.city.path}/${page.category.slug}` : page.city.path, name },
    facts,
    statements: [
      category
        ? `Buyntra lists ${page.category.shopCount} ${label.toLowerCase()} shops in ${page.city.name}.`
        : `Buyntra lists ${page.counts.shops} shops, ${page.counts.products} products and ${page.counts.services} services in ${page.city.name}, ${page.state.name}.`,
      shops.length ? `Shops include ${shops.slice(0, 4).map((s) => s.name).join(', ')}.` : null,
    ].filter(Boolean),
    faqSeeds: [[`How many shops are on Buyntra in ${page.city.name}?`, `${category ? page.category.shopCount : page.counts.shops}.`]],
    names: [page.city.name, page.state.name, label, ...shops.map((s) => s.name), ...links.map((l) => l.title)],
    links,
    eligibility: { ok: !reasons.length, reasons },
    sourceUpdatedAt: null,
  });
};

// ── Comparison ───────────────────────────────────────────────────────────────
const COMPARE_FIELDS = {
  products: (i) => compact({ name: i.name, brand: i.brand, price: Number(i.price) > 0 ? inr(i.price) : undefined, packSize: i.unit ? `${i.unit}` : undefined, category: i.meta?.catalogSubcategoryName || i.meta?.catalogCategoryName, shop: i.shop?.name, city: i.shop?.address?.city, specifications: specsOf(i).slice(0, 15) }),
  services: (i) => compact({ name: i.name, price: i.effectivePrice || i.basePrice ? inr(i.effectivePrice || i.basePrice) : undefined, duration: i.durationMinutes ? `${i.durationMinutes} minutes` : undefined, provider: i.shop?.name, city: i.shop?.address?.city || i.address?.city }),
  shops: (i) => compact({ name: i.name, category: humanize(i.businessCategory), city: i.address?.city, homeDelivery: i.isDeliveryAvailable ? 'offered' : 'not offered', deliveryRadius: i.deliveryRadius ? `${i.deliveryRadius} km` : undefined }),
};
const comparisonSheet = async (key) => {
  const [type, idList] = String(key).split(':');
  const ids = (idList || '').split('-vs-');
  if (!COMPARE_FIELDS[type] || ids.length < 2 || ids.length > 4 || !ids.every((i) => mongoose.isValidObjectId(i))) throw new AppError('Comparison not found', 404);
  const data = await comparisonService.compare(type, ids);
  if (!data?.items || data.items.length < 2) throw new AppError('Comparison not found', 404);
  const items = data.items.map(COMPARE_FIELDS[type]);
  return sheet({
    entity: { type: 'comparison', id: key, path: `/compare/${type}/${ids.join('-vs-')}`, name: items.map((i) => i.name).join(' vs ') },
    facts: { compared: type, items },
    statements: items.map((i) => `${i.name}: ${Object.entries(i).filter(([k]) => k !== 'name' && k !== 'specifications').map(([k, v]) => `${k} ${v}`).join(', ')}.`),
    names: items.flatMap((i) => [i.name, i.brand, i.shop, i.provider, i.city]),
    links: [],
    eligibility: { ok: true, reasons: [] },
  });
};

// ── Research ─────────────────────────────────────────────────────────────────
const researchSheet = async (slug) => {
  const { report, snapshot } = await researchService.getPublished(slug);
  const r = snapshot.result;
  const facts = compact({
    title: report.title,
    summary: report.summary,
    dataPeriod: snapshot.period ? snapshot.period.label : `snapshot on ${snapshot.asOf}`,
    sources: snapshot.sources.map((s) => s.name),
    sample: (r.sample || []).map((s) => `${s.label}: ${s.value}`),
    findings: r.findings,
    tables: (r.tables || []).map((t) => ({ title: t.title, columns: t.columns.map((c) => c.label), rows: t.rows.map((row) => t.columns.map((c) => row[c.key])) })),
    comparison: r.comparison?.rows?.map((x) => `${x.metric}: ${x.previous} → ${x.current}${x.percent !== null ? ` (${x.percent}%)` : ''}`),
    methodology: r.methodology?.summary,
    limitations: r.limitations,
  });
  return sheet({
    entity: { type: 'research', id: slug, path: report.path, name: report.title },
    facts,
    statements: r.findings || [],
    names: [report.title, report.scope?.cityName, report.scope?.categoryName, ...(r.tables || []).flatMap((t) => t.rows.map((row) => row.label))],
    links: [],
    eligibility: { ok: Boolean(report.indexable), reasons: report.indexable ? [] : ['Only published, indexable research can be summarised.'] },
    sourceUpdatedAt: report.dateModified,
  });
};

const BUILDERS = { product: productSheet, shop: shopSheet, service: serviceSheet, category: categorySheet, location: locationSheet, comparison: comparisonSheet, research: researchSheet };

/** Fact sheet for an entity, or AppError 404 if it is not public. */
export const buildFactSheet = async (entityType, entityId) => {
  const build = BUILDERS[entityType];
  if (!build) throw new AppError('Unknown entity type', 400);
  return build(entityId);
};

// Real brand and city names, for spotting names the source does not contain.
let knownCache = null;
export const knownNames = async () => {
  if (knownCache && Date.now() - knownCache.at < 10 * 60 * 1000) return knownCache.value;
  const [brands, index] = await Promise.all([Brand.find({}).select('name').lean(), locationService.getIndex()]);
  const value = {
    brands: brands.map((b) => b.name).filter((n) => n && n.length >= 3),
    cities: index.states.flatMap((s) => s.cities.map((c) => c.name)),
  };
  knownCache = { at: Date.now(), value };
  return value;
};
