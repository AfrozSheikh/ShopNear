import axios from './axios';
import { useQuery } from '@tanstack/react-query';

const seg = (value) => encodeURIComponent(value);

/** Published, reviewed AI-assisted content (bd/src/routes/v1/contentRoutes.js). Never triggers a generation. */
export const contentApi = {
  getPublished: async (entityType, id) => (await axios.get(`/content/${seg(entityType)}`, { params: { id } })).data,
};

/**
 * The published item of one content type for an entity, or null. Errors are
 * swallowed: the page simply shows its own content without it.
 */
export const usePublishedContent = (entityType, id, contentType) => {
  const { data } = useQuery({
    queryKey: ['published-content', entityType, id],
    queryFn: () => contentApi.getPublished(entityType, id).then((res) => res.data.items).catch(() => []),
    enabled: Boolean(entityType && id),
    staleTime: 5 * 60 * 1000,
  });
  return (data || []).find((item) => item.contentType === contentType) || null;
};

/** Admin: generation, review and bulk jobs (bd/src/routes/v1/adminRoutes.js, /admin/ai-content). */
export const adminAiApi = {
  dashboard: async () => (await axios.get('/admin/ai-content/dashboard')).data,
  list: async (params) => (await axios.get('/admin/ai-content', { params })).data,
  detail: async (id) => (await axios.get(`/admin/ai-content/${seg(id)}`)).data,
  candidates: async (contentType) => (await axios.get('/admin/ai-content/candidates', { params: { contentType } })).data,
  generate: async (body) => (await axios.post('/admin/ai-content/generate', body)).data,
  edit: async (id, output) => (await axios.put(`/admin/ai-content/${seg(id)}`, { output })).data,
  restore: async (id, version) => (await axios.post(`/admin/ai-content/${seg(id)}/restore`, { version })).data,
  transition: async (id, action, reason) => (await axios.post(`/admin/ai-content/${seg(id)}/${action}`, reason ? { reason } : {})).data,
  previewJob: async (body) => (await axios.post('/admin/ai-content/jobs/preview', body)).data,
  createJob: async (body) => (await axios.post('/admin/ai-content/jobs', body)).data,
  jobs: async () => (await axios.get('/admin/ai-content/jobs')).data,
  job: async (id) => (await axios.get(`/admin/ai-content/jobs/${seg(id)}`)).data,
  cancelJob: async (id) => (await axios.post(`/admin/ai-content/jobs/${seg(id)}/cancel`)).data,
};
