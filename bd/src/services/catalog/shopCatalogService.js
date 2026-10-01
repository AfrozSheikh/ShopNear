import CatalogCategory from '../../models/catalog/CatalogCategory.js';
import CatalogSubcategory from '../../models/catalog/CatalogSubcategory.js';
import AttributeDefinition from '../../models/catalog/AttributeDefinition.js';
import Brand from '../../models/catalog/Brand.js';
import MasterProduct from '../../models/catalog/MasterProduct.js';
import ProductType from '../../models/catalog/ProductType.js';
import ProductVariant from '../../models/catalog/ProductVariant.js';
import AppError from '../../utils/AppError.js';
import {
  escapeRegex,
  normalizeName,
  parsePagination,
  toObjectId,
} from '../../utils/catalog.js';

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

  async searchProducts(query = {}) {
    const { page, limit, skip } = parsePagination(query, {
      defaultLimit: 20,
      maxLimit: 100,
    });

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
    if (query.q) {
      const normalizedSearch = normalizeName(query.q);
      const prefixRegex = new RegExp(`^${escapeRegex(normalizedSearch)}`);
      const identifierRegex = new RegExp(`^${escapeRegex(query.q.trim())}`, 'i');
      const keywordRegex = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [
        { normalizedName: prefixRegex },
        { 'identifiers.sku': identifierRegex },
        { 'identifiers.barcode': identifierRegex },
        { tags: keywordRegex },
        { aliases: keywordRegex },
        { searchKeywords: keywordRegex },
      ];
    }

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

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit) || 1,
      },
    };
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
