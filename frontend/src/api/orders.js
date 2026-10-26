import axios from './axios';

export const ordersApi = {
  // Create order
  createOrder: async (orderData) => {
    const response = await axios.post('/orders', orderData);
    return response.data;
  },

  // Checkout preview: items, tax, delivery charge for the distance and whether
  // the shop is taking orders right now. Places nothing.
  quoteOrder: async (quoteData) => {
    const response = await axios.post('/orders/quote', quoteData);
    return response.data;
  },

  // Get my orders
  getMyOrders: async (params = {}) => {
    const response = await axios.get('/orders/my-orders', { params });
    return response.data;
  },

  // Get shop orders
  getShopOrders: async (shopId, params = {}) => {
    const response = await axios.get(`/orders/shop/${shopId}`, { params });
    return response.data;
  },

  // Get order by ID
  getOrderById: async (id) => {
    const response = await axios.get(`/orders/${id}`);
    return response.data;
  },

  // Accept order
  acceptOrder: async (orderId, shopId) => {
    const response = await axios.patch(`/orders/${orderId}/shop/${shopId}/accept`);
    return response.data;
  },

  // Reject order
  rejectOrder: async (orderId, shopId, reason) => {
    const response = await axios.patch(`/orders/${orderId}/shop/${shopId}/reject`, { reason });
    return response.data;
  },

  // Complete order
  completeOrder: async (orderId, shopId) => {
    const response = await axios.patch(`/orders/${orderId}/shop/${shopId}/complete`);
    return response.data;
  },

  // Cancel order
  cancelOrder: async (orderId, reason) => {
    const response = await axios.patch(`/orders/${orderId}/cancel`, { reason });
    return response.data;
  },

  // Get order statistics
  getOrderStatistics: async (shopId, period) => {
    const response = await axios.get(`/orders/shop/${shopId}/statistics`, { params: { period } });
    return response.data;
  },

  // Rate order
  rateOrder: async (orderId, rating, review) => {
    const response = await axios.post(`/orders/${orderId}/rate`, { rating, review });
    return response.data;
  },

  // Update fulfillment status (shop owner advances order through lifecycle)
  updateFulfillmentStatus: async (orderId, shopId, status) => {
    const response = await axios.patch(`/orders/${orderId}/shop/${shopId}/fulfillment-status`, { status });
    return response.data;
  },

  // Quote or revise the expected delivery time (shop owner).
  // payload: { estimatedMinutes } or { expectedAt: ISO string }
  setDeliveryTime: async (orderId, shopId, payload) => {
    const response = await axios.patch(`/orders/${orderId}/shop/${shopId}/delivery-time`, payload);
    return response.data;
  },

  // Record a collected payment against an order (shop owner)
  recordOrderPayment: async (orderId, shopId, paymentData) => {
    const response = await axios.post(`/orders/${orderId}/shop/${shopId}/payments`, paymentData);
    return response.data;
  },

  // Get public order by delivery token (no auth required)
  getPublicDeliveryOrder: async (token) => {
    const response = await axios.get(`/delivery/public/${token}`);
    return response.data;
  },

  // Verify delivery OTP using token (no auth required)
  verifyPublicDeliveryOtp: async (token, otp) => {
    const response = await axios.post(`/delivery/public/${token}/verify`, { otp });
    return response.data;
  },
};
