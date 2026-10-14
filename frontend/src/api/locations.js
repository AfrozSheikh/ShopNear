import axios from './axios';

/** Public location pages data (backend: bd/src/services/locationService.js). */
export const locationsApi = {
  getIndex: async () => (await axios.get('/locations')).data,
  getState: async (state) => (await axios.get(`/locations/${state}`)).data,
  getCity: async (state, city) => (await axios.get(`/locations/${state}/${city}`)).data,
  getCategory: async (state, city, category) => (await axios.get(`/locations/${state}/${city}/${category}`)).data,
  // { state, city?, category?, type: 'shops' | 'products' | 'services', page, q? }
  getListings: async (params) => (await axios.get('/locations/listings', { params })).data,
};
