import axios from './axios';
import { withFallback } from '../demo/demoData';

// Search shows real listings only; demo samples never mix into results.

export const searchApi = {
  // Search shops
  searchShops: async (params) => {
    return withFallback(
      async () => (await axios.get('/search/shops', { params })).data,
      { data: { shops: [] } }
    );
  },

  // Search products
  searchProducts: async (params) => {
    return withFallback(
      async () => (await axios.get('/search/products', { params })).data,
      { data: { products: [] } }
    );
  },

  // Combined search
  combinedSearch: async (params) => {
    return withFallback(
      async () => (await axios.get('/search/combined', { params })).data,
      { data: { shops: [], products: [], totalShops: 0, totalProducts: 0 } }
    );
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
