import axios from './axios';

// Razorpay Route "Account" area for shop owners — onboarding a linked account,
// submitting bank/KYC details, and viewing routed settlements.
export const accountApi = {
  // Current onboarding / payout status for a shop
  getAccount: async (shopId) => {
    const response = await axios.get(`/shops/${shopId}/account`);
    return response.data;
  },

  // Start onboarding: create the linked account + stakeholder + route product
  onboard: async (shopId, payload) => {
    const response = await axios.post(`/shops/${shopId}/account/onboard`, payload);
    return response.data;
  },

  // Submit / update the settlement bank account
  updateBank: async (shopId, payload) => {
    const response = await axios.patch(`/shops/${shopId}/account/bank`, payload);
    return response.data;
  },

  // Upload a KYC / business document (multipart)
  uploadDocument: async (shopId, formData) => {
    const response = await axios.post(`/shops/${shopId}/account/documents`, formData);
    return response.data;
  },

  // Re-sync status from Razorpay
  refresh: async (shopId) => {
    const response = await axios.post(`/shops/${shopId}/account/refresh`);
    return response.data;
  },

  // Routed payments / settlements for this shop
  getTransactions: async (shopId, params = {}) => {
    const response = await axios.get(`/shops/${shopId}/account/transactions`, { params });
    return response.data;
  },
};
