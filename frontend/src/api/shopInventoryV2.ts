import axios from './axios';

const getApiBaseUrl = () => {
  const rawUrl = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1") || 'http://localhost:3000/api/v1';
  if (typeof window !== 'undefined' && rawUrl.startsWith('/')) {
    return `${window.location.origin}${rawUrl}`;
  }
  return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl)
  ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2')
  : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;

const MAX_INVENTORY_LIST_LIMIT = 100;

const normalizeListParams = (params: any = {}) => {
  if (!params.limit || Number(params.limit) <= MAX_INVENTORY_LIST_LIMIT) {
    return params;
  }

  return {
    ...params,
    limit: MAX_INVENTORY_LIST_LIMIT,
  };
};

export const shopInventoryV2Api = {
  getInventory: async (shopId, params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/shops/${shopId}/inventory`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createInventoryItem: async (shopId, payload) => {
    const response = await axios.post(
      `${v2BaseUrl}/shops/${shopId}/inventory`,
      payload
    );
    return response.data;
  },
  getInventoryItemById: async (shopId, inventoryId) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}`
    );
    return response.data;
  },
  updateInventoryItem: async (shopId, inventoryId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}`,
      payload
    );
    return response.data;
  },
  // The shop's own listing photos (File objects), appended after any saved ones.
  uploadInventoryImages: async (shopId, inventoryId, files = []) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const response = await axios.post(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/images`,
      formData
    );
    return response.data;
  },
  updateInventoryStock: async (shopId, inventoryId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/stock`,
      payload
    );
    return response.data;
  },
  updateInventoryPricing: async (shopId, inventoryId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/pricing`,
      payload
    );
    return response.data;
  },
  updateInventoryStatus: async (shopId, inventoryId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/status`,
      payload
    );
    return response.data;
  },
  deleteInventoryItem: async (shopId, inventoryId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}`
    );
    return response.data;
  },
  getLowStockAlerts: async (shopId) => {
    const response = await axios.get(
      `${v2BaseUrl}/shops/${shopId}/inventory/alerts/low-stock`
    );
    return response.data;
  },
  bulkUpsertInventory: async (shopId, items) => {
    const response = await axios.post(`${v2BaseUrl}/shops/${shopId}/inventory/bulk`, {
      items,
    });
    return response.data;
  },
};

