import axios from './axios';

export const deliveryApi = {
  // Every order on the platform, across all shops
  getOrders: async (params = {}) => {
    const response = await axios.get('/delivery/orders', { params });
    return response.data;
  },

  getOrder: async (orderId) => {
    const response = await axios.get(`/delivery/orders/${orderId}`);
    return response.data;
  },

  getStats: async () => {
    const response = await axios.get('/delivery/stats');
    return response.data;
  },

  // Advance an order through the delivery leg. The server decides what is
  // permitted; the UI only offers what it returned in `allowedTransitions`.
  updateStatus: async (orderId, status) => {
    const response = await axios.patch(`/delivery/orders/${orderId}/status`, { status });
    return response.data;
  },
};

export default deliveryApi;
