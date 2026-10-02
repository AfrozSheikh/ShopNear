/**
 * Product category pages (/products/c/<category>[/<subcategory>]) as the
 * search-facing site sees them: how many publicly visible products from
 * approved, active shops each one lists, and whether that is enough to index
 * it (utils/seoRules.js categoryIndexable). One aggregation, cached and dropped
 * whenever listings change, shared by the sitemap, the catalogue API's
 * `indexable` flags and the programmatic-SEO audit so the three always agree.
 */
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import CatalogCategory from '../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../models/catalog/CatalogSubcategory.js';
import productProjectionService from './projections/productProjectionService.js';
import { SHOP_STATUS } from '../config/constants.js';
import { categoryIndexable } from '../utils/seoRules.js';
import { onListingsChanged } from '../utils/listingEvents.js';

const CACHE_TTL_MS = 10 * 60 * 1000;

// Mirrors categoryPath() in frontend/src/utils/catalogUrls.js.
export const categoryPath = (categorySlug, subcategorySlug) =>
  `/products/c/${encodeURIComponent(categorySlug)}` +
  (subcategorySlug ? `/${encodeURIComponent(subcategorySlug)}` : '');

const later = (a, b) => (!a || (b && b > a) ? b : a);

class CatalogSeoService {
  constructor() {
    this.cache = null;
    this.buildPromise = null;
    this.generation = 0;
    onListingsChanged(() => {
      this.cache = null;
      this.generation += 1;
    });
  }

  async collect() {
    const shopIds = await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }).distinct('_id');
    await productProjectionService.ensureBackfillCoverage();
    const visibilityMatch = await productProjectionService.getPublicProductVisibilityMatch();

    const [rows, categories, subcategories] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true, shop: { $in: shopIds }, ...visibilityMatch, 'meta.catalogCategoryId': { $ne: null } } },
        {
          $group: {
            _id: { category: '$meta.catalogCategoryId', subcategory: '$meta.catalogSubcategoryId' },
            count: { $sum: 1 },
            shops: { $addToSet: '$shop' },
            updatedAt: { $max: '$updatedAt' },
          },
        },
      ]),
      CatalogCategory.find({ isActive: true, parentId: null }).select('slug name sortOrder').sort({ sortOrder: 1, name: 1 }).lean(),
      CatalogSubcategory.find({ isActive: true }).select('slug name categoryId sortOrder').sort({ sortOrder: 1, name: 1 }).lean(),
    ]);

    const pages = categories.map((category) => {
      const own = rows.filter((r) => String(r._id.category) === String(category._id));
      const productCount = own.reduce((n, r) => n + r.count, 0);
      const shopCount = new Set(own.flatMap((r) => r.shops.map(String))).size;
      const subs = subcategories
        .filter((s) => String(s.categoryId) === String(category._id))
        .map((sub) => {
          const subRows = own.filter((r) => String(r._id.subcategory) === String(sub._id));
          const count = subRows.reduce((n, r) => n + r.count, 0);
          return {
            _id: String(sub._id),
            slug: sub.slug,
            name: sub.name,
            path: sub.slug && category.slug ? categoryPath(category.slug, sub.slug) : null,
            productCount: count,
            shopCount: new Set(subRows.flatMap((r) => r.shops.map(String))).size,
            updatedAt: subRows.reduce((m, r) => later(m, r.updatedAt), null),
            // All of the parent's products: the parent page is the one to index.
            duplicateOfParent: count > 0 && count >= productCount,
            indexable: Boolean(sub.slug) && categoryIndexable({ productCount: count, parentProductCount: productCount }),
          };
        });
      return {
        _id: String(category._id),
        slug: category.slug,
        name: category.name,
        path: category.slug ? categoryPath(category.slug) : null,
        productCount,
        shopCount,
        updatedAt: own.reduce((m, r) => later(m, r.updatedAt), null),
        indexable: Boolean(category.slug) && categoryIndexable({ productCount }),
        subcategories: subs,
      };
    });

    return { builtAt: Date.now(), categories: pages };
  }

  async getPages() {
    if (this.cache && Date.now() - this.cache.builtAt < CACHE_TTL_MS) return this.cache;
    if (!this.buildPromise) {
      const generation = this.generation;
      this.buildPromise = this.collect()
        .then((result) => {
          if (generation === this.generation) this.cache = result;
          return result;
        })
        .finally(() => { this.buildPromise = null; });
    }
    return this.buildPromise;
  }

  /** id → indexable, for categories and subcategories alike. */
  async indexableById() {
    const { categories } = await this.getPages();
    const map = new Map();
    for (const c of categories) {
      map.set(c._id, c.indexable);
      for (const s of c.subcategories) map.set(s._id, s.indexable);
    }
    return map;
  }

  /** Sitemap entries: indexable category and subcategory pages only. */
  async sitemapEntries() {
    const { categories } = await this.getPages();
    return categories.flatMap((c) => [
      ...(c.indexable ? [{ path: c.path, updatedAt: c.updatedAt }] : []),
      ...c.subcategories.filter((s) => s.indexable).map((s) => ({ path: s.path, updatedAt: s.updatedAt })),
    ]);
  }
}

export default new CatalogSeoService();
