import axios from './axios';

export const compareApi = {
  /** One request for the whole comparison (validated and filtered server-side). */
  getComparison: async (type, segment) => {
    const response = await axios.get(
      `/compare/${encodeURIComponent(type)}/${encodeURIComponent(segment)}`,
      // The page shows its own error state; no global toast.
      { skipErrorToast: true }
    );
    return response.data?.data;
  },

  /** Indexable comparisons that include a product, or sit in a subcategory. */
  getPopular: async ({ productId, subcategoryId, limit } = {}) => {
    const response = await axios.get('/compare/popular', {
      params: { productId, subcategoryId, limit },
      skipErrorToast: true,
    });
    return response.data?.data?.comparisons || [];
  },
};
