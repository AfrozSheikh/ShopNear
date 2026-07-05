import axios from './axios';

export const creditAccountsApi = {
  requestCreditAccount: async (payload) => {
    const response = await axios.post('/credit-accounts/request', payload);
    return response.data;
  },

  getMyAccounts: async (params = {}) => {
    const response = await axios.get('/credit-accounts/my-accounts', { params });
    return response.data;
  },

  getMyShopAccount: async (shopId) => {
    const response = await axios.get(`/credit-accounts/my-accounts/shop/${shopId}`);
    return response.data;
  },

  getShopAccounts: async (shopId, params = {}) => {
    const response = await axios.get(`/credit-accounts/shop/${shopId}`, { params });
    return response.data;
  },

  approveCreditAccount: async (accountId, shopId, payload) => {
    const response = await axios.patch(`/credit-accounts/${accountId}/shop/${shopId}/approve`, payload);
    return response.data;
  },

  rejectCreditAccount: async (accountId, shopId, reason) => {
    const response = await axios.patch(`/credit-accounts/${accountId}/shop/${shopId}/reject`, { reason });
    return response.data;
  },

  suspendCreditAccount: async (accountId, shopId, reason) => {
    const response = await axios.patch(`/credit-accounts/${accountId}/shop/${shopId}/suspend`, { reason });
    return response.data;
  },

  updateCreditAccount: async (accountId, shopId, payload) => {
    const response = await axios.patch(`/credit-accounts/${accountId}/shop/${shopId}`, payload);
    return response.data;
  },
};

