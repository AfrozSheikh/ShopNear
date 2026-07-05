import axios from './axios';

const getApiBaseUrl = () => {
  const rawUrl = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1") || 'http://localhost:3000/api/v1';
  if (typeof window !== 'undefined' && rawUrl.startsWith('/')) {
    return `${window.location.origin}${rawUrl}`;
  }
  return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl)
  ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2')
  : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;

export const shopCatalogApi = {
  getCategories: async (shopId, params = {}) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/categories`,
      { params }
    );
    return response.data;
  },
  getSubcategories: async (shopId, params = {}) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/subcategories`,
      { params }
    );
    return response.data;
  },
  getBrands: async (shopId, params = {}) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/brands`,
      { params }
    );
    return response.data;
  },
  getProductTypes: async (shopId, params = {}) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/product-types`,
      { params }
    );
    return response.data;
  },
  searchProducts: async (shopId, params = {}) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/products/search`,
      { params }
    );
    return response.data;
  },
  getProductById: async (shopId, productId) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/catalog/products/${productId}`
    );
    return response.data;
  },
};

