import CatalogCategory from '../../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../models/catalog/CatalogSubcategory.js';
import AttributeDefinition from '../../models/catalog/AttributeDefinition.js';
import Brand from '../../models/catalog/Brand.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import ProductType from '../../models/catalog/ProductType.js';
import ProductVariant from '../../models/catalog/ProductVariant.js';
import ShopInventory from '../../models/inventory/ShopInventory.js';
import AppError from '../../utils/AppError.js';
import {
  escapeRegex,
  normalizeName,
  parsePagination,
  toObjectId,
} from '../../utils/catalog.js';

// Name search matches every whitespace-separated token anywhere in the name, so
// "basmati rice" finds "India Gate Basmati Rice 5 kg". SKU/barcode stay prefix
// matches; tags/aliases/keywords are plain contains matches.
export const buildProductSearchFilter = (query = {}) => {
  const filter = { isActive: true };
  if (query.categoryId) {
    filter.categoryId = query.categoryId;
  }
  if (query.subcategoryId) {
    filter.subcategoryId = query.subcategoryId;
  }
  if (query.brandId) {
    filter.brandId = query.brandId;
  }
  if (query.masterProductId) {
    filter._id = query.masterProductId;
  }
  if (query.productTypeId) {
    filter.productTypeId = query.productTypeId;
  }

  const rawSearch = (query.q ?? '').toString().trim();
  if (rawSearch) {
    const tokens = normalizeName(rawSearch).split(' ').filter(Boolean);
    const identifierRegex = new RegExp(`^${escapeRegex(rawSearch)}`, 'i');
    const keywordRegex = new RegExp(escapeRegex(rawSearch), 'i');
    filter.$or = [
      {
        $and: tokens.map((token) => ({
          normalizedName: new RegExp(escapeRegex(token), 'i'),
        })),
      },
      { 'identifiers.sku': identifierRegex },
      { 'identifiers.barcode': identifierRegex },
      { tags: keywordRegex },
      { aliases: keywordRegex },
      { searchKeywords: keywordRegex },
    ];
  }

  return filter;
};

class ShopCatalogService {
  async getCategories(query = {}) {
    const filter = { isActive: true, parentId: null };
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    return CatalogCategory.find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .lean();
  }

  async getSubcategories(query = {}) {
    const filter = { isActive: true };
    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    return CatalogSubcategory.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ sortOrder: 1, name: 1 })
      .lean();
  }

  async getBrands(query = {}) {
    const filter = { isActive: true };

    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    if (!query.categoryId && !query.subcategoryId) {
      return Brand.find(filter).sort({ name: 1 }).lean();
    }

    const productFilter = { isActive: true };
    if (query.categoryId) {
      productFilter.categoryId = toObjectId(query.categoryId);
    }
    if (query.subcategoryId) {
      productFilter.subcategoryId = toObjectId(query.subcategoryId);
    }

    const brandIds = await MasterProduct.distinct('brandId', productFilter);
    filter._id = { $in: brandIds.filter(Boolean) };

    return Brand.find(filter).sort({ name: 1 }).lean();
  }

  async getProductTypes(query = {}) {
    const filter = { isActive: true };
    if (query.categoryId) {
      filter.categoryId = query.categoryId;
    }
    if (query.subcategoryId) {
      filter.subcategoryId = query.subcategoryId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    return ProductType.find(filter)
      .populate('categoryId', 'name slug')
      .populate('subcategoryId', 'name slug categoryId')
      .sort({ sortOrder: 1, name: 1 })
      .lean();
  }

  async getAttributeDefinitions(query = {}) {
    const filter = { isActive: true, isFilterable: true };
    if (query.productTypeId) {
      filter.productTypeId = query.productTypeId;
    }
    if (query.search) {
      const regex = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: regex }, { key: regex }];
    }

    return AttributeDefinition.find(filter)
      .populate('productTypeId', 'name slug categoryId subcategoryId')
      .sort({ sortOrder: 1, name: 1 })
      .lean();
  }

  async searchProducts(query = {}, { shopId } = {}) {
    const { page, limit, skip } = parsePagination(query, {
      defaultLimit: 20,
      maxLimit: 100,
    });

    const filter = buildProductSearchFilter(query);

    const [products, total] = await Promise.all([
      MasterProduct.find(filter)
        .populate('categoryId', 'name slug')
        .populate('subcategoryId', 'name slug categoryId')
        .populate('productTypeId', 'name slug categoryId subcategoryId')
        .populate('brandId', 'name slug')
        .sort({ productName: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      MasterProduct.countDocuments(filter),
    ]);

    const inShopIds = shopId
      ? await this.getProductIdsFullyInShop(
          shopId,
          products.map((product) => product._id)
        )
      : new Set();

    return {
      products: products.map((product) => ({
        ...product,
        alreadyInShop: inShopIds.has(product._id.toString()),
      })),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
  }

  // A product counts as "in the shop" once it can't be added again without a 409:
  // a variant-less product needs its one stock row, a product with variants needs
  // a row for every active variant.
  async getProductIdsFullyInShop(shopId, masterProductIds = []) {
    if (masterProductIds.length === 0) {
      return new Set();
    }

    const [inventoryRows, variants] = await Promise.all([
      ShopInventory.find({
        shopId,
        masterProductId: { $in: masterProductIds },
      })
        .select('masterProductId productVariantId')
        .lean(),
      ProductVariant.find({
        masterProductId: { $in: masterProductIds },
        isActive: true,
      })
        .select('_id masterProductId')
        .lean(),
    ]);

    const stockedByProduct = new Map();
    for (const row of inventoryRows) {
      const key = row.masterProductId.toString();
      if (!stockedByProduct.has(key)) {
        stockedByProduct.set(key, new Set());
      }
      stockedByProduct
        .get(key)
        .add(row.productVariantId ? row.productVariantId.toString() : 'base');
    }

    const variantsByProduct = new Map();
    for (const variant of variants) {
      const key = variant.masterProductId.toString();
      variantsByProduct.set(key, [
        ...(variantsByProduct.get(key) || []),
        variant._id.toString(),
      ]);
    }

    const result = new Set();
    for (const [productId, stocked] of stockedByProduct) {
      const productVariants = variantsByProduct.get(productId) || [];
      const complete =
        productVariants.length === 0
          ? stocked.has('base')
          : productVariants.every((variantId) => stocked.has(variantId));
      if (complete) {
        result.add(productId);
      }
    }

    return result;
  }

  async getProductById(productId) {
    const product = await MasterProduct.findOne({
      _id: productId,
      isActive: true,
    })
      .populate('categoryId', 'name slug')
      .populate('subcategoryId', 'name slug categoryId')
      .populate('productTypeId', 'name slug categoryId subcategoryId')
      .populate('brandId', 'name slug')
      .lean();

    if (!product) {
      throw new AppError('Master product not found', 404);
    }

    const variants = await ProductVariant.find({
      masterProductId: product._id,
      isActive: true,
    })
      // Price order keeps sizes/quantities natural (1 kg → 5 kg → 10 kg) instead of
      // alphabetical (1 kg → 10 kg → 5 kg); _id keeps creation order for equal prices (S/M/L).
      .sort({ 'pricing.defaultPrice': 1, _id: 1 })
      .lean();

    return {
      ...product,
      variants,
    };
  }
}

export default new ShopCatalogService();
