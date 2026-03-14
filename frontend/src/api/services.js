import axios from './axios';

export const servicesApi = {
  // Get services for a shop (public)
  getShopServices: async (shopId, params = {}) => {
    const response = await axios.get(`/services/shop/${shopId}`, { params });
    return response.data;
  },

  // Get a single service (public)
  getService: async (id) => {
    const response = await axios.get(`/services/${id}`);
    return response.data;
  },

  // Get available time slots for a service on a date (public)
  getAvailableSlots: async (shopId, serviceId, date) => {
    const response = await axios.get(`/services/shop/${shopId}/available-slots/${serviceId}`, {
      params: { date },
    });
    return response.data;
  },

  // Create a service (shop owner)
  createService: async (shopId, formData) => {
    const response = await axios.post(`/services/shop/${shopId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Update a service (shop owner)
  updateService: async (id, formData) => {
    const response = await axios.patch(`/services/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  // Delete a service (shop owner)
  deleteService: async (id) => {
    const response = await axios.delete(`/services/${id}`);
    return response.data;
  },

  // Browse all services (no location required)
  getAllServices: async (params = {}) => {
    const response = await axios.get('/services', { params });
    return response.data;
  },
};
