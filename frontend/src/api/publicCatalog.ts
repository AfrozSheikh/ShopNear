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

export const publicCatalogApi = {
  getCategories: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/categories`, { params });
    return response.data;
  },
  getSubcategories: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/subcategories`, { params });
    return response.data;
  },
  getProducts: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/products`, { params });
    return response.data;
  },
  getProductById: async (productId) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/products/${productId}`);
    return response.data;
  },
  getProductTypes: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/product-types`, { params });
    return response.data;
  },
  getAttributes: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/catalog/attributes`, { params });
    return response.data;
  },
};

