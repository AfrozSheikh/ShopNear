import axios from './axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

/** Original research (backend: bd/src/services/researchService.js). */
export const researchApi = {
  // Published research only; optional { category, city, limit } filters.
  list: async (params = {}) => (await axios.get('/research', { params })).data,
  get: async (slug) => (await axios.get(`/research/${slug}`)).data,
  // Plain link target; the server sends it as a download.
  csvUrl: (slug) => `${API_BASE}/research/${slug}/data.csv`,
};

export const adminResearchApi = {
  list: async () => (await axios.get('/admin/research')).data,
  topics: async () => (await axios.get('/admin/research/topics')).data,
  get: async (id) => (await axios.get(`/admin/research/${id}`)).data,
  version: async (id, version) => (await axios.get(`/admin/research/${id}/versions/${version}`)).data,
  create: async (body) => (await axios.post('/admin/research', body)).data,
  update: async (id, body) => (await axios.put(`/admin/research/${id}`, body)).data,
  generate: async (id) => (await axios.post(`/admin/research/${id}/generate`)).data,
  // action: submit | return | publish | archive | restore
  action: async (id, action, body = {}) => (await axios.post(`/admin/research/${id}/${action}`, body)).data,
  remove: async (id) => (await axios.delete(`/admin/research/${id}`)).data,
};
