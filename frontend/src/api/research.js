import axios from './axios';

const API_URL = process.env.NEXT_PUBLIC_VITE_API_URL || 'http://localhost:3000/api/v1';
const seg = (value) => encodeURIComponent(value);

/** Public research API (bd/src/routes/v1/researchRoutes.js): published reports only. */
export const researchApi = {
  list: async (params = {}) => (await axios.get('/research', { params })).data,
  get: async (slug) => (await axios.get(`/research/${seg(slug)}`)).data,
  // Absolute (it is also the Dataset download URL in the structured data).
  csvUrl: (slug) => `${/^https?:\/\//.test(API_URL) ? API_URL : `${window.location.origin}${API_URL}`}/research/${seg(slug)}/data.csv`,
};

/** Admin research workflow (bd/src/routes/v1/adminRoutes.js, /admin/research). */
export const adminResearchApi = {
  topics: async () => (await axios.get('/admin/research/topics')).data,
  list: async () => (await axios.get('/admin/research')).data,
  get: async (id) => (await axios.get(`/admin/research/${seg(id)}`)).data,
  create: async (body) => (await axios.post('/admin/research', body)).data,
  update: async (id, body) => (await axios.put(`/admin/research/${seg(id)}`, body)).data,
  remove: async (id) => (await axios.delete(`/admin/research/${seg(id)}`)).data,
  action: async (id, name) => (await axios.post(`/admin/research/${seg(id)}/${name}`)).data,
};
