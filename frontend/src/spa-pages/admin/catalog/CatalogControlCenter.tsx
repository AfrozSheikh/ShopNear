// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CubeTransparentIcon,
  Squares2X2Icon,
  TagIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminCatalogApi } from '../../../api/adminCatalog';
import CatalogEntityManager, {
  CatalogStatusPill,
} from '../../../components/admin/catalog/CatalogEntityManager';
import MasterProductManager from '../../../components/admin/catalog/MasterProductManager';
import { formatDate, parseError } from '../../../utils/helpers';
import { resolveImageUrl } from '../../../utils/imageUrl';
import SmartImage from '../../../components/ui/SmartImage';
import { CATALOG_IMAGE_ACCEPT, CATALOG_IMAGE_HINT, checkCatalogImages } from '../../../utils/catalogImageRules';

const renderImageCell = (asset) => {
  if (!asset?.url) {
    return <span className="text-secondary-400">No image</span>;
  }

  return (
    <div className="flex items-center gap-3">
      <SmartImage
        src={resolveImageUrl(asset.url)}
        alt={asset.alt || 'Catalog asset'}
        backdrop={false}
        className="h-12 w-12 shrink-0 rounded-2xl"
      />
      <span className="max-w-[180px] truncate text-sm text-secondary-500">
        {asset.alt || 'Uploaded asset'}
      </span>
    </div>
  );
};

const getLookupId = (value) => String(value?._id || value || '');

const CatalogControlCenter = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categoryLookups, setCategoryLookups] = useState([]);
  const [subcategoryLookups, setSubcategoryLookups] = useState([]);
  const [productLookups, setProductLookups] = useState([]);
  const requestedTab = searchParams.get('tab') || 'categories';
  const activeTab = ['categories', 'subcategories', 'products', 'variants'].includes(
    requestedTab
  )
    ? requestedTab
    : 'categories';

  const loadLookups = async () => {
    try {
      const [categoryResponse, subcategoryResponse, productResponse] = await Promise.all([
        adminCatalogApi.getCategories({ page: 1, limit: 100, isActive: true }),
        adminCatalogApi.getSubcategories({ page: 1, limit: 100, isActive: true }),
        adminCatalogApi.getMasterProducts({ page: 1, limit: 100 }),
      ]);

      setCategoryLookups(categoryResponse.data?.categories || []);
      setSubcategoryLookups(subcategoryResponse.data?.subcategories || []);
      setProductLookups(productResponse.data?.products || []);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  useEffect(() => {
    loadLookups();
  }, [activeTab]);

  const categoryOptions = useMemo(
    () =>
      categoryLookups.map((category) => ({
        value: category._id,
        label: category.name,
      })),
    [categoryLookups]
  );

  const categoryNameById = useMemo(
    () =>
      new Map(
        categoryLookups.map((category) => [getLookupId(category._id), category.name])
      ),
    [categoryLookups]
  );

  const subcategoryNameById = useMemo(
    () =>
      new Map(
        subcategoryLookups.map((subcategory) => [
          getLookupId(subcategory._id),
          subcategory.name,
        ])
      ),
    [subcategoryLookups]
  );

  const getSubcategoryOptions = (categoryId) =>
    subcategoryLookups
      .filter(
        (subcategory) =>
          !categoryId || getLookupId(subcategory.categoryId) === getLookupId(categoryId)
      )
      .map((subcategory) => ({
        value: subcategory._id,
        label: subcategory.name,
      }));

  const getProductOptions = (categoryId, subcategoryId) =>
    productLookups
      .filter((product) => {
        const matchesCategory =
          !categoryId || getLookupId(product.categoryId) === getLookupId(categoryId);
        const matchesSubcategory =
          !subcategoryId ||
          getLookupId(product.subcategoryId) === getLookupId(subcategoryId);

        return matchesCategory && matchesSubcategory;
      })
      .map((product) => ({
        value: product._id,
        label: product.productName,
      }));

  const tabs = [
    {
      id: 'categories',
      label: 'Categories',
      icon: Squares2X2Icon,
      description: 'Top-level catalog grouping',
    },
    {
      id: 'subcategories',
      label: 'Subcategories',
      icon: TagIcon,
      description: 'Category-linked product groupings',
    },
    {
      id: 'products',
      label: 'Products',
      icon: CubeTransparentIcon,
      description: 'Admin-owned product records',
    },
    {
      id: 'variants',
      label: 'Specifications',
      icon: CubeTransparentIcon,
      description: 'Sellable options under each product',
    },
  ];

  const categoryManager = (
    <CatalogEntityManager
      title="Categories"
      description="Create flat top-level categories only. If you need the next level, create a subcategory under the category instead."
      entityLabel="Category"
      entityLabelPlural="Categories"
      listKey="categories"
      fetchItems={adminCatalogApi.getCategories}
      createItem={async (formData) => {
        const response = await adminCatalogApi.createCategory(formData);
        await loadLookups();
        return response;
      }}
      updateItem={async (id, formData) => {
        const response = await adminCatalogApi.updateCategory(id, formData);
        await loadLookups();
        return response;
      }}
      updateStatus={async (id, isActive) => {
        const response = await adminCatalogApi.updateCategoryStatus(id, isActive);
        await loadLookups();
        return response;
      }}
      deleteItem={async (id) => {
        const response = await adminCatalogApi.deleteCategory(id);
        await loadLookups();
        return response;
      }}
      getInitialValues={() => ({
        name: '',
        slug: '',
        imageUrl: '',
        image: null,
        description: '',
        sortOrder: '0',
      })}
      mapItemToForm={(item) => ({
        name: item.name || '',
        slug: item.slug || '',
        imageUrl: item.image?.url || '',
        image: null,
        description: item.description || '',
        sortOrder: item.sortOrder === undefined ? '0' : String(item.sortOrder),
      })}
      fields={[
        { name: 'name', label: 'Category name', required: true, placeholder: 'Beverages' },
        { name: 'slug', label: 'Slug', placeholder: 'beverages' },
        { name: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
        { name: 'imageUrl', label: 'Image URL', placeholder: 'https://...' },
        { name: 'image', label: 'Upload image', type: 'file', fileFieldName: 'image' },
        { name: 'description', label: 'Description', type: 'textarea', fullWidth: true },
      ]}
      columns={[
        {
          key: 'name',
          label: 'Category',
          render: (item) => (
            <div>
              <p className="font-bold text-secondary-900">{item.name}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-secondary-400">
                {item.slug}
              </p>
            </div>
          ),
        },
        {
          key: 'image',
          label: 'Image',
          render: (item) => renderImageCell(item.image),
        },
        {
          key: 'description',
          label: 'Description',
          render: (item) => item.description || '-',
        },
        {
          key: 'sortOrder',
          label: 'Order',
          render: (item) => item.sortOrder ?? 0,
        },
        {
          key: 'isActive',
          label: 'Status',
          render: (item) => <CatalogStatusPill isActive={item.isActive} />,
        },
        {
          key: 'updatedAt',
          label: 'Updated',
          render: (item) => formatDate(item.updatedAt),
        },
      ]}
    />
  );

  const subcategoryManager = (
    <CatalogEntityManager
      title="Master Subcategories"
      description="Create category-linked subcategories so every product belongs to a clear parent branch."
      entityLabel="Subcategory"
      entityLabelPlural="Subcategories"
      listKey="subcategories"
      fetchItems={adminCatalogApi.getSubcategories}
      createItem={async (formData) => {
        const response = await adminCatalogApi.createSubcategory(formData);
        await loadLookups();
        return response;
      }}
      updateItem={async (id, formData) => {
        const response = await adminCatalogApi.updateSubcategory(id, formData);
        await loadLookups();
        return response;
      }}
      updateStatus={adminCatalogApi.updateSubcategoryStatus}
      deleteItem={adminCatalogApi.deleteSubcategory}
      extraFilters={[
        {
          key: 'categoryId',
          label: 'Category',
          options: categoryOptions,
          placeholder: 'All categories',
        },
      ]}
      getInitialValues={(filterValues) => ({
        categoryId: filterValues.categoryId || '',
        name: '',
        slug: '',
        imageUrl: '',
        image: null,
        sortOrder: '0',
      })}
      mapItemToForm={(item) => ({
        categoryId: item.categoryId?._id || item.categoryId || '',
        name: item.name || '',
        slug: item.slug || '',
        imageUrl: item.image?.url || '',
        image: null,
        sortOrder: item.sortOrder === undefined ? '0' : String(item.sortOrder),
      })}
      fields={[
        {
          name: 'categoryId',
          label: 'Category',
          type: 'select',
          required: true,
          options: categoryOptions,
        },
        { name: 'name', label: 'Subcategory name', required: true, placeholder: 'Soft Drinks' },
        { name: 'slug', label: 'Slug', placeholder: 'soft-drinks' },
        { name: 'sortOrder', label: 'Sort order', type: 'number', min: 0 },
        { name: 'imageUrl', label: 'Image URL', placeholder: 'https://...' },
        { name: 'image', label: 'Upload image', type: 'file', fileFieldName: 'image' },
      ]}
      columns={[
        {
          key: 'name',
          label: 'Subcategory',
          render: (item) => (
            <div>
              <p className="font-bold text-secondary-900">{item.name}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-secondary-400">
                {item.slug}
              </p>
            </div>
          ),
        },
        {
          key: 'categoryId',
          label: 'Category',
          render: (item) => item.categoryId?.name || '-',
        },
        {
          key: 'image',
          label: 'Image',
          render: (item) => renderImageCell(item.image),
        },
        {
          key: 'sortOrder',
          label: 'Order',
          render: (item) => item.sortOrder ?? 0,
        },
        {
          key: 'isActive',
          label: 'Status',
          render: (item) => <CatalogStatusPill isActive={item.isActive} />,
        },
        {
          key: 'updatedAt',
          label: 'Updated',
          render: (item) => formatDate(item.updatedAt),
        },
      ]}
    />
  );

  const specificationManager = (
    <CatalogEntityManager
      title="Product Specifications"
      description="Create sellable product specifications through the strict admin flow: category, subcategory, product, then the specification details."
      entityLabel="Specification"
      entityLabelPlural="Specifications"
      listKey="variants"
      fetchItems={adminCatalogApi.getProductVariants}
      createItem={adminCatalogApi.createProductVariant}
      updateItem={adminCatalogApi.updateProductVariant}
      updateStatus={adminCatalogApi.updateProductVariantStatus}
      deleteItem={adminCatalogApi.deleteProductVariant}
      extraFilters={[
        {
          key: 'categoryId',
          label: 'Category',
          options: categoryOptions,
          placeholder: 'All categories',
          includeInQuery: false,
          getNextValues: (value) => ({
            categoryId: value,
            subcategoryId: '',
            masterProductId: '',
          }),
        },
        {
          key: 'subcategoryId',
          label: 'Subcategory',
          options: ({ filterValues }) => getSubcategoryOptions(filterValues.categoryId),
          placeholder: ({ filterValues }) =>
            filterValues.categoryId ? 'All subcategories' : 'Select category first',
          disabled: ({ filterValues }) => !filterValues.categoryId,
          includeInQuery: false,
          getNextValues: (value) => ({
            subcategoryId: value,
            masterProductId: '',
          }),
        },
        {
          key: 'masterProductId',
          label: 'Product',
          options: ({ filterValues }) =>
            getProductOptions(filterValues.categoryId, filterValues.subcategoryId),
          placeholder: ({ filterValues }) =>
            filterValues.subcategoryId ? 'All products' : 'Select subcategory first',
          disabled: ({ filterValues }) => !filterValues.subcategoryId,
        },
      ]}
      getInitialValues={(filterValues) => ({
        categoryId: filterValues.categoryId || '',
        subcategoryId: filterValues.subcategoryId || '',
        masterProductId: filterValues.masterProductId || '',
        variantName: '',
        attributes: '{}',
        unitType: '',
        unitValue: '',
        unitLabel: '',
        defaultPrice: '',
        mrp: '',
        currency: 'INR',
        sku: '',
        barcode: '',
        imageUrl: '',
        image: null,
      })}
      mapItemToForm={(item) => {
        const product = item.masterProductId || {};

        return {
          categoryId: getLookupId(product.categoryId),
          subcategoryId: getLookupId(product.subcategoryId),
          masterProductId: getLookupId(product._id || item.masterProductId),
          variantName: item.variantName || '',
          attributes: JSON.stringify(item.attributes || {}, null, 2),
          unitType: item.unit?.type || '',
          unitValue: item.unit?.value === undefined ? '' : String(item.unit.value),
          unitLabel: item.unit?.label || '',
          defaultPrice:
            item.pricing?.defaultPrice === undefined ? '' : String(item.pricing.defaultPrice),
          mrp: item.pricing?.mrp === undefined ? '' : String(item.pricing.mrp),
          currency: item.pricing?.currency || 'INR',
          sku: item.identifiers?.sku || '',
          barcode: item.identifiers?.barcode || '',
          imageUrl: item.image?.url || '',
          image: null,
        };
      }}
      fields={[
        {
          name: 'categoryId',
          label: 'Category',
          type: 'select',
          required: true,
          options: categoryOptions,
          serialize: () => {},
          getNextValues: (value) => ({
            categoryId: value,
            subcategoryId: '',
            masterProductId: '',
          }),
        },
        {
          name: 'subcategoryId',
          label: 'Subcategory',
          type: 'select',
          required: true,
          options: ({ formValues }) => getSubcategoryOptions(formValues.categoryId),
          placeholder: ({ formValues }) =>
            formValues.categoryId ? 'Select subcategory' : 'Select category first',
          disabled: ({ formValues }) => !formValues.categoryId,
          serialize: () => {},
          getNextValues: (value) => ({
            subcategoryId: value,
            masterProductId: '',
          }),
        },
        {
          name: 'masterProductId',
          label: 'Product',
          type: 'select',
          required: true,
          options: ({ formValues }) =>
            getProductOptions(formValues.categoryId, formValues.subcategoryId),
          placeholder: ({ formValues }) =>
            formValues.subcategoryId ? 'Select product' : 'Select subcategory first',
          disabled: ({ formValues }) => !formValues.subcategoryId,
        },
        {
          name: 'variantName',
          label: 'Specification name',
          required: true,
          placeholder: '128GB / Black',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'attributes',
          label: 'Specification JSON',
          type: 'textarea',
          fullWidth: true,
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'unitType',
          label: 'Unit type',
          placeholder: 'piece, kg, ml',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'unitValue',
          label: 'Unit value',
          type: 'number',
          min: 0.01,
          step: 0.01,
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'unitLabel',
          label: 'Unit label',
          placeholder: '128 GB',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'defaultPrice',
          label: 'Default price',
          type: 'number',
          min: 0,
          step: 0.01,
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'mrp',
          label: 'MRP',
          type: 'number',
          min: 0,
          step: 0.01,
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'currency',
          label: 'Currency',
          placeholder: 'INR',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'sku',
          label: 'SKU',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'barcode',
          label: 'Barcode',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'imageUrl',
          label: 'Image URL',
          placeholder: 'https://...',
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
        {
          name: 'image',
          label: 'Upload image',
          type: 'file',
          fileFieldName: 'image',
          accept: CATALOG_IMAGE_ACCEPT,
          helpText: CATALOG_IMAGE_HINT,
          validateFile: (file) => checkCatalogImages([file]),
          disabled: ({ formValues }) => !formValues.masterProductId,
        },
      ]}
      columns={[
        {
          key: 'variantName',
          label: 'Specification',
          render: (item) => (
            <div>
              <p className="font-bold text-secondary-900">{item.variantName}</p>
              <p className="mt-1 text-xs text-secondary-500">
                {item.masterProductId?.productName || '-'}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-widest text-secondary-400">
                {categoryNameById.get(getLookupId(item.masterProductId?.categoryId)) || '-'} /{' '}
                {subcategoryNameById.get(getLookupId(item.masterProductId?.subcategoryId)) || '-'}
              </p>
            </div>
          ),
        },
        {
          key: 'attributes',
          label: 'Details',
          render: (item) =>
            Object.entries(item.attributes || {})
              .map(([key, value]) => `${key}: ${value}`)
              .join(', ') || '-',
        },
        {
          key: 'pricing',
          label: 'Price',
          render: (item) => item.pricing?.defaultPrice ?? '-',
        },
        {
          key: 'isActive',
          label: 'Status',
          render: (item) => <CatalogStatusPill isActive={item.isActive} />,
        },
      ]}
    />
  );

  const renderedTab = {
    categories: categoryManager,
    subcategories: subcategoryManager,
    products: <MasterProductManager />,
    variants: specificationManager,
  }[activeTab] || categoryManager;

  return (
    <div className="space-y-5 sm:space-y-8 pb-10">
      <div className="rounded-[32px] border border-secondary-200 bg-gradient-to-br from-secondary-900 via-secondary-800 to-primary-900 p-3.5 sm:p-5 sm:p-8 text-white shadow-xl">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
          <div className="inline-flex items-center rounded-full bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-white/80">
            Admin Catalog Control Center
          </div>
          <h1 className="mt-5 text-3xl font-black tracking-tight">
            Master Catalog + Shop Inventory Foundation
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-white/70">
            Use this control center to manage the only allowed source of product
            truth: categories, subcategories, products, and product
            specifications. Shop owners inherit from this data and only manage
            their inventory listings.
          </p>
        </motion.div>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`rounded-2xl border p-3.5 sm:p-5 text-left transition ${
                isActive
                  ? 'border-primary-300 bg-primary-50 shadow-sm'
                  : 'border-secondary-200 bg-white hover:border-secondary-300 hover:bg-secondary-50'
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary-900 text-white">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-base font-black text-secondary-900">{tab.label}</p>
              <p className="mt-1 text-sm text-secondary-500">{tab.description}</p>
            </button>
          );
        })}
      </div>

      {renderedTab}
    </div>
  );
};

export default CatalogControlCenter;

