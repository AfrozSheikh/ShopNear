import axios from './axios';

/** Programmatic catalog and brand pages (backend: bd/src/services/programmaticSeoService.js). */
export const seoPagesApi = {
  // [{ template, id, path, indexable }] for every page that exists
  getLinkIndex: async () => (await axios.get('/seo/pages')).data,
  getCategory: async (category, subcategory) =>
    (await axios.get(subcategory ? `/seo/pages/category/${category}/${subcategory}` : `/seo/pages/category/${category}`)).data,
  getBrand: async (brand) => (await axios.get(`/seo/pages/brand/${brand}`)).data,
};
