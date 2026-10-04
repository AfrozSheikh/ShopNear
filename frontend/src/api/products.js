import axios from './axios';
import {
  getDemoProducts, getDemoShopProducts, getDemoProductById, isDemoId, mergeList, withFallback, DEMO_ENABLED,
} from '../demo/demoData';

export const productsApi = {
  // Create product
  createProduct: async (shopId, formData) => {
    const response = await axios.post(`/products/shop/${shopId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Get shop products
  getShopProducts: async (shopId, params = {}) => {
    if (DEMO_ENABLED && isDemoId(shopId)) {
      const products = getDemoShopProducts(shopId);
      return { success: true, data: { products, pagination: { page: 1, pages: 1, total: products.length } } };
    }
    const response = await axios.get(`/products/shop/${shopId}`, { params });
    return response.data;
  },

  // Get product by ID
  getProductById: async (id) => {
    if (DEMO_ENABLED && isDemoId(id)) return { success: true, data: { product: getDemoProductById(id) } };
    const response = await axios.get(`/products/${id}`);
    return response.data;
  },

  // Update product
  updateProduct: async (id, formData) => {
    const response = await axios.patch(`/products/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Delete product
  deleteProduct: async (id) => {
    const response = await axios.delete(`/products/${id}`);
    return response.data;
  },

  // Bulk upsert products
  bulkUpsertProducts: async (shopId, products) => {
    const response = await axios.post(`/products/shop/${shopId}/bulk`, { products });
    return response.data;
  },

  // Search products
  searchProducts: async (params) => {
    const res = await withFallback(
      async () => (await axios.get('/products/search', { params })).data,
      { data: { products: [] } }
    );
    if (!DEMO_ENABLED) return res;
    return mergeList(res, 'products', getDemoProducts(params), params);
  },

  // Browse all products (no location required)
  getAllProducts: async (params = {}) => {
    const res = await withFallback(
      async () => (await axios.get('/products', { params })).data,
      { data: { products: [] } }
    );
    if (!DEMO_ENABLED) return res;
    return mergeList(res, 'products', getDemoProducts(params), params);
  },

  // Get trending items — area-wise + platform-wide in one call
  getTrending: async (params = {}) => {
    const res = await withFallback(
      async () => (await axios.get('/trending', { params })).data,
      { data: { area: [], platform: [] } }
    );
    if (!DEMO_ENABLED) return res;
    const demo = getDemoProducts(params).filter((p) => p.isInStock).slice(0, 8);
    const data = res.data || {};
    return {
      ...res,
      data: {
        ...data,
        area: data.area?.length ? [...data.area, ...demo] : data.area || [],
        platform: [...(data.platform || []), ...demo],
      },
    };
  },
};