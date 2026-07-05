// @ts-nocheck
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { publicCatalogApi } from '../../api/publicCatalog';

const getCategoryLabel = (category) => category.name;

const PublicCatalogFilters = ({ value, onChange }) => {
  const filters = {
    categoryId: '',
    subcategoryId: '',
    masterProductId: '',
    productVariantId: '',
    ...value,
  };

  const { data: categoryData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['public-catalog-categories'],
    queryFn: () => publicCatalogApi.getCategories(),
  });

  const { data: subcategoryData, isLoading: subcategoriesLoading } = useQuery({
    queryKey: ['public-catalog-subcategories', filters.categoryId],
    queryFn: () =>
      publicCatalogApi.getSubcategories({
        categoryId: filters.categoryId || undefined,
      }),
    enabled: Boolean(filters.categoryId),
  });

  const { data: productData, isLoading: productsLoading } = useQuery({
    queryKey: ['public-catalog-products', filters.categoryId, filters.subcategoryId],
    queryFn: () =>
      publicCatalogApi.getProducts({
        categoryId: filters.categoryId || undefined,
        subcategoryId: filters.subcategoryId || undefined,
        limit: 100,
      }),
    enabled: Boolean(filters.categoryId && filters.subcategoryId),
  });

  const { data: selectedProductData, isLoading: specificationsLoading } = useQuery({
    queryKey: ['public-catalog-product', filters.masterProductId],
    queryFn: () => publicCatalogApi.getProductById(filters.masterProductId),
    enabled: Boolean(filters.masterProductId),
  });

  const categories = categoryData?.data?.categories || [];
  const subcategories = subcategoryData?.data?.subcategories || [];
  const products = productData?.data?.products || [];
  const specifications = selectedProductData?.data?.product?.variants || [];

  const updateFilters = (patch) => onChange({ ...filters, ...patch });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-secondary-500">
            Category
          </label>
          <select
            value={filters.categoryId}
            onChange={(event) =>
              updateFilters({
                categoryId: event.target.value,
                subcategoryId: '',
                masterProductId: '',
                productVariantId: '',
              })
            }
            className="w-full rounded-xl border border-secondary-200 bg-secondary-50/50 px-4 py-2.5 text-sm focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30"
          >
            <option value="">
              {categoriesLoading ? 'Loading categories...' : 'All categories'}
            </option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {getCategoryLabel(category)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-secondary-500">
            Subcategory
          </label>
          <select
            value={filters.subcategoryId}
            onChange={(event) =>
              updateFilters({
                subcategoryId: event.target.value,
                masterProductId: '',
                productVariantId: '',
              })
            }
            disabled={!filters.categoryId || subcategoriesLoading}
            className="w-full rounded-xl border border-secondary-200 bg-secondary-50/50 px-4 py-2.5 text-sm focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:bg-secondary-100 disabled:text-secondary-400"
          >
            <option value="">
              {!filters.categoryId
                ? 'Select category first'
                : subcategoriesLoading
                  ? 'Loading subcategories...'
                  : 'All subcategories'}
            </option>
            {subcategories.map((subcategory) => (
              <option key={subcategory._id} value={subcategory._id}>
                {subcategory.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-secondary-500">
            Product
          </label>
          <select
            value={filters.masterProductId}
            onChange={(event) =>
              updateFilters({
                masterProductId: event.target.value,
                productVariantId: '',
              })
            }
            disabled={!filters.subcategoryId || productsLoading}
            className="w-full rounded-xl border border-secondary-200 bg-secondary-50/50 px-4 py-2.5 text-sm focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:bg-secondary-100 disabled:text-secondary-400"
          >
            <option value="">
              {!filters.subcategoryId
                ? 'Select subcategory first'
                : productsLoading
                  ? 'Loading products...'
                  : 'All products'}
            </option>
            {products.map((product) => (
              <option key={product._id} value={product._id}>
                {product.productName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-secondary-500">
            Product specification
          </label>
          <select
            value={filters.productVariantId}
            onChange={(event) =>
              updateFilters({
                productVariantId: event.target.value,
              })
            }
            disabled={!filters.masterProductId || specificationsLoading}
            className="w-full rounded-xl border border-secondary-200 bg-secondary-50/50 px-4 py-2.5 text-sm focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:bg-secondary-100 disabled:text-secondary-400"
          >
            <option value="">
              {!filters.masterProductId
                ? 'Select product first'
                : specificationsLoading
                  ? 'Loading specifications...'
                  : specifications.length === 0
                    ? 'No separate specifications'
                    : 'All specifications'}
            </option>
            {specifications.map((specification) => (
              <option key={specification._id} value={specification._id}>
                {specification.variantName}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export default PublicCatalogFilters;

