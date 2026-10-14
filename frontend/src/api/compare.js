import axios from './axios';

/** One request returns every compared item (backend: bd/src/services/comparisonService.js). */
export const compareApi = {
  compare: async (type, ids) => (await axios.get(`/compare/${type}`, { params: { ids: ids.join(',') } })).data,
};
