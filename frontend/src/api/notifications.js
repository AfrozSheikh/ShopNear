import axios from './axios';

export const notificationsApi = {
  // List notifications for the logged-in user (type: all | order | payment | shop)
  getNotifications: async (params = {}) => {
    const response = await axios.get('/notifications', { params });
    return response.data;
  },

  getUnreadCount: async () => {
    const response = await axios.get('/notifications/unread-count', {
      skipErrorToast: true,
    });
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await axios.patch(`/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await axios.post('/notifications/mark-all-read');
    return response.data;
  },

  clearAll: async () => {
    const response = await axios.delete('/notifications/clear-all');
    return response.data;
  },
};
