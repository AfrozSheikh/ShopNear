import axios from './axios';

export const inventoryApi = {
  // Get shop inventory
  getShopInventory: async (shopId, params = {}) => {
    const response = await axios.get(`/inventory/shop/${shopId}`, { params });
    return response.data;
  },

  // Get inventory by product
  getInventory: async (shopId, productId) => {
    const response = await axios.get(`/inventory/shop/${shopId}/product/${productId}`);
    return response.data;
  },

  // Update inventory — payload: { quantity, adjustmentType, reason? }
  updateInventory: async (shopId, productId, payload) => {
    const response = await axios.patch(`/inventory/shop/${shopId}/product/${productId}`, payload);
    return response.data;
  },

  // Bulk update inventory
  bulkUpdateInventory: async (shopId, updates) => {
    const response = await axios.post(`/inventory/shop/${shopId}/bulk`, { updates });
    return response.data;
  },

  // Get low stock alerts
  getLowStockAlerts: async (shopId) => {
    const response = await axios.get(`/inventory/shop/${shopId}/low-stock`);
    return response.data;
  },

  // Get inventory value
  getInventoryValue: async (shopId) => {
    const response = await axios.get(`/inventory/shop/${shopId}/value`);
    return response.data;
  },

  // Set low stock threshold
  setLowStockThreshold: async (shopId, productId, threshold) => {
    const response = await axios.patch(
      `/inventory/shop/${shopId}/product/${productId}/threshold`,
      { threshold }
    );
    return response.data;
  },

  // Transfer inventory
  transferInventory: async (shopId, data) => {
    const response = await axios.post(`/inventory/shop/${shopId}/transfer`, data);
    return response.data;
  },
};
