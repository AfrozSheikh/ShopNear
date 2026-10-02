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

const MAX_CATALOG_LIST_LIMIT = 100;

// Saving a master product sends up to six photos of up to 5 MB each, which can
// take well over the default 30s on a slow connection. The form shows its own
// error, so the interceptor's generic toast is skipped to avoid two messages.
const IMAGE_UPLOAD_CONFIG = { timeout: 120000, skipErrorToast: true };

const normalizeListParams = (params: any = {}) => {
  if (!params.limit || Number(params.limit) <= MAX_CATALOG_LIST_LIMIT) {
    return params;
  }

  return {
    ...params,
    limit: MAX_CATALOG_LIST_LIMIT,
  };
};

const formDataToObject = (formData) => {
  if (!(formData instanceof FormData)) {
    return formData;
  }

  return Object.fromEntries(formData.entries());
};

export const adminCatalogApi = {
  getCategories: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/categories`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createCategory: async (formData) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/categories`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },
  updateCategory: async (categoryId, formData) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/categories/${categoryId}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  },
  updateCategoryStatus: async (categoryId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/categories/${categoryId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteCategory: async (categoryId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/categories/${categoryId}`
    );
    return response.data;
  },
  getSubcategories: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/subcategories`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createSubcategory: async (formData) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/subcategories`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },
  updateSubcategory: async (subcategoryId, formData) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  },
  updateSubcategoryStatus: async (subcategoryId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteSubcategory: async (subcategoryId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}`
    );
    return response.data;
  },
  getBrands: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/brands`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createBrand: async (formData) => {
    const response = await axios.post(`${v2BaseUrl}/admin/catalog/brands`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  updateBrand: async (brandId, formData) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/brands/${brandId}`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response.data;
  },
  updateBrandStatus: async (brandId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/brands/${brandId}/status`,
      {
        isActive,
      }
    );
    return response.data;
  },
  deleteBrand: async (brandId) => {
    const response = await axios.delete(`${v2BaseUrl}/admin/catalog/brands/${brandId}`);
    return response.data;
  },
  getProductTypes: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/product-types`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createProductType: async (payload) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/product-types`,
      formDataToObject(payload)
    );
    return response.data;
  },
  updateProductType: async (productTypeId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/product-types/${productTypeId}`,
      formDataToObject(payload)
    );
    return response.data;
  },
  updateProductTypeStatus: async (productTypeId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/product-types/${productTypeId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteProductType: async (productTypeId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/product-types/${productTypeId}`
    );
    return response.data;
  },
  getAttributes: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/attributes`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createAttribute: async (payload) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/attributes`,
      formDataToObject(payload)
    );
    return response.data;
  },
  updateAttribute: async (attributeId, payload) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/attributes/${attributeId}`,
      formDataToObject(payload)
    );
    return response.data;
  },
  updateAttributeStatus: async (attributeId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/attributes/${attributeId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteAttribute: async (attributeId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/attributes/${attributeId}`
    );
    return response.data;
  },
  getMasterProducts: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/products`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createMasterProduct: async (formData) => {
    const response = await axios.post(`${v2BaseUrl}/admin/catalog/products`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      ...IMAGE_UPLOAD_CONFIG,
    });
    return response.data;
  },
  importMasterProducts: async (payload) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/products/import`,
      payload
    );
    return response.data;
  },
  updateMasterProduct: async (productId, formData) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/products/${productId}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, ...IMAGE_UPLOAD_CONFIG }
    );
    return response.data;
  },
  updateMasterProductStatus: async (productId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/products/${productId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteMasterProduct: async (productId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/products/${productId}`
    );
    return response.data;
  },
  mergeMasterProduct: async (productId, targetProductId) => {
    const response = await axios.post(
      `${v2BaseUrl}/admin/catalog/products/${productId}/merge`,
      { targetProductId }
    );
    return response.data;
  },
  getProductVariants: async (params = {}) => {
    const response = await axios.get(`${v2BaseUrl}/admin/catalog/variants`, {
      params: normalizeListParams(params),
    });
    return response.data;
  },
  createProductVariant: async (formData) => {
    const response = await axios.post(`${v2BaseUrl}/admin/catalog/variants`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  updateProductVariant: async (variantId, formData) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/variants/${variantId}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  },
  updateProductVariantStatus: async (variantId, isActive) => {
    const response = await axios.patch(
      `${v2BaseUrl}/admin/catalog/variants/${variantId}/status`,
      { isActive }
    );
    return response.data;
  },
  deleteProductVariant: async (variantId) => {
    const response = await axios.delete(
      `${v2BaseUrl}/admin/catalog/variants/${variantId}`
    );
    return response.data;
  },
};

