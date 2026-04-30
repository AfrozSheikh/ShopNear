import axios from './axios';

export const shopsApi = {
  // Create shop
  createShop: async (formData) => {
    const response = await axios.post('/shops', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Get my shops
  getMyShops: async (params = {}) => {
    const response = await axios.get('/shops/owner/me', { params });
    return response.data;
  },

  // Get shop by ID
  getShopById: async (id) => {
    const response = await axios.get(`/shops/${id}`);
    return response.data;
  },

  // Update shop
  updateShop: async (id, formData) => {
    const response = await axios.patch(`/shops/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Delete shop
  deleteShop: async (id) => {
    const response = await axios.delete(`/shops/${id}`);
    return response.data;
  },

  // Search nearby shops
  searchNearbyShops: async (params) => {
    const response = await axios.get('/shops/search', { params });
    return response.data;
  },

  // Get shop statistics
  getShopStatistics: async (id) => {
    const response = await axios.get(`/shops/${id}/statistics`);
    return response.data;
  },

  getShopPendingSummary: async (id) => {
    const response = await axios.get(`/shops/${id}/pending-summary`);
    return response.data;
  },

  // Verify shop (admin)
  verifyShop: async (id, data) => {
    const response = await axios.patch(`/shops/${id}/verify`, data);
    return response.data;
  },

  // Get pending shops (admin)
  getPendingShops: async (params = {}) => {
    const response = await axios.get('/shops/admin/pending', { params });
    return response.data;
  },
};
