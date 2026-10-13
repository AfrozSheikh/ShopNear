import axios from './axios';
import {
  getDemoServices, getDemoShopServices, getDemoServiceById, getDemoSlots, isDemoId, mergeList, withFallback, DEMO_ENABLED,
} from '../demo/demoData';

export const servicesApi = {
  // Get all services for the logged-in owner (standalone + shop-linked)
  getMyServices: async (params = {}) => {
    const response = await axios.get('/services/owner/me', { params });
    return response.data;
  },

  // Create a standalone service (no shop required)
  createStandaloneService: async (formData) => {
    const response = await axios.post('/services', formData);
    return response.data;
  },

  // Get services for a shop (public)
  getShopServices: async (shopId, params = {}) => {
    if (DEMO_ENABLED && isDemoId(shopId)) {
      const services = getDemoShopServices(shopId);
      return { success: true, data: { services, pagination: { page: 1, pages: 1, total: services.length } } };
    }
    const response = await axios.get(`/services/shop/${shopId}`, { params });
    return response.data;
  },

  // Get a single service (public)
  getService: async (id) => {
    if (DEMO_ENABLED && isDemoId(id)) return { success: true, data: { service: getDemoServiceById(id) } };
    const response = await axios.get(`/services/${id}`);
    return response.data;
  },

  // Get available time slots for a service on a date
  // itemIds: options picked from the service's menu (their total length sets the slot size)
  getAvailableSlots: async (shopId, serviceId, date, itemIds = []) => {
    if (DEMO_ENABLED && isDemoId(serviceId)) return { success: true, data: { slots: getDemoSlots() } };
    const url = shopId
      ? `/services/shop/${shopId}/available-slots/${serviceId}`
      : `/services/available-slots/${serviceId}`;
    const params = { date };
    if (itemIds.length) params.items = itemIds.join(',');
    const response = await axios.get(url, { params });
    return response.data;
  },

  // Create a service linked to a shop (legacy — kept for backward compat)
  createService: async (shopId, formData) => {
    const response = await axios.post(`/services/shop/${shopId}`, formData);
    return response.data;
  },

  // Update a service
  updateService: async (id, formData) => {
    const response = await axios.patch(`/services/${id}`, formData);
    return response.data;
  },

  // Delete a service
  deleteService: async (id) => {
    const response = await axios.delete(`/services/${id}`);
    return response.data;
  },

  // Browse all services (public)
  getAllServices: async (params = {}) => {
    const res = await withFallback(
      async () => (await axios.get('/services', { params })).data,
      { data: { services: [] } }
    );
    if (!DEMO_ENABLED) return res;
    return mergeList(res, 'services', getDemoServices(params), params);
  },

  // Verify service (admin)
  verifyService: async (id, data) => {
    const response = await axios.patch(`/services/${id}/verify`, data);
    return response.data;
  },

  // Get active service categories (public)
  getCategories: async () => {
    const response = await axios.get('/services/categories');
    return response.data;
  },
};
