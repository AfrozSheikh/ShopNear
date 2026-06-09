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
};
