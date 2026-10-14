import axios from './axios';

export const adminApi = {
  // Get dashboard stats
  getDashboardStats: async () => {
    const response = await axios.get('/admin/dashboard/stats');
    return response.data;
  },

  getAnalyticsOverview: async () => {
    const response = await axios.get('/admin/analytics/overview');
    return response.data;
  },

  // Get users
  getUsers: async (params = {}) => {
    const response = await axios.get('/admin/users', { params });
    return response.data;
  },

  // Update user status
  updateUserStatus: async (userId, isActive) => {
    const response = await axios.patch(`/admin/users/${userId}/status`, { isActive });
    return response.data;
  },

  // Get audit logs
  getAuditLogs: async (params = {}) => {
    const response = await axios.get('/admin/audit/logs', { params });
    return response.data;
  },

  // Get audit summary
  getAuditSummary: async (period) => {
    const response = await axios.get('/admin/audit/summary', { params: { period } });
    return response.data;
  },

  // Get system health
  getSystemHealth: async () => {
    const response = await axios.get('/admin/system/health');
    return response.data;
  },

  // Content review: recorded reviews of the hand-written pages
  getContentReviews: async () => {
    const response = await axios.get('/admin/content/reviews');
    return response.data;
  },

  // Record a review: { pageKey, status: 'fresh' | 'needs_update', notes, nextReviewAt }
  saveContentReview: async (review) => {
    const response = await axios.put('/admin/content/reviews', review);
    return response.data;
  },

  // Quality report for shop / product / service listings
  getContentHealth: async () => {
    const response = await axios.get('/admin/content/health');
    return response.data;
  },

  // Referral traffic: anonymous daily counters (bd/src/services/referralService.js)
  getReferralReport: async ({ days = 30, source = 'reddit' } = {}) => {
    const response = await axios.get('/admin/analytics/referrals', { params: { days, source } });
    return response.data;
  },

  // Programmatic SEO registry (templates, candidate pages, index decisions)
  getProgrammaticSeo: async () => {
    const response = await axios.get('/admin/seo/programmatic');
    return response.data;
  },

  // Cleanup old logs
  cleanupOldLogs: async (days = 90) => {
    const response = await axios.post('/admin/audit/cleanup', { days });
    return response.data;
  },

  // Get all shops (admin view)
  getAllShops: async (params = {}) => {
    const response = await axios.get('/admin/shops', { params });
    return response.data;
  },

  // Get all services (admin view)
  getAllServices: async (params = {}) => {
    const response = await axios.get('/admin/services', { params });
    return response.data;
  },

  // Delete user
  deleteUser: async (userId) => {
    const response = await axios.delete(`/admin/users/${userId}`);
    return response.data;
  },

  // Delete shop
  deleteShop: async (shopId) => {
    const response = await axios.delete(`/admin/shops/${shopId}`);
    return response.data;
  },

  // Delete service
  deleteService: async (serviceId) => {
    const response = await axios.delete(`/admin/services/${serviceId}`);
    return response.data;
  },

  // Service categories CRUD for admin
  getServiceCategories: async () => {
    const response = await axios.get('/services/categories/admin');
    return response.data;
  },

  createServiceCategory: async (data) => {
    const response = await axios.post('/services/categories', data);
    return response.data;
  },

  updateServiceCategory: async (id, data) => {
    const response = await axios.patch(`/services/categories/${id}`, data);
    return response.data;
  },

  deleteServiceCategory: async (id) => {
    const response = await axios.delete(`/services/categories/${id}`);
    return response.data;
  },

  // ── Read-only Observatory ──────────────────────────────────────────────────

  // Get full shop detail with stats
  getShopById: async (shopId) => {
    const response = await axios.get(`/admin/shops/${shopId}`);
    return response.data;
  },

  // Get orders for a specific shop
  getShopOrders: async (shopId, params = {}) => {
    const response = await axios.get(`/admin/shops/${shopId}/orders`, { params });
    return response.data;
  },

  // Get single order full detail
  getOrderById: async (orderId) => {
    const response = await axios.get(`/admin/orders/${orderId}`);
    return response.data;
  },

  // Get services for a specific shop
  getShopServices: async (shopId, params = {}) => {
    const response = await axios.get(`/admin/shops/${shopId}/services`, { params });
    return response.data;
  },

  // Get platform-wide orders
  getAllOrdersAdmin: async (params = {}) => {
    const response = await axios.get('/admin/orders', { params });
    return response.data;
  },

  // Get platform-wide service orders (appointment bookings); pass shopId to scope to one shop
  getAllAppointmentsAdmin: async (params = {}) => {
    const response = await axios.get('/admin/appointments', { params });
    return response.data;
  },

  // Get single service order full detail
  getAppointmentByIdAdmin: async (appointmentId) => {
    const response = await axios.get(`/admin/appointments/${appointmentId}`);
    return response.data;
  },
};
