import axios from './axios';

export const searchApi = {
  // Search shops
  searchShops: async (params) => {
    const response = await axios.get('/search/shops', { params });
    return response.data;
  },

  // Search products
  searchProducts: async (params) => {
    const response = await axios.get('/search/products', { params });
    return response.data;
  },

  // Combined search
  combinedSearch: async (params) => {
    const response = await axios.get('/search/combined', { params });
    return response.data;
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
