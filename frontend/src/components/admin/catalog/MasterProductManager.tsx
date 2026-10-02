// @ts-nocheck
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  PencilSquareIcon,
  PhotoIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { adminCatalogApi } from '../../../api/adminCatalog';
import { formatCurrency, formatDate, parseError } from '../../../utils/helpers';
import { CATALOG_UNIT_TYPES } from '../../../utils/catalogConstants';
import { resolveImageUrl } from '../../../utils/imageUrl';
import SmartImage from '../../ui/SmartImage';
import { Skeleton } from '../../ui/Skeleton';
import { Spinner } from '../../ui/Loader';
import { CATALOG_IMAGE_ACCEPT, CATALOG_IMAGE_HINT, checkCatalogImages } from '../../../utils/catalogImageRules';
import { CatalogStatusPill } from './CatalogEntityManager';

const defaultPagination = {
  page: 1,
  limit: 10,
  total: 0,
  pages: 1,
};

const emptyForm = {
  productName: '',
  categoryId: '',
  subcategoryId: '',
  // brandId: '',
  attributes: '{}',
  catalogStatus: 'approved',
  qualityNotes: '',
  description: '',
  unitType: 'piece',
  unitValue: '1',
  unitLabel: '',
  defaultPrice: '',
  mrp: '',
  currency: 'INR',
  taxInclusive: true,
  barcode: '',
  sku: '',
  tags: '',
  aliases: '',
  searchKeywords: '',
  primaryImageUrl: '',
  galleryUrls: '',
  productImageFile: null,
  galleryFiles: [],
};

// Matches the server's upload limit for the gallery field.
const MAX_GALLERY_FILES = 5;

const parseGalleryUrls = (value) =>
  value
    .split(/\r?\n|,/)
    .map((url) => url.trim())
    .filter(Boolean);

// Object URLs for files picked in the form, released when the files change.
const useFilePreviews = (files) => {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return urls;
};

const NewBadge = () => (
  <span className="absolute left-1.5 top-1.5 rounded-full bg-primary-600 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow">
    New
  </span>
);

const RemoveImageButton = ({ onClick, label }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-secondary-600 shadow transition hover:bg-red-50 hover:text-red-600"
  >
    <XMarkIcon className="h-3.5 w-3.5" />
  </button>
);

/**
 * What the record will look like once saved: the primary image and gallery,
 * mixing what is already stored with files picked in this form (marked New).
 * A newly picked primary file replaces the stored primary image on save, and
 * newly picked gallery files replace the whole stored gallery (the server does
 * not merge them), so stored gallery images are faded out in that case.
 */
const ImagePreviewPanel = ({ form, onRemovePrimaryFile, onClearPrimaryUrl, onRemoveGalleryUrl, onRemoveGalleryFile }) => {
  const primaryFiles = useMemo(
    () => (form.productImageFile instanceof File ? [form.productImageFile] : []),
    [form.productImageFile]
  );
  const [primaryFileUrl] = useFilePreviews(primaryFiles);
  const galleryFileUrls = useFilePreviews(form.galleryFiles);
  const galleryUrls = parseGalleryUrls(form.galleryUrls);
  const storedPrimary = form.primaryImageUrl.trim();
  const primarySrc = primaryFileUrl || (storedPrimary ? resolveImageUrl(storedPrimary) : '');
  const replacingGallery = galleryFileUrls.length > 0 && galleryUrls.length > 0;
  const galleryCount = replacingGallery ? galleryFileUrls.length : galleryUrls.length + galleryFileUrls.length;

  return (
    <div className="rounded-2xl border border-secondary-200 bg-secondary-50 p-4">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="shrink-0">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-secondary-500">Primary image</p>
          <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-secondary-200 bg-white sm:w-44">
            {primarySrc ? (
              <>
                <SmartImage src={primarySrc} alt={form.productName || 'Primary image'} background="bg-white" className="absolute inset-0" />
                {primaryFileUrl && <NewBadge />}
                <RemoveImageButton
                  onClick={primaryFileUrl ? onRemovePrimaryFile : onClearPrimaryUrl}
                  label={primaryFileUrl ? 'Remove selected file' : 'Remove primary image'}
                />
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 text-secondary-400">
                <PhotoIcon className="h-8 w-8" />
                <span className="text-xs font-medium">No image</span>
              </div>
            )}
          </div>
          {primaryFileUrl && storedPrimary && (
            <p className="mt-1.5 max-w-[11rem] text-[11px] text-secondary-500">Replaces the current image when saved.</p>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-secondary-500">
            Gallery {galleryCount > 0 && <span className="text-secondary-400">({galleryCount})</span>}
          </p>
          {galleryCount > 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {galleryUrls.map((url, index) => (
                <div
                  key={`url-${url}-${index}`}
                  className={`relative aspect-square overflow-hidden rounded-xl border border-secondary-200 bg-white ${replacingGallery ? 'opacity-40 grayscale' : ''}`}
                >
                  <SmartImage src={resolveImageUrl(url)} alt={`Gallery image ${index + 1}`} backdrop={false} background="bg-white" className="absolute inset-0" />
                  <RemoveImageButton onClick={() => onRemoveGalleryUrl(index)} label="Remove from gallery" />
                </div>
              ))}
              {galleryFileUrls.map((url, index) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-xl border-2 border-primary-200 bg-white">
                  <SmartImage src={url} alt={form.galleryFiles[index]?.name || 'New gallery image'} backdrop={false} background="bg-white" className="absolute inset-0" />
                  <NewBadge />
                  <RemoveImageButton onClick={() => onRemoveGalleryFile(index)} label="Remove selected file" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-secondary-300 bg-white text-xs font-medium text-secondary-400">
              No gallery images yet
            </div>
          )}
          {replacingGallery && (
            <p className="mt-2 text-[11px] font-medium text-amber-700">
              The new uploads replace the {galleryUrls.length} current gallery image{galleryUrls.length === 1 ? '' : 's'} (faded) when saved.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const appendIfDefined = (formData, key, value) => {
  if (value === undefined || value === null) {
    return;
  }

  formData.append(key, value);
};

const MasterProductManager = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(defaultPagination);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lookupsLoading, setLookupsLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  // const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [statusFilter, setStatusFilter] = useState('all');
  const [filters, setFilters] = useState({
    categoryId: '',
    subcategoryId: '',
    // brandId: '',
  });
  const [editingProduct, setEditingProduct] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const primaryFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  const filteredFormSubcategories = useMemo(() => {
    if (!form.categoryId) {
      return [];
    }

    return subcategories.filter(
      (subcategory) =>
        String(subcategory.categoryId?._id || subcategory.categoryId) ===
        String(form.categoryId)
    );
  }, [form.categoryId, subcategories]);

  const filteredSearchSubcategories = useMemo(() => {
    if (!filters.categoryId) {
      return subcategories;
    }

    return subcategories.filter(
      (subcategory) =>
        String(subcategory.categoryId?._id || subcategory.categoryId) ===
        String(filters.categoryId)
    );
  }, [filters.categoryId, subcategories]);

  const loadLookups = async () => {
    try {
      setLookupsLoading(true);
      const [categoryResponse, subcategoryResponse] =
        await Promise.all([
          adminCatalogApi.getCategories({
            page: 1,
            limit: 100,
            isActive: true,
            parentId: 'root',
          }),
          adminCatalogApi.getSubcategories({ page: 1, limit: 100, isActive: true }),
          // adminCatalogApi.getBrands({ page: 1, limit: 100, isActive: true }),
        ]);

      setCategories(categoryResponse.data?.categories || []);
      setSubcategories(subcategoryResponse.data?.subcategories || []);
      // setBrands(brandResponse.data?.brands || []);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setLookupsLoading(false);
    }
  };

  const loadProducts = async (page = pagination.page) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 10,
      };

      if (deferredSearch) {
        params.search = deferredSearch;
      }
      if (statusFilter !== 'all') {
        params.isActive = statusFilter === 'active';
      }
      if (filters.categoryId) {
        params.categoryId = filters.categoryId;
      }
      if (filters.subcategoryId) {
        params.subcategoryId = filters.subcategoryId;
      }
      // if (filters.brandId) {
      //   params.brandId = filters.brandId;
      // }

      const response = await adminCatalogApi.getMasterProducts(params);
      setProducts(response.data?.products || []);
      setPagination(response.data?.pagination || defaultPagination);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    loadProducts(1);
  }, [
    deferredSearch,
    statusFilter,
    filters.categoryId,
    filters.subcategoryId,
    // filters.brandId,
  ]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setErrors({});
    setForm({
      productName: product.productName || '',
      categoryId: product.categoryId?._id || '',
      subcategoryId: product.subcategoryId?._id || '',
      // brandId: product.brandId?._id || '',
      attributes: JSON.stringify(product.attributes || {}, null, 2),
      catalogStatus: product.catalogQuality?.status || 'approved',
      qualityNotes: product.catalogQuality?.notes || '',
      description: product.description || '',
      unitType: product.unit?.type || 'piece',
      unitValue:
        product.unit?.value === undefined ? '1' : String(product.unit.value),
      unitLabel: product.unit?.label || '',
      defaultPrice:
        product.pricing?.defaultPrice === undefined
          ? ''
          : String(product.pricing.defaultPrice),
      mrp:
        product.pricing?.mrp === undefined ? '' : String(product.pricing.mrp),
      currency: product.pricing?.currency || 'INR',
      taxInclusive: product.pricing?.taxInclusive !== false,
      barcode: product.identifiers?.barcode || '',
      sku: product.identifiers?.sku || '',
      tags: (product.tags || []).join(', '),
      aliases: (product.aliases || []).join(', '),
      searchKeywords: (product.searchKeywords || []).join(', '),
      primaryImageUrl: product.productImage?.primaryUrl || '',
      galleryUrls: (product.productImage?.gallery || [])
        .map((image) => image.url)
        .join('\n'),
      productImageFile: null,
      galleryFiles: [],
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setErrors({});
  };

  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));

    if (key === 'categoryId') {
      setForm((prev) => ({
        ...prev,
        categoryId: value,
        subcategoryId: '',
      }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    const unitValue = Number(form.unitValue);
    const defaultPrice = Number(form.defaultPrice);
    const mrp = form.mrp === '' ? null : Number(form.mrp);

    if (!form.productName.trim()) nextErrors.productName = 'Product name is required';
    if (!form.categoryId) nextErrors.categoryId = 'Category is required';
    if (!form.subcategoryId) nextErrors.subcategoryId = 'Subcategory is required';
    if (!form.unitType) nextErrors.unitType = 'Unit type is required';
    if (Number.isNaN(unitValue) || unitValue <= 0) {
      nextErrors.unitValue = 'Unit value must be greater than 0';
    }
    if (String(form.defaultPrice).trim() === '') {
      nextErrors.defaultPrice = 'Default price is required';
    } else if (Number.isNaN(defaultPrice) || defaultPrice < 0) {
      nextErrors.defaultPrice = 'Default price must be 0 or more';
    }
    if (form.galleryFiles.length > MAX_GALLERY_FILES) {
      nextErrors.galleryFiles = `Upload at most ${MAX_GALLERY_FILES} gallery images`;
    }
    if (mrp !== null && (Number.isNaN(mrp) || mrp < defaultPrice)) {
      nextErrors.mrp = 'MRP cannot be less than default price';
    }
    if (form.attributes) {
      try {
        const parsed = JSON.parse(form.attributes);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          nextErrors.attributes = 'Attributes must be a JSON object';
        }
      } catch (error) {
        nextErrors.attributes = 'Attributes must be valid JSON';
      }
    }

    setErrors(nextErrors);
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      // The form scrolls inside the modal, so an inline error can be out of
      // view — always say why nothing was saved.
      toast.error(firstError);
    }
    return !firstError;
  };

  const buildPayload = () => {
    const formData = new FormData();

    appendIfDefined(formData, 'productName', form.productName.trim());
    appendIfDefined(formData, 'categoryId', form.categoryId);
    appendIfDefined(formData, 'subcategoryId', form.subcategoryId);
    // appendIfDefined(formData, 'brandId', form.brandId);
    appendIfDefined(formData, 'attributes', form.attributes);
    appendIfDefined(formData, 'catalogStatus', form.catalogStatus);
    appendIfDefined(formData, 'qualityNotes', form.qualityNotes);
    appendIfDefined(formData, 'description', form.description);
    appendIfDefined(formData, 'unitType', form.unitType);
    appendIfDefined(formData, 'unitValue', form.unitValue);
    appendIfDefined(
      formData,
      'unitLabel',
      form.unitLabel || `${form.unitValue} ${form.unitType}`
    );
    appendIfDefined(formData, 'defaultPrice', form.defaultPrice);
    appendIfDefined(formData, 'mrp', form.mrp);
    appendIfDefined(formData, 'currency', form.currency);
    appendIfDefined(formData, 'taxInclusive', String(form.taxInclusive));
    appendIfDefined(formData, 'barcode', form.barcode);
    appendIfDefined(formData, 'sku', form.sku);
    appendIfDefined(formData, 'tags', form.tags);
    appendIfDefined(formData, 'aliases', form.aliases);
    appendIfDefined(formData, 'searchKeywords', form.searchKeywords);
    appendIfDefined(formData, 'primaryImageUrl', form.primaryImageUrl);

    const galleryUrls = parseGalleryUrls(form.galleryUrls);

    appendIfDefined(formData, 'galleryUrls', JSON.stringify(galleryUrls));

    if (form.productImageFile instanceof File) {
      formData.append('productImage', form.productImageFile);
    }

    form.galleryFiles.forEach((file) => {
      formData.append('images', file);
    });

    return formData;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);
      const payload = buildPayload();

      if (editingProduct) {
        await adminCatalogApi.updateMasterProduct(editingProduct._id, payload);
        toast.success('Master product updated');
      } else {
        await adminCatalogApi.createMasterProduct(payload);
        toast.success('Master product created');
      }

      closeModal();
      await loadProducts(editingProduct ? pagination.page : 1);
    } catch (error) {
      const message = parseError(error);

      // A 409 means this record clashes with an existing catalog entry. Keep the
      // modal open and pin the reason next to the fields that resolve it.
      if (error?.response?.status === 409) {
        setErrors((prev) => ({ ...prev, productName: message, sku: message }));
      }

      toast.error(message, { duration: 6000 });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async (product) => {
    try {
      await adminCatalogApi.updateMasterProductStatus(product._id, !product.isActive);
      toast.success(
        `Master product ${product.isActive ? 'deactivated' : 'activated'}`
      );
      await loadProducts(pagination.page);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Delete ${product.productName}? This is only allowed when no shop inventory uses it.`
    );

    if (!confirmed) {
      return;
    }

    try {
      await adminCatalogApi.deleteMasterProduct(product._id);
      toast.success('Master product deleted');
      await loadProducts(1);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  const handleMerge = async (product) => {
    const targetProductId = window.prompt(
      `Enter the target master product ID to merge "${product.productName}" into:`
    );

    if (!targetProductId) {
      return;
    }

    try {
      const response = await adminCatalogApi.mergeMasterProduct(
        product._id,
        targetProductId.trim()
      );
      const movedCount = response.data?.moved?.length || 0;
      const skippedCount = response.data?.skipped?.length || 0;
      toast.success(`Merged product. Moved ${movedCount}, skipped ${skippedCount}.`);
      await loadProducts(pagination.page);
    } catch (error) {
      toast.error(parseError(error));
    }
  };

  const categoryOptions = categories.map((category) => ({
    value: category._id,
    label: category.name,
  }));
  // const brandOptions = brands.map((brand) => ({
  //   value: brand._id,
  //   label: brand.name,
  // }));
  const unitTypeOptions = CATALOG_UNIT_TYPES.map((unitType) => ({
    value: unitType,
    label: unitType,
  }));
  const goToPage = (page) => {
    if (page < 1 || page > pagination.pages || page === pagination.page) {
      return;
    }

    loadProducts(page);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-2xl font-black text-secondary-900">
              Master Product Catalog
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-secondary-500">
              Admin controls the product identity, category mapping, imagery,
              SKU, barcode, base specifications, and default price. Shop owners
              only inherit from this catalog.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700"
          >
            <PlusIcon className="h-5 w-5" />
            Add Master Product
          </button>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Search
            </label>
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, SKU, barcode, tags..."
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Category
            </label>
            <select
              value={filters.categoryId}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  categoryId: event.target.value,
                  subcategoryId: '',
                }))
              }
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
            >
              <option value="">All categories</option>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {/* <div>
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Brand
            </label>
            <select
              value={filters.brandId}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, brandId: event.target.value }))
              }
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
            >
              <option value="">All brands</option>
              {brandOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div> */}
        </div>

        <div className="mt-4 grid gap-4 xl:grid-cols-1">
          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-500">
              Subcategory
            </label>
            <select
              value={filters.subcategoryId}
              onChange={(event) =>
                setFilters((prev) => ({
                  ...prev,
                  subcategoryId: event.target.value,
                }))
              }
              className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-secondary-50 px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500 focus:bg-white"
            >
              <option value="">All subcategories</option>
              {filteredSearchSubcategories.map((subcategory) => (
                <option key={subcategory._id} value={subcategory._id}>
                  {subcategory.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm">
        <div className="border-b border-secondary-100 px-6 py-4">
          <p className="text-sm font-semibold text-secondary-600">
            {pagination.total} master products found
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-100">
            <thead className="bg-secondary-50">
              <tr>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Product
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Catalog Mapping
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Pricing
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  SKU / Barcode
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Updated
                </th>
                <th className="px-6 py-4 text-right text-[11px] font-bold uppercase tracking-widest text-secondary-400">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100 bg-white">
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={`skeleton-${r}`} aria-hidden="true">
                    <td className="px-6 py-4 align-top">
                      <div className="flex items-start gap-4">
                        <Skeleton rounded="rounded-2xl" className="h-14 w-14 shrink-0" />
                        <div className="flex-1 space-y-2 pt-1">
                          <Skeleton className="h-4 w-40" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </td>
                    {Array.from({ length: 4 }).map((__, c) => (
                      <td key={c} className="px-6 py-4 align-top">
                        <Skeleton className="h-3.5 w-24" />
                        <Skeleton className="mt-2 h-3 w-16" />
                      </td>
                    ))}
                    <td className="px-6 py-4 align-top">
                      <Skeleton className="h-3.5 w-20" />
                    </td>
                    <td className="px-6 py-4 align-top">
                      <div className="flex justify-end gap-2">
                        <Skeleton rounded="rounded-xl" className="h-8 w-8" />
                        <Skeleton rounded="rounded-xl" className="h-8 w-8" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-8 sm:py-12 text-center text-sm text-secondary-500">
                    No master products found.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product._id} className="hover:bg-secondary-50/80">
                    <td className="px-6 py-4 align-top">
                      <div className="flex items-start gap-4">
                        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-secondary-100">
                          {product.productImage?.primaryUrl ? (
                            <SmartImage
                              src={resolveImageUrl(product.productImage.primaryUrl)}
                              alt={product.productName}
                              background="bg-secondary-100"
                              backdrop={false}
                              className="h-full w-full"
                            />
                          ) : (
                            <PhotoIcon className="h-6 w-6 text-secondary-400" />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-secondary-900">
                            {product.productName}
                          </p>
                          <p className="mt-1 text-sm text-secondary-500">
                            {product.unit?.label || '-'}
                          </p>
                          <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-secondary-400">
                            Slug: {product.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 align-top text-sm text-secondary-700">
                      <p className="font-semibold text-secondary-900">
                        {product.categoryId?.name || '-'}
                      </p>
                      <p className="mt-1">{product.subcategoryId?.name || '-'}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {(product.tags || []).slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-secondary-100 px-2.5 py-1 text-xs font-semibold text-secondary-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 align-top text-sm text-secondary-700">
                      <p className="font-bold text-primary-700">
                        {formatCurrency(product.pricing?.defaultPrice || 0)}
                      </p>
                      <p className="mt-1 text-secondary-500">
                        MRP {formatCurrency(product.pricing?.mrp || 0)}
                      </p>
                      <p className="mt-2 text-xs text-secondary-400">
                        {product.pricing?.taxInclusive === false
                          ? 'Tax exclusive'
                          : 'Tax inclusive'}
                      </p>
                    </td>
                    <td className="px-6 py-4 align-top text-sm text-secondary-700">
                      <p>{product.identifiers?.sku || '-'}</p>
                      <p className="mt-1 text-secondary-500">
                        {product.identifiers?.barcode || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <CatalogStatusPill isActive={product.isActive} />
                    </td>
                    <td className="px-6 py-4 align-top text-sm text-secondary-700">
                      {formatDate(product.updatedAt)}
                    </td>
                    <td className="px-6 py-4 text-right align-top">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusToggle(product)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            product.isActive
                              ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <CheckCircleIcon className="h-4 w-4" />
                          {product.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-bold text-primary-700 transition hover:bg-primary-100"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100"
                        >
                          <TrashIcon className="h-4 w-4" />
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMerge(product)}
                          className="inline-flex items-center gap-2 rounded-xl border border-secondary-200 bg-secondary-50 px-3 py-2 text-xs font-bold text-secondary-700 transition hover:bg-secondary-100"
                        >
                          Merge
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-secondary-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-secondary-500">
            Page {pagination.page} of {pagination.pages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => goToPage(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => goToPage(pagination.page + 1)}
              disabled={pagination.page >= pagination.pages}
              className="rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
            onClick={closeModal}
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="relative z-10 max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-secondary-100 px-6 py-5">
              <div>
                <h3 className="text-xl font-black text-secondary-900">
                  {editingProduct ? 'Edit Master Product' : 'Create Master Product'}
                </h3>
                <p className="mt-1 text-sm text-secondary-500">
                  Control the catalog record that every shop inventory item inherits from.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-2xl bg-secondary-100 p-2 text-secondary-500 transition hover:bg-secondary-200"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="max-h-[calc(92vh-96px)] overflow-y-auto px-6 py-6"
            >
              <div className="grid gap-5 lg:grid-cols-2">
                <div className="lg:col-span-2">
                  <ImagePreviewPanel
                    form={form}
                    onRemovePrimaryFile={() => {
                      if (primaryFileInputRef.current) primaryFileInputRef.current.value = '';
                      handleFieldChange('productImageFile', null);
                    }}
                    onClearPrimaryUrl={() => handleFieldChange('primaryImageUrl', '')}
                    onRemoveGalleryUrl={(index) =>
                      handleFieldChange(
                        'galleryUrls',
                        parseGalleryUrls(form.galleryUrls).filter((_, i) => i !== index).join('\n')
                      )
                    }
                    onRemoveGalleryFile={(index) => {
                      // A file input's selection cannot be edited, so clear it;
                      // the remaining files stay in form state and still upload.
                      if (galleryFileInputRef.current) galleryFileInputRef.current.value = '';
                      handleFieldChange('galleryFiles', form.galleryFiles.filter((_, i) => i !== index));
                    }}
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Product name *</label>
                  <input
                    type="text"
                    value={form.productName}
                    onChange={(event) => handleFieldChange('productName', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="Coca Cola 500ml"
                  />
                  {errors.productName && <p className="mt-2 text-xs font-semibold text-red-600">{errors.productName}</p>}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Category *</label>
                  <select
                    value={form.categoryId}
                    onChange={(event) => handleFieldChange('categoryId', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    disabled={lookupsLoading}
                  >
                    <option value="">Select category</option>
                    {categoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && <p className="mt-2 text-xs font-semibold text-red-600">{errors.categoryId}</p>}
                  {!lookupsLoading && categoryOptions.length === 0 && (
                    <p className="mt-2 text-xs font-semibold text-amber-700">
                      No active categories yet. Create one in the Categories tab first.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Subcategory *</label>
                  <select
                    value={form.subcategoryId}
                    onChange={(event) => handleFieldChange('subcategoryId', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    disabled={lookupsLoading || !form.categoryId}
                  >
                    <option value="">Select subcategory</option>
                    {filteredFormSubcategories.map((subcategory) => (
                      <option key={subcategory._id} value={subcategory._id}>
                        {subcategory.name}
                      </option>
                    ))}
                  </select>
                  {errors.subcategoryId && <p className="mt-2 text-xs font-semibold text-red-600">{errors.subcategoryId}</p>}
                  {!lookupsLoading && form.categoryId && filteredFormSubcategories.length === 0 && (
                    <p className="mt-2 text-xs font-semibold text-amber-700">
                      This category has no active subcategories. Add one in the Subcategories tab.
                    </p>
                  )}
                </div>

                {/* <div>
                  <label className="text-sm font-bold text-secondary-800">Brand</label>
                  <select
                    value={form.brandId}
                    onChange={(event) => handleFieldChange('brandId', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    disabled={lookupsLoading}
                  >
                    <option value="">No brand</option>
                    {brandOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div> */}

                <div>
                  <label className="text-sm font-bold text-secondary-800">Catalog status</label>
                  <select
                    value={form.catalogStatus}
                    onChange={(event) => handleFieldChange('catalogStatus', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  >
                    <option value="approved">Approved</option>
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending review</option>
                    <option value="needs_fix">Needs fix</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Base specifications JSON</label>
                  <textarea
                    rows="4"
                    value={form.attributes}
                    onChange={(event) => handleFieldChange('attributes', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder='{"ram":"8GB","storage":"128GB","color":"Black"}'
                  />
                  {errors.attributes && <p className="mt-2 text-xs font-semibold text-red-600">{errors.attributes}</p>}
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Quality notes</label>
                  <textarea
                    rows="3"
                    value={form.qualityNotes}
                    onChange={(event) => handleFieldChange('qualityNotes', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Unit type *</label>
                  <select
                    value={form.unitType}
                    onChange={(event) => handleFieldChange('unitType', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  >
                    {unitTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {errors.unitType && <p className="mt-2 text-xs font-semibold text-red-600">{errors.unitType}</p>}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Unit value *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.unitValue}
                    onChange={(event) => handleFieldChange('unitValue', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                  {errors.unitValue && <p className="mt-2 text-xs font-semibold text-red-600">{errors.unitValue}</p>}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Unit label</label>
                  <input
                    type="text"
                    value={form.unitLabel}
                    onChange={(event) => handleFieldChange('unitLabel', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="500 ml"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Default price *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.defaultPrice}
                    onChange={(event) => handleFieldChange('defaultPrice', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                  {errors.defaultPrice && <p className="mt-2 text-xs font-semibold text-red-600">{errors.defaultPrice}</p>}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">MRP</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(event) => handleFieldChange('mrp', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                  {errors.mrp && <p className="mt-2 text-xs font-semibold text-red-600">{errors.mrp}</p>}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Currency</label>
                  <input
                    type="text"
                    maxLength="3"
                    value={form.currency}
                    onChange={(event) => handleFieldChange('currency', event.target.value.toUpperCase())}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                </div>

                <div className="flex items-center gap-3 pt-8">
                  <input
                    id="taxInclusive"
                    type="checkbox"
                    checked={form.taxInclusive}
                    onChange={(event) => handleFieldChange('taxInclusive', event.target.checked)}
                    className="h-4 w-4 rounded border-secondary-300 text-primary-600"
                  />
                  <label htmlFor="taxInclusive" className="text-sm font-semibold text-secondary-700">
                    Tax included in default price
                  </label>
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">SKU</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(event) => handleFieldChange('sku', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="One unique SKU per catalog record, e.g. KRS-WHT-FS-XL-001"
                  />
                  {errors.sku ? (
                    <p className="mt-2 text-xs font-semibold text-red-600">{errors.sku}</p>
                  ) : (
                    <p className="mt-2 text-xs text-secondary-500">
                      Same product in another size or colour? Create it as its own
                      record with its own SKU.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Barcode</label>
                  <input
                    type="text"
                    value={form.barcode}
                    onChange={(event) => handleFieldChange('barcode', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Description</label>
                  <textarea
                    rows="4"
                    value={form.description}
                    onChange={(event) => handleFieldChange('description', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Tags</label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(event) => handleFieldChange('tags', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="soft drink, cold beverage"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Aliases</label>
                  <input
                    type="text"
                    value={form.aliases}
                    onChange={(event) => handleFieldChange('aliases', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="coke, coca cola"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Search keywords</label>
                  <input
                    type="text"
                    value={form.searchKeywords}
                    onChange={(event) => handleFieldChange('searchKeywords', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="beverage, aerated, soda"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Primary image URL</label>
                  <input
                    type="text"
                    value={form.primaryImageUrl}
                    onChange={(event) => handleFieldChange('primaryImageUrl', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="https://..."
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-secondary-800">Upload primary image</label>
                  <input
                    ref={primaryFileInputRef}
                    type="file"
                    accept={CATALOG_IMAGE_ACCEPT}
                    onChange={async (event) => {
                      const input = event.target;
                      const file = input.files?.[0] || null;
                      const problem = file && (await checkCatalogImages([file]));
                      if (problem) {
                        toast.error(problem, { duration: 8000 });
                        input.value = '';
                        handleFieldChange('productImageFile', null);
                        return;
                      }
                      handleFieldChange('productImageFile', file);
                    }}
                    className="mt-2 block w-full cursor-pointer rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition file:mr-4 file:rounded-xl file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-700"
                  />
                  <p className="mt-2 text-xs text-secondary-500">
                    {CATALOG_IMAGE_HINT}
                  </p>
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Gallery image URLs</label>
                  <textarea
                    rows="4"
                    value={form.galleryUrls}
                    onChange={(event) => handleFieldChange('galleryUrls', event.target.value)}
                    className="mt-2 block w-full rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition focus:border-primary-500"
                    placeholder="One URL per line or comma-separated"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="text-sm font-bold text-secondary-800">Upload gallery images</label>
                  <input
                    ref={galleryFileInputRef}
                    type="file"
                    accept={CATALOG_IMAGE_ACCEPT}
                    multiple
                    onChange={async (event) => {
                      const input = event.target;
                      const files = Array.from(input.files || []);
                      if (files.length > MAX_GALLERY_FILES) {
                        toast.error(`Upload at most ${MAX_GALLERY_FILES} gallery images`);
                        input.value = '';
                        handleFieldChange('galleryFiles', []);
                        return;
                      }
                      const problem = await checkCatalogImages(files);
                      if (problem) {
                        toast.error(problem, { duration: 8000 });
                        input.value = '';
                        handleFieldChange('galleryFiles', []);
                        return;
                      }
                      handleFieldChange('galleryFiles', files);
                    }}
                    className="mt-2 block w-full cursor-pointer rounded-2xl border border-secondary-200 bg-white px-4 py-3 text-sm text-secondary-900 shadow-sm outline-none transition file:mr-4 file:rounded-xl file:border-0 file:bg-primary-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-700"
                  />
                  <p className="mt-2 text-xs text-secondary-500">
                    Up to {MAX_GALLERY_FILES} images · {CATALOG_IMAGE_HINT}
                  </p>
                  {errors.galleryFiles && <p className="mt-2 text-xs font-semibold text-red-600">{errors.galleryFiles}</p>}
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3 border-t border-secondary-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-2xl border border-secondary-200 px-5 py-3 text-sm font-semibold text-secondary-700 transition hover:bg-secondary-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-2xl bg-primary-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? <span className="inline-flex items-center gap-2"><Spinner size="sm" />Saving...</span>
                    : editingProduct
                    ? 'Update Master Product'
                    : 'Create Master Product'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default MasterProductManager;

