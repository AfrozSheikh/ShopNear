import axios from './axios';

const withPage = (page) => (page && page > 1 ? { params: { page } } : undefined);
const seg = (value) => encodeURIComponent(value);

/** Public location pages API (bd/src/routes/v1/locationRoutes.js). */
export const locationsApi = {
  getOverview: async () => (await axios.get('/locations')).data,
  getState: async (state, page) => (await axios.get(`/locations/${seg(state)}`, withPage(page))).data,
  getCity: async (state, city, page) => (await axios.get(`/locations/${seg(state)}/${seg(city)}`, withPage(page))).data,
  getCategory: async (state, city, category, page) =>
    (await axios.get(`/locations/${seg(state)}/${seg(city)}/${seg(category)}`, withPage(page))).data,
};
