import axios from './axios';

export const paymentsApi = {
  // Verify payment
  verifyPayment: async (paymentData) => {
    const response = await axios.post('/payments/verify', paymentData);
    return response.data;
  },

  abandonPayment: async (payload) => {
    const response = await axios.post('/payments/abandon', payload);
    return response.data;
  },

  // Download invoice PDF for an order
  downloadInvoice: async (orderId) => {
    return axios.get(`/orders/${orderId}/invoice`, {
      responseType: 'blob',
    });
  },

  // Get payment by ID
  getPaymentById: async (id) => {
    const response = await axios.get(`/payments/${id}`);
    return response.data;
  },

  // Get my payments
  getMyPayments: async (params = {}) => {
    const response = await axios.get('/payments/my-payments', { params });
    return response.data;
  },

  // Get payment statistics
  getPaymentStatistics: async (shopId, period) => {
    const response = await axios.get(`/payments/shop/${shopId}/statistics`, { params: { period } });
    return response.data;
  },

  // Process refund (admin)
  processRefund: async (paymentId, reason) => {
    const response = await axios.post(`/payments/${paymentId}/refund`, { reason });
    return response.data;
  },
};

