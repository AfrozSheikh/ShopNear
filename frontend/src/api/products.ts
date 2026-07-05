import axios from './axios';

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
    const response = await axios.get(`/products/shop/${shopId}`, { params });
    return response.data;
  },

  // Get product by ID
  getProductById: async (id) => {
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
    const response = await axios.get('/products/search', { params });
    return response.data;
  },

  // Browse all products (no location required)
  getAllProducts: async (params = {}) => {
    const response = await axios.get('/products', { params });
    return response.data;
  },

  // Get trending items — area-wise + platform-wide in one call
  getTrending: async (params = {}) => {
    const response = await axios.get('/trending', { params });
    return response.data;
  },
};
