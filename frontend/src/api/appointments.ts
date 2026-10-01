import axios from './axios';

export const appointmentsApi = {
  // Book an appointment (customer)
  createAppointment: async (data) => {
    const response = await axios.post('/appointments', data);
    return response.data;
  },

  // Get my appointments (customer)
  getMyAppointments: async (params = {}) => {
    const response = await axios.get('/appointments/my-appointments', { params });
    return response.data;
  },

  // Get all appointments across all owned shops (shop owner, no specific shopId needed)
  getOwnerAppointments: async (params = {}) => {
    const response = await axios.get('/appointments/owner-appointments', { params });
    return response.data;
  },

  // Bookings waiting for the provider to accept/decline, across all their
  // shops and standalone services (sidebar badge)
  getOwnerPendingCount: async () => {
    const response = await axios.get('/appointments/owner-pending-count');
    return response.data;
  },

  // Get shop appointments (shop owner)
  getShopAppointments: async (shopId, params = {}) => {
    const response = await axios.get(`/appointments/shop/${shopId}`, { params });
    return response.data;
  },

  // Get a single appointment
  getAppointment: async (id) => {
    const response = await axios.get(`/appointments/${id}`);
    return response.data;
  },

  // Confirm appointment (shop owner)
  confirmAppointment: async (id) => {
    const response = await axios.patch(`/appointments/${id}/confirm`);
    return response.data;
  },

  // Complete appointment (shop owner)
  completeAppointment: async (id) => {
    const response = await axios.patch(`/appointments/${id}/complete`);
    return response.data;
  },

  // Cancel appointment
  cancelAppointment: async (id, reason) => {
    const response = await axios.post(`/appointments/${id}/cancel`, { reason });
    return response.data;
  },

  // Rate appointment (customer)
  rateAppointment: async (id, rating, review) => {
    const response = await axios.post(`/appointments/${id}/rate`, { rating, review });
    return response.data;
  },
};

