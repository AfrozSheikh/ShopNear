import axios from './axios';
import { getDemoShops, getDemoProducts, mergeList, withFallback } from '../demo/demoData';

export const searchApi = {
  // Search shops
  searchShops: async (params) => {
    const res = await withFallback(
      async () => (await axios.get('/search/shops', { params })).data,
      { data: { shops: [] } }
    );
    return mergeList(res, 'shops', getDemoShops(params), params);
  },

  // Search products
  searchProducts: async (params) => {
    const res = await withFallback(
      async () => (await axios.get('/search/products', { params })).data,
      { data: { products: [] } }
    );
    return mergeList(res, 'products', getDemoProducts(params), params);
  },

  // Combined search
  combinedSearch: async (params) => {
    const res = await withFallback(
      async () => (await axios.get('/search/combined', { params })).data,
      { data: {} }
    );
    const data = res.data || {};
    const shops = getDemoShops(params);
    const products = getDemoProducts(params);
    return {
      ...res,
      data: {
        ...data,
        shops: [...(data.shops || []), ...shops],
        products: [...(data.products || []), ...products],
        totalShops: (data.totalShops || 0) + shops.length,
        totalProducts: (data.totalProducts || 0) + products.length,
      },
    };
  },

  // Get suggestions
  getSuggestions: async (params) => {
    const response = await axios.get('/search/suggestions', { params });
    return response.data;
  },

  // Get popular searches
  getPopularSearches: async (limit = 10) => {
    const response = await axios.get('/search/popular', { params: { limit } });
    return response.data;
  },
};