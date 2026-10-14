import axios from './axios';

/**
 * AI-assisted content (backend: bd/src/services/ai/). The browser never
 * talks to an AI provider: public pages read stored, published content, and
 * generation runs on the server for admins only.
 */
export const aiContentApi = {
  // { content: { overview?, faq?, metadata?, links?, research_summary? }, publishedAt }
  getPublished: async (type, id) => (await axios.get('/ai-content', { params: { type, id } })).data,
};

export const adminAiApi = {
  config: async () => (await axios.get('/admin/ai-content/config')).data,
  dashboard: async () => (await axios.get('/admin/ai-content/dashboard')).data,
  list: async (params) => (await axios.get('/admin/ai-content', { params })).data,
  get: async (id) => (await axios.get(`/admin/ai-content/${id}`)).data,
  entity: async (type, id) => (await axios.get('/admin/ai-content/entity', { params: { type, id } })).data,
  generate: async (body) => (await axios.post('/admin/ai-content/generate', body, { timeout: 180000 })).data,
  edit: async (id, body) => (await axios.post(`/admin/ai-content/${id}/edit`, { body })).data,
  restore: async (id, version) => (await axios.post(`/admin/ai-content/${id}/restore`, { version })).data,
  revalidate: async (id) => (await axios.post(`/admin/ai-content/${id}/revalidate`)).data,
  translate: async (id, language) => (await axios.post(`/admin/ai-content/${id}/translate`, { language }, { timeout: 180000 })).data,
  // action: submit | approve | reject | publish | unpublish | archive | reopen
  action: async (id, action, note = '') => (await axios.post(`/admin/ai-content/${id}/${action}`, { note })).data,
  freshness: async () => (await axios.post('/admin/ai-content/freshness', {}, { timeout: 180000 })).data,
  bulkPreview: async (body) => (await axios.post('/admin/ai-content/bulk/preview', body)).data,
  bulkCreate: async (body) => (await axios.post('/admin/ai-content/bulk', { ...body, confirm: true })).data,
  bulkList: async () => (await axios.get('/admin/ai-content/bulk')).data,
  bulkGet: async (id) => (await axios.get(`/admin/ai-content/bulk/${id}`)).data,
  bulkCancel: async (id) => (await axios.post(`/admin/ai-content/bulk/${id}/cancel`)).data,
};

/**
 * Page URL or path → { type, id } as the backend expects, or null.
 * Lets admins pick an entity by pasting the address of its page.
 */
export const entityFromUrl = (input) => {
  let path = String(input || '').trim();
  try { path = new URL(path, 'https://www.buyntra.in').pathname; } catch { return null; }
  path = path.replace(/\/+$/, '');
  let m;
  if ((m = path.match(/^\/products\/c\/([a-z0-9-]+(?:\/[a-z0-9-]+)?)$/))) return { type: 'category', id: m[1] };
  if ((m = path.match(/^\/(products|shops|services)\/([a-f\d]{24})$/i))) return { type: { products: 'product', shops: 'shop', services: 'service' }[m[1]], id: m[2] };
  if ((m = path.match(/^\/locations\/([a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z0-9-]+)?)$/))) return { type: 'location', id: m[1] };
  if ((m = path.match(/^\/compare\/(products|services|shops)\/([a-f\d]{24}(?:-vs-[a-f\d]{24}){1,3})$/i))) return { type: 'comparison', id: `${m[1]}:${m[2]}` };
  if ((m = path.match(/^\/research\/([a-z0-9-]+)$/))) return { type: 'research', id: m[1] };
  return null;
};
