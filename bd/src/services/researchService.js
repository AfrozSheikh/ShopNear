/**
 * Original research: runs the fixed dataset calculations (config/research.js)
 * against the database, stores the results as versioned snapshots, and serves
 * published snapshots to the public pages.
 *
 * Expensive work happens only when an admin runs a calculation. Public requests
 * read a stored snapshot (and an in-memory cache of the published list), so
 * research pages never aggregate orders on a page view.
 */
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import Appointment from '../models/Appointment.js';
import ServiceCategory from '../models/ServiceCategory.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../models/catalog/CatalogSubcategory.js';
import ResearchReport from '../models/ResearchReport.js';
import ResearchSnapshot from '../models/ResearchSnapshot.js';
import AuditLog from '../models/AuditLog.js';
import AppError from '../utils/AppError.js';
import programmaticSeoService from './programmaticSeoService.js';
import { SHOP_STATUS, AUDIT_ACTIONS } from '../config/constants.js';
import { normalizeLocation, slugify } from '../utils/locations.js';
import {
  RESEARCH_STATUS, RESEARCH_DATASETS, RESEARCH_THRESHOLDS, RESEARCH_ORDER_STATUSES,
  RESEARCH_EXCLUDED_PAYMENT_STATUS, DATA_SOURCES, UNAVAILABLE_RESEARCH, PERIOD_PRESETS,
} from '../config/research.js';
import {
  resolvePeriod, previousPeriod, periodSummary, buildOrderDemand, buildListedPrices, buildShopLandscape,
  buildServiceBookings, qualityChecks, blockingChecks, snapshotToCsv, humanize, percentChange,
} from '../utils/research.js';

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
// Canonical site URL, as in sitemapService (read on use: .env loads after imports).
const siteUrl = () => (process.env.SEO_SITE_URL || 'https://www.buyntra.in').trim().replace(/\/+$/, '');
const CACHE_TTL_MS = 10 * 60 * 1000;
const NOT_IN_CATALOGUE = 'Not in catalogue';

const todayYmd = () => new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(new Date());
const monthsBetween = (from, to) => Math.max(0, (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth()));
const idStr = (v) => (v ? String(v) : null);

/** Text fields an admin can edit, and what each change means for the audit log. */
const EDITABLE = ['title', 'summary', 'researchQuestion', 'interpretation', 'extraLimitations'];

class ResearchService {
  constructor() {
    this.cache = null;
  }

  // Published list and sitemap change on publish/archive/edit. (Dynamic import:
  // sitemapService imports this module.)
  invalidate() {
    this.cache = null;
    import('./sitemapService.js').then((m) => { m.default.cache = null; }).catch(() => {});
  }

  // ── Scope helpers ──────────────────────────────────────────────────────────
  scopeLabel(scope = {}) {
    return `${scope.categoryName ? ` for ${scope.categoryName}` : ''}${scope.cityName ? ` in ${scope.cityName}` : ''}`;
  }

  /** Ids of shops located in the scope's city (any status, for historic orders). */
  async shopIdsInCity(scope, filter = {}) {
    const shops = await Shop.find(filter).select('address.city address.state').lean();
    return shops
      .filter((s) => {
        const loc = normalizeLocation(s.address || {});
        return loc && loc.state.slug === scope.stateSlug && loc.city.slug === scope.citySlug;
      })
      .map((s) => s._id);
  }

  async catalogNames() {
    const [cats, subs] = await Promise.all([
      CatalogCategory.find({}).select('name').lean(),
      CatalogSubcategory.find({}).select('name').lean(),
    ]);
    return new Map([...cats, ...subs].map((c) => [String(c._id), c.name]));
  }

  /**
   * Validates and fills in a scope from admin input: a catalogue category id
   * and/or a location from the location pages ("state/city" slugs).
   */
  async resolveScope({ catalogCategoryId, location } = {}, dataset) {
    const def = RESEARCH_DATASETS[dataset];
    const scope = { catalogCategoryId: null, categorySlug: null, categoryName: null, stateSlug: null, citySlug: null, cityName: null, stateName: null };
    if (catalogCategoryId) {
      if (!def.scopes.includes('category')) throw new AppError(`${def.title} cannot be limited to a product category.`, 400);
      if (!mongoose.isValidObjectId(catalogCategoryId)) throw new AppError('Invalid category.', 400);
      const cat = await CatalogCategory.findOne({ _id: catalogCategoryId, parentId: null }).select('name slug').lean();
      if (!cat) throw new AppError('Category not found.', 404);
      Object.assign(scope, { catalogCategoryId: cat._id, categorySlug: cat.slug, categoryName: cat.name });
    }
    if (location) {
      const [stateSlug, citySlug] = String(location).split('/');
      const shops = await Shop.find({}).select('address.city address.state').lean();
      const match = shops.map((s) => normalizeLocation(s.address || {})).find((l) => l && l.state.slug === stateSlug && l.city.slug === citySlug);
      if (!match) throw new AppError('No shops are recorded in that city.', 404);
      Object.assign(scope, { stateSlug, citySlug, cityName: match.city.name, stateName: match.state.name });
    }
    return scope;
  }

  // ── Calculations (admin-triggered only) ────────────────────────────────────
  async runOrderDemand(report, period, previous) {
    const { scope } = report;
    const match = {
      createdAt: { $gte: previous.startAt, $lt: period.endAt },
      status: { $in: RESEARCH_ORDER_STATUSES },
      paymentStatus: { $ne: RESEARCH_EXCLUDED_PAYMENT_STATUS },
    };
    if (scope.citySlug) match.shop = { $in: await this.shopIdsInCity(scope) };
    const groupField = scope.catalogCategoryId ? '$sub' : '$cat';

    const rows = await Order.aggregate([
      { $match: match },
      { $project: { customer: 1, shop: 1, createdAt: 1, items: { product: 1, quantity: 1, totalPrice: 1 } } },
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p', pipeline: [{ $project: { 'meta.catalogCategoryId': 1, 'meta.catalogSubcategoryId': 1 } }] } },
      { $addFields: { cat: { $toString: { $first: '$p.meta.catalogCategoryId' } }, sub: { $toString: { $first: '$p.meta.catalogSubcategoryId' } } } },
      ...(scope.catalogCategoryId ? [{ $match: { cat: String(scope.catalogCategoryId) } }] : []),
      {
        $group: {
          _id: {
            prev: { $lt: ['$createdAt', period.startAt] },
            month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: APP_TIMEZONE } },
            g: groupField,
          },
          orders: { $addToSet: '$_id' },
          customers: { $addToSet: '$customer' },
          shops: { $addToSet: '$shop' },
          units: { $sum: { $ifNull: ['$items.quantity', 0] } },
          value: { $sum: { $ifNull: ['$items.totalPrice', 0] } },
        },
      },
    ]).allowDiskUse(true);

    const names = await this.catalogNames();
    const label = (key) => (key && names.get(key)) || NOT_IN_CATALOGUE;
    const blank = (key) => ({ key, label: label(key), orders: new Set(), customers: new Set(), shops: new Set(), units: 0, value: 0 });
    const add = (target, r) => {
      r.orders.forEach((v) => target.orders.add(String(v)));
      r.customers.forEach((v) => target.customers.add(String(v)));
      r.shops.forEach((v) => target.shops.add(String(v)));
      target.units += r.units;
      target.value += r.value;
    };
    const current = new Map();
    const prior = new Map();
    const monthly = new Map();
    for (const r of rows) {
      const key = r._id.g && r._id.g !== 'null' ? r._id.g : null;
      const groups = r._id.prev ? prior : current;
      if (!groups.has(key)) groups.set(key, blank(key));
      add(groups.get(key), r);
      if (!r._id.prev) {
        if (!monthly.has(r._id.month)) monthly.set(r._id.month, { month: r._id.month, ...blank(null) });
        add(monthly.get(r._id.month), r);
      }
    }
    const first = await Order.findOne({ status: { $in: RESEARCH_ORDER_STATUSES } }).sort({ createdAt: 1 }).select('createdAt').lean();
    return buildOrderDemand({
      period,
      previous,
      current: [...current.values()].map((g) => ({ ...g, key: g.key || 'none' })),
      prior: [...prior.values()].map((g) => ({ ...g, key: g.key || 'none' })),
      monthly: [...monthly.values()],
      groupNoun: scope.catalogCategoryId ? 'subcategory' : 'category',
      scopeLabel: this.scopeLabel(scope),
      historyMonths: first ? monthsBetween(first.createdAt, period.endAt) : 0,
    });
  }

  async runListedPrices(report) {
    const { scope } = report;
    const { match } = await programmaticSeoService.publicProductMatch();
    if (scope.citySlug) match.shop = { $in: await this.shopIdsInCity(scope, { status: SHOP_STATUS.APPROVED, isActive: true }) };
    if (scope.catalogCategoryId) match['meta.catalogCategoryId'] = { $in: [scope.catalogCategoryId, String(scope.catalogCategoryId)] };
    const groupField = scope.catalogCategoryId ? '$meta.catalogSubcategoryId' : '$meta.catalogCategoryId';

    const rows = await Product.aggregate([
      { $match: match },
      { $lookup: { from: 'inventories', localField: '_id', foreignField: 'product', as: 'inventory', pipeline: [{ $project: { availableQuantity: 1 } }] } },
      { $addFields: { inStock: { $gt: [{ $ifNull: [{ $first: '$inventory.availableQuantity' }, '$stock'] }, 0] } } },
      { $group: { _id: { $toString: groupField }, prices: { $push: '$price' }, shops: { $addToSet: '$shop' }, inStock: { $sum: { $cond: ['$inStock', 1, 0] } }, listings: { $sum: 1 } } },
    ]);
    const names = await this.catalogNames();
    return buildListedPrices({
      groups: rows.map((r) => ({
        key: r._id || 'none',
        label: (r._id && names.get(r._id)) || NOT_IN_CATALOGUE,
        prices: r.prices,
        shops: new Set(r.shops.map(String)),
        inStock: r.inStock,
        listings: r.listings,
      })),
      asOf: todayYmd(),
      groupNoun: scope.catalogCategoryId ? 'subcategory' : 'category',
      scopeLabel: this.scopeLabel(scope),
    });
  }

  async runShopLandscape(report, period) {
    const { scope } = report;
    const shops = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).select('businessCategory address.city address.state createdAt').lean();
    const monthOf = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit' }).format(d).slice(0, 7);
    const inScope = shops.filter((s) => {
      if (!scope.citySlug) return true;
      const loc = normalizeLocation(s.address || {});
      return loc && loc.state.slug === scope.stateSlug && loc.city.slug === scope.citySlug;
    });
    return buildShopLandscape({
      shops: inScope.map((s) => ({ category: s.businessCategory || 'other', joinedMonth: monthOf(s.createdAt) })),
      period,
      scopeLabel: this.scopeLabel(scope),
    });
  }

  async runServiceBookings(report, period, previous) {
    const { scope } = report;
    const match = { scheduledDate: { $gte: previous.start, $lte: period.end } };
    if (scope.citySlug) match.shop = { $in: await this.shopIdsInCity(scope) };
    const rows = await Appointment.aggregate([
      { $match: match },
      {
        $group: {
          _id: { prev: { $lt: ['$scheduledDate', period.start] }, month: { $substrBytes: ['$scheduledDate', 0, 7] }, g: '$serviceSnapshot.category', status: '$status' },
          bookings: { $addToSet: '$_id' },
          customers: { $addToSet: '$customer' },
          // Standalone providers have no shop; the service owner is then the provider.
          shops: { $addToSet: { $ifNull: ['$shop', '$service'] } },
        },
      },
    ]).allowDiskUse(true);
    const categories = await ServiceCategory.find({}).select('name slug').lean();
    const names = new Map(categories.map((c) => [c.slug, c.name]));
    const blank = (key) => ({ key, label: names.get(key) || humanize(key), bookings: new Set(), customers: new Set(), shops: new Set(), byStatus: {} });
    const add = (t, r) => {
      r.bookings.forEach((v) => t.bookings.add(String(v)));
      r.customers.forEach((v) => t.customers.add(String(v)));
      r.shops.forEach((v) => t.shops.add(String(v)));
      t.byStatus[r._id.status] = (t.byStatus[r._id.status] || 0) + r.bookings.length;
    };
    const current = new Map();
    const prior = new Map();
    const monthly = new Map();
    for (const r of rows) {
      const key = r._id.g || 'other';
      const groups = r._id.prev ? prior : current;
      if (!groups.has(key)) groups.set(key, blank(key));
      add(groups.get(key), r);
      if (!r._id.prev) {
        if (!monthly.has(r._id.month)) monthly.set(r._id.month, { month: r._id.month, ...blank('all') });
        add(monthly.get(r._id.month), r);
      }
    }
    const first = await Appointment.findOne({}).sort({ scheduledDate: 1 }).select('scheduledDate').lean();
    return buildServiceBookings({
      period,
      previous,
      current: [...current.values()],
      prior: [...prior.values()],
      monthly: [...monthly.values()],
      scopeLabel: this.scopeLabel(scope),
      historyMonths: first ? monthsBetween(new Date(`${first.scheduledDate}T00:00:00Z`), period.endAt) : 0,
    });
  }

  /** Key figures used to describe what changed between two versions. */
  keyFigures(snapshot) {
    const figures = {};
    for (const s of snapshot?.result?.sample || []) figures[s.label] = s.value;
    return figures;
  }

  // ── Admin: workflow ────────────────────────────────────────────────────────
  async audit(user, action, report, description, changes = null) {
    await AuditLog.log({
      user: { _id: user._id, email: user.email, role: user.role },
      action,
      entityType: 'ResearchReport',
      entityId: report._id,
      changes,
      description,
      metadata: { method: 'research' },
    });
  }

  async uniqueSlug(base, ignoreId = null) {
    const root = slugify(base).slice(0, 70) || 'research';
    for (let i = 0; i < 50; i += 1) {
      const slug = i ? `${root}-${i + 1}` : root;
      const clash = await ResearchReport.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) });
      if (!clash) return slug;
    }
    throw new AppError('Could not find a free URL for this report; change the title.', 409);
  }

  async create(input, user) {
    const def = RESEARCH_DATASETS[input.dataset];
    if (!def) throw new AppError('Unknown dataset.', 400);
    const scope = await this.resolveScope(input.scope || {}, input.dataset);
    const period = { preset: input.period?.preset || 'last_quarter', start: input.period?.start || null, end: input.period?.end || null };
    if (def.period) this.checkPeriod(period);
    const report = await ResearchReport.create({
      ...Object.fromEntries(EDITABLE.map((k) => [k, input[k] ?? ''])),
      slug: await this.uniqueSlug(input.slug || input.title),
      dataset: input.dataset,
      scope,
      period,
      createdBy: user._id,
      updatedBy: user._id,
    });
    await this.audit(user, AUDIT_ACTIONS.CREATE, report, `Research created: ${report.title}`, { after: { dataset: report.dataset, scope, period } });
    return report;
  }

  checkPeriod(period) {
    if (!PERIOD_PRESETS.includes(period.preset)) throw new AppError('Unknown period.', 400);
    try {
      return resolvePeriod(period);
    } catch (error) {
      throw new AppError(error.message, 400);
    }
  }

  async update(id, input, user) {
    const report = await this.getReportOr404(id);
    if (report.status === RESEARCH_STATUS.ARCHIVED) throw new AppError('Archived research cannot be edited.', 400);
    const before = report.toObject();
    const changed = [];
    for (const k of EDITABLE) {
      if (input[k] !== undefined && input[k] !== report[k]) { report[k] = input[k]; changed.push(k); }
    }
    if (input.slug !== undefined && input.slug !== report.slug) {
      if (report.everPublished) throw new AppError('The URL of published research cannot change; existing links and citations depend on it.', 400);
      report.slug = await this.uniqueSlug(input.slug, report._id);
      changed.push('slug');
    }
    // Changing what is studied invalidates earlier calculations: back to draft.
    let studyChanged = false;
    if (input.period) {
      const period = { preset: input.period.preset, start: input.period.start || null, end: input.period.end || null };
      if (RESEARCH_DATASETS[report.dataset].period) this.checkPeriod(period);
      if (JSON.stringify(period) !== JSON.stringify({ preset: report.period.preset, start: report.period.start, end: report.period.end })) {
        report.period = period; changed.push('period'); studyChanged = true;
      }
    }
    if (input.scope) {
      const scope = await this.resolveScope(input.scope, report.dataset);
      if (String(scope.catalogCategoryId) !== String(report.scope.catalogCategoryId) || scope.citySlug !== report.scope.citySlug || scope.stateSlug !== report.scope.stateSlug) {
        if (report.everPublished) throw new AppError('Published research cannot change what it studies. Create a new report instead.', 400);
        report.scope = scope; changed.push('scope'); studyChanged = true;
      }
    }
    if (!changed.length) return report;
    if (studyChanged && report.status === RESEARCH_STATUS.REVIEW) report.status = RESEARCH_STATUS.DRAFT;
    // Text shown on a published page changed: that page was modified.
    if (report.status === RESEARCH_STATUS.PUBLISHED && changed.some((k) => EDITABLE.includes(k))) report.dateModified = new Date();
    report.updatedBy = user._id;
    await report.save();
    this.invalidate();
    await this.audit(user, AUDIT_ACTIONS.UPDATE, report, `Research updated (${changed.join(', ')}): ${report.title}`, {
      before: Object.fromEntries(changed.map((k) => [k, before[k]])),
      after: Object.fromEntries(changed.map((k) => [k, report[k]])),
    });
    return report;
  }

  /** Runs the calculation and stores it as a new version. Never publishes. */
  async generate(id, user) {
    const report = await this.getReportOr404(id);
    if (report.status === RESEARCH_STATUS.ARCHIVED) throw new AppError('Archived research cannot be recalculated.', 400);
    const def = RESEARCH_DATASETS[report.dataset];
    const period = def.period ? this.checkPeriod(report.period) : null;
    const previous = period ? previousPeriod(period) : null;

    let result;
    if (report.dataset === 'order_demand') result = await this.runOrderDemand(report, period, previous);
    else if (report.dataset === 'listed_prices') result = await this.runListedPrices(report);
    else if (report.dataset === 'shop_landscape') result = await this.runShopLandscape(report, period);
    else if (report.dataset === 'service_bookings') result = await this.runServiceBookings(report, period, previous);

    const extra = report.extraLimitations?.trim();
    if (extra) result.limitations = [...result.limitations, ...extra.split(/\n+/).map((l) => l.trim()).filter(Boolean)];

    const published = report.publishedVersion
      ? await ResearchSnapshot.findOne({ report: report._id, version: report.publishedVersion }).lean()
      : null;
    const version = report.latestVersion + 1;
    const snapshot = {
      report: report._id,
      version,
      dataset: report.dataset,
      methodologyVersion: def.methodologyVersion,
      generatedAt: new Date(),
      generatedBy: user._id,
      scopeLabel: this.scopeLabel(report.scope).trim(),
      period: periodSummary(period),
      previousPeriod: periodSummary(previous),
      asOf: period ? null : todayYmd(),
      sources: def.sources.map((k) => DATA_SOURCES[k]),
      result,
    };
    // Change detection against the published version, for the reviewer.
    if (published) {
      const before = this.keyFigures(published);
      const after = this.keyFigures(snapshot);
      snapshot.changes = [...new Set([...Object.keys(before), ...Object.keys(after)])].map((label) => ({ label, ...percentChange(before[label], after[label]) }));
      if (published.methodologyVersion !== snapshot.methodologyVersion) snapshot.changes.push({ label: 'Methodology version', previous: published.methodologyVersion, current: snapshot.methodologyVersion });
      if (JSON.stringify(published.period) !== JSON.stringify(snapshot.period)) snapshot.changes.push({ label: 'Data period', previous: published.period?.label || published.asOf, current: snapshot.period?.label || snapshot.asOf });
    }
    snapshot.checks = qualityChecks({ report, snapshot, duplicates: await this.duplicatesOf(report) });
    const saved = await ResearchSnapshot.create(snapshot);

    report.latestVersion = version;
    report.updatedBy = user._id;
    await report.save();
    await this.audit(user, AUDIT_ACTIONS.UPDATE, report, `Research calculated (version ${version}${period ? `, ${period.label}` : ''}): ${report.title}`, {
      after: { version, period: snapshot.period?.label || snapshot.asOf, methodologyVersion: def.methodologyVersion, meetsMinimums: result.meetsMinimums },
    });
    return saved.toObject();
  }

  /** Published reports studying the same dataset, scope and period. */
  async duplicatesOf(report) {
    const others = await ResearchReport.find({
      _id: { $ne: report._id },
      status: RESEARCH_STATUS.PUBLISHED,
      dataset: report.dataset,
      'scope.categorySlug': report.scope.categorySlug,
      'scope.citySlug': report.scope.citySlug,
    }).select('slug period').lean();
    return others.filter((o) => JSON.stringify(o.period) === JSON.stringify(report.period) || !RESEARCH_DATASETS[report.dataset].period);
  }

  async setStatus(id, action, user, { version } = {}) {
    const report = await this.getReportOr404(id);
    const from = report.status;
    if (action === 'submit') {
      if (from !== RESEARCH_STATUS.DRAFT) throw new AppError('Only drafts can be sent for review.', 400);
      if (!report.latestVersion) throw new AppError('Run the calculation before sending for review.', 400);
      report.status = RESEARCH_STATUS.REVIEW;
    } else if (action === 'return') {
      if (from !== RESEARCH_STATUS.REVIEW) throw new AppError('Only research in review can be returned to draft.', 400);
      report.status = RESEARCH_STATUS.DRAFT;
    } else if (action === 'publish') {
      if (![RESEARCH_STATUS.REVIEW, RESEARCH_STATUS.PUBLISHED].includes(from)) throw new AppError('Research must be reviewed before it is published.', 400);
      const v = Number(version) || report.latestVersion;
      const snapshot = await ResearchSnapshot.findOne({ report: report._id, version: v }).lean();
      if (!snapshot) throw new AppError('That version does not exist.', 404);
      // Re-check now: text and other published reports may have changed since.
      const checks = qualityChecks({ report, snapshot, duplicates: await this.duplicatesOf(report) });
      const blocking = blockingChecks(checks);
      if (blocking.length) throw new AppError(`Cannot publish: ${blocking.map((c) => c.label + (c.detail ? ` (${c.detail})` : '')).join('; ')}.`, 400);
      const now = new Date();
      report.status = RESEARCH_STATUS.PUBLISHED;
      report.publishedVersion = v;
      report.datePublished = report.datePublished || now;
      report.dateModified = now;
      report.everPublished = true;
    } else if (action === 'archive') {
      if (from === RESEARCH_STATUS.ARCHIVED) return report;
      report.status = RESEARCH_STATUS.ARCHIVED;
    } else if (action === 'restore') {
      if (from !== RESEARCH_STATUS.ARCHIVED) throw new AppError('Only archived research can be restored.', 400);
      report.status = RESEARCH_STATUS.DRAFT;
    } else {
      throw new AppError('Unknown action.', 400);
    }
    report.updatedBy = user._id;
    await report.save();
    this.invalidate();
    await this.audit(user, action === 'publish' ? AUDIT_ACTIONS.APPROVE : AUDIT_ACTIONS.UPDATE, report,
      `Research ${action === 'publish' ? `published (version ${report.publishedVersion})` : action === 'submit' ? 'sent for review' : action === 'return' ? 'returned to draft' : `${action}d`}: ${report.title}`,
      { before: { status: from }, after: { status: report.status, publishedVersion: report.publishedVersion } });
    return report;
  }

  async remove(id, user) {
    const report = await this.getReportOr404(id);
    if (report.everPublished) throw new AppError('Published research is archived, not deleted, so its URL and citations keep working.', 400);
    await ResearchSnapshot.deleteMany({ report: report._id });
    await report.deleteOne();
    await this.audit(user, AUDIT_ACTIONS.DELETE, report, `Research draft deleted: ${report.title}`);
  }

  async getReportOr404(id) {
    if (!mongoose.isValidObjectId(id)) throw new AppError('Research not found.', 404);
    const report = await ResearchReport.findById(id);
    if (!report) throw new AppError('Research not found.', 404);
    return report;
  }

  // ── Admin: reads ───────────────────────────────────────────────────────────
  async adminList() {
    const reports = await ResearchReport.find({}).sort({ updatedAt: -1 }).lean();
    const latest = await ResearchSnapshot.aggregate([
      { $sort: { version: -1 } },
      { $group: { _id: '$report', version: { $first: '$version' }, checks: { $first: '$checks' }, period: { $first: '$period' }, asOf: { $first: '$asOf' }, generatedAt: { $first: '$generatedAt' } } },
    ]);
    const byReport = new Map(latest.map((s) => [String(s._id), s]));
    return reports.map((r) => {
      const s = byReport.get(String(r._id));
      const def = RESEARCH_DATASETS[r.dataset];
      let freshness = null;
      // Content refresh: a rolling period now resolves to newer months than
      // the published data, or a point-in-time snapshot is over 90 days old.
      if (r.status === RESEARCH_STATUS.PUBLISHED && s) {
        if (def.period && r.period.preset !== 'custom') {
          const now = resolvePeriod(r.period);
          if (s.period?.end && now.end > s.period.end) freshness = `Newer data available: ${now.label}`;
        } else if (!def.period && s.asOf && (Date.now() - new Date(s.asOf)) / 86400000 > 90) {
          freshness = `Snapshot is from ${s.asOf}; prices and stock change often`;
        }
      }
      return {
        ...r,
        datasetTitle: def?.title,
        latest: s ? { version: s.version, period: s.period, asOf: s.asOf, generatedAt: s.generatedAt, blocking: blockingChecks(s.checks || []).length } : null,
        updateCandidate: r.status === RESEARCH_STATUS.PUBLISHED && r.latestVersion > (r.publishedVersion || 0),
        freshness,
      };
    });
  }

  async adminGet(id) {
    const report = await this.getReportOr404(id);
    const snapshots = await ResearchSnapshot.find({ report: report._id }).sort({ version: -1 }).lean();
    const [latest] = snapshots;
    // Re-run the checklist on the latest version with the current text.
    const checks = latest ? qualityChecks({ report, snapshot: latest, duplicates: await this.duplicatesOf(report) }) : qualityChecks({ report, snapshot: null });
    return {
      report: report.toObject(),
      dataset: RESEARCH_DATASETS[report.dataset],
      checks,
      snapshots: snapshots.map(({ result, ...meta }) => ({ ...meta, meetsMinimums: result?.meetsMinimums })),
      latest: latest || null,
      url: `${siteUrl()}/research/${report.slug}`,
    };
  }

  async adminSnapshot(id, version) {
    const report = await this.getReportOr404(id);
    const snapshot = await ResearchSnapshot.findOne({ report: report._id, version: Number(version) }).lean();
    if (!snapshot) throw new AppError('Version not found.', 404);
    return snapshot;
  }

  async topics() {
    const [categories, locations] = await Promise.all([
      CatalogCategory.find({ isActive: true, parentId: null }).select('name slug').sort({ name: 1 }).lean(),
      this.cityOptions(),
    ]);
    return {
      datasets: Object.values(RESEARCH_DATASETS),
      unavailable: UNAVAILABLE_RESEARCH,
      thresholds: RESEARCH_THRESHOLDS,
      periods: PERIOD_PRESETS,
      sources: DATA_SOURCES,
      categories,
      locations,
    };
  }

  async cityOptions() {
    const shops = await Shop.find({}).select('address.city address.state').lean();
    const cities = new Map();
    for (const s of shops) {
      const loc = normalizeLocation(s.address || {});
      if (!loc) continue;
      const key = `${loc.state.slug}/${loc.city.slug}`;
      const c = cities.get(key) || { value: key, label: `${loc.city.name}, ${loc.state.name}`, shops: 0 };
      c.shops += 1;
      cities.set(key, c);
    }
    return [...cities.values()].sort((a, b) => b.shops - a.shops || a.label.localeCompare(b.label));
  }

  // ── Public ─────────────────────────────────────────────────────────────────
  publicSummary(r, snapshot) {
    return {
      title: r.title,
      slug: r.slug,
      path: `/research/${r.slug}`,
      summary: r.summary,
      dataset: r.dataset,
      datasetTitle: RESEARCH_DATASETS[r.dataset]?.title,
      scope: { categorySlug: r.scope.categorySlug, categoryName: r.scope.categoryName, stateSlug: r.scope.stateSlug, citySlug: r.scope.citySlug, cityName: r.scope.cityName, stateName: r.scope.stateName },
      period: snapshot?.period?.start ? { start: snapshot.period.start, end: snapshot.period.end, label: snapshot.period.label } : null,
      asOf: snapshot?.asOf || null,
      datePublished: r.datePublished,
      dateModified: r.dateModified,
      version: r.publishedVersion,
    };
  }

  async publishedList() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) return this.cache.reports;
    const reports = await ResearchReport.find({ status: RESEARCH_STATUS.PUBLISHED }).sort({ dateModified: -1 }).lean();
    if (!reports.length) {
      this.cache = { builtAt: Date.now(), reports: [] };
      return [];
    }
    const snapshots = await ResearchSnapshot.find({ $or: reports.map((r) => ({ report: r._id, version: r.publishedVersion })) })
      .select('report version period asOf result.meetsMinimums')
      .lean();
    const byReport = new Map(snapshots.map((s) => [String(s.report), s]));
    const list = reports
      .filter((r) => byReport.get(String(r._id))?.result?.meetsMinimums)
      .map((r) => this.publicSummary(r, byReport.get(String(r._id))));
    this.cache = { builtAt: Date.now(), reports: list };
    return list;
  }

  /** Published research, optionally only that matching a category and/or place. */
  async listPublished({ category, state, city, limit } = {}) {
    let reports = await this.publishedList();
    if (category) reports = reports.filter((r) => r.scope.categorySlug === category);
    if (state) reports = reports.filter((r) => r.scope.stateSlug === state);
    if (city) reports = reports.filter((r) => r.scope.citySlug === city);
    return limit ? reports.slice(0, limit) : reports;
  }

  async getPublished(slug) {
    const report = await ResearchReport.findOne({ slug, status: { $in: [RESEARCH_STATUS.PUBLISHED, RESEARCH_STATUS.ARCHIVED] }, everPublished: true }).lean();
    if (!report || !report.publishedVersion) throw new AppError('Research not found.', 404);
    const snapshot = await ResearchSnapshot.findOne({ report: report._id, version: report.publishedVersion }).lean();
    if (!snapshot) throw new AppError('Research not found.', 404);
    const versions = await ResearchSnapshot.find({ report: report._id, version: { $lte: report.publishedVersion } })
      .select('version generatedAt period asOf methodologyVersion').sort({ version: -1 }).lean();
    const related = (await this.publishedList())
      .filter((r) => r.slug !== report.slug)
      .map((r) => ({ r, score: (r.scope.citySlug && r.scope.citySlug === report.scope.citySlug ? 2 : 0) + (r.scope.categorySlug && r.scope.categorySlug === report.scope.categorySlug ? 2 : 0) + (r.dataset === report.dataset ? 1 : 0) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.r);
    const archived = report.status === RESEARCH_STATUS.ARCHIVED;
    return {
      report: {
        ...this.publicSummary(report, snapshot),
        researchQuestion: report.researchQuestion,
        interpretation: report.interpretation,
        archived,
        indexable: !archived && Boolean(snapshot.result?.meetsMinimums),
      },
      snapshot: {
        version: snapshot.version,
        methodologyVersion: snapshot.methodologyVersion,
        generatedAt: snapshot.generatedAt,
        scopeLabel: snapshot.scopeLabel,
        period: snapshot.period?.start ? snapshot.period : null,
        previousPeriod: snapshot.previousPeriod?.start ? snapshot.previousPeriod : null,
        asOf: snapshot.asOf,
        sources: snapshot.sources,
        result: snapshot.result,
      },
      // Published versions up to the current one (no data, just when and what).
      versions: versions.map((v) => ({ version: v.version, generatedAt: v.generatedAt, period: v.period?.label || null, asOf: v.asOf, methodologyVersion: v.methodologyVersion })),
      related,
    };
  }

  async csv(slug) {
    const { report, snapshot } = await this.getPublished(slug);
    return { filename: `buyntra-research-${report.slug}-v${snapshot.version}.csv`, body: snapshotToCsv({ title: report.title, url: `${siteUrl()}${report.path}`, snapshot }) };
  }

  async getSitemapEntries() {
    const reports = await this.publishedList();
    if (!reports.length) return [];
    const newest = reports.reduce((m, r) => (r.dateModified > m ? r.dateModified : m), reports[0].dateModified);
    return [{ path: '/research', lastmod: newest }, ...reports.map((r) => ({ path: r.path, lastmod: r.dateModified }))];
  }
}

export default new ResearchService();
