// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import CategorySelect from '../../components/catalog/CategorySelect';
import SubcategorySelect from '../../components/catalog/SubcategorySelect';
import ProductAutocomplete from '../../components/catalog/ProductAutocomplete';
import ProductPreviewCard from '../../components/catalog/ProductPreviewCard';
import PricingModeToggle from '../../components/inventory/PricingModeToggle';
import SpecificationEditor from '../../components/inventory/SpecificationEditor';
import { Field, FormSection } from '../../components/inventory/FormPrimitives';
import ProductOptionsEditor from '../../components/inventory/ProductOptionsEditor';
import VariantStockTable, {
  tableToVariantStock,
  validateVariantTable,
} from '../../components/inventory/VariantStockTable';
import ListingDetailsEditor from '../../components/inventory/ListingDetailsEditor';
import { Skeleton, SkeletonScreen, PageHeaderSkeleton, FormSkeleton } from '../../components/ui/Skeleton';
import { rowsToOptions, validateOptionRows } from '../../utils/productOptions';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { shopCatalogApi } from '../../api/shopCatalog';
import { shopsApi } from '../../api/shops';
import { formatCurrency, parseError } from '../../utils/helpers';
import {
  getCatalogSpecifications,
  specificationKey,
} from '../../utils/catalogInventory';

const defaultFormState = {
  useDefaultPrice: true,
  customPrice: '',
  discountPrice: '',
  stockQuantity: '0',
  minimumStockAlert: '5',
  reorderPoint: '10',
  availabilityStatus: 'available',
  locationInShop: '',
  batchNumber: '',
  expiryDate: '',
};

const AddInventorySkeleton = () => (
  <SkeletonScreen label="Loading catalog">
    <div className="pb-28 lg:mx-auto lg:max-w-3xl lg:pb-0">
      <PageHeaderSkeleton back />
      <div className="space-y-7">
        <div className="space-y-3">
          <Skeleton className="h-2.5 w-20" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton rounded="rounded-xl" className="h-11" />
            <Skeleton rounded="rounded-xl" className="h-11" />
          </div>
          <Skeleton rounded="rounded-xl" className="h-11 w-full" />
        </div>
        <FormSkeleton sections={2} fields={2} columns={2} />
        <div className="space-y-3">
          <Skeleton className="h-2.5 w-28" />
          <Skeleton rounded="rounded-2xl" className="h-24 w-full" />
        </div>
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-secondary-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:rounded-2xl lg:border lg:px-5 lg:pb-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-20" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton rounded="rounded-xl" className="hidden h-11 w-24 sm:block" />
          <Skeleton rounded="rounded-xl" className="h-11 w-32" />
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

const AddInventoryItem = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const { data: categoriesData } = useQuery({
    queryKey: ['catalog-categories', shopId],
    queryFn: () => shopCatalogApi.getCategories(shopId),
    enabled: Boolean(shopId),
  });
  const catalogEmpty = !!(categoriesData && (categoriesData.data?.categories || []).length === 0);
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [form, setForm] = useState(defaultFormState);
  const [specifications, setSpecifications] = useState([]);
  const [optionRows, setOptionRows] = useState([]);
  const [trackVariantStock, setTrackVariantStock] = useState(false);
  const [variantTable, setVariantTable] = useState({});
  const [listingDescription, setListingDescription] = useState('');
  const [listingFiles, setListingFiles] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchShop = async () => {
      try {
        setLoading(true);
        const response = await shopsApi.getShopById(shopId);
        setShop(response.data.shop);
      } catch (error) {
        toast.error('Failed to load shop details');
        navigate('/dashboard/my-shops');
      } finally {
        setLoading(false);
      }
    };

    fetchShop();
  }, [navigate, shopId]);

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    setSubcategoryId('');
    setSelectedProduct(null);
    setSelectedVariantId('');
    setSpecifications([]);
    setErrors((prev) => ({
      ...prev,
      categoryId: '',
      subcategoryId: '',
      product: '',
      productVariantId: '',
    }));
  };

  const handleSubcategoryChange = (value) => {
    setSubcategoryId(value);
    setSelectedProduct(null);
    setSelectedVariantId('');
    setSpecifications([]);
    setErrors((prev) => ({
      ...prev,
      subcategoryId: '',
      product: '',
      productVariantId: '',
    }));
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!categoryId) nextErrors.categoryId = 'Category is required';
    if (!subcategoryId) nextErrors.subcategoryId = 'Subcategory is required';
    if (!selectedProduct) nextErrors.product = 'Please select a catalog product';
    if (selectedProduct?.variants?.length > 0 && !selectedVariantId) {
      nextErrors.productVariantId = 'Please select a variant';
    }

    const stockQuantity = Number(form.stockQuantity);
    const minimumStockAlert = Number(form.minimumStockAlert);
    const reorderPoint = Number(form.reorderPoint);
    const customPrice = form.customPrice === '' ? null : Number(form.customPrice);
    const discountPrice = form.discountPrice === '' ? null : Number(form.discountPrice);
    const selectedVariant = selectedProduct?.variants?.find(
      (variant) => variant._id === selectedVariantId
    );
    const defaultPrice =
      selectedVariant?.pricing?.defaultPrice ||
      selectedProduct?.pricing?.defaultPrice ||
      0;
    const effectivePrice = form.useDefaultPrice ? defaultPrice : customPrice;

    if (Number.isNaN(stockQuantity) || stockQuantity < 0) {
      nextErrors.stockQuantity = 'Stock quantity must be 0 or more';
    }

    if (Number.isNaN(minimumStockAlert) || minimumStockAlert < 0) {
      nextErrors.minimumStockAlert = 'Must be 0 or more';
    }

    if (Number.isNaN(reorderPoint) || reorderPoint < 0) {
      nextErrors.reorderPoint = 'Must be 0 or more';
    }

    if (!form.useDefaultPrice) {
      if (form.customPrice === '') {
        nextErrors.customPrice = 'Enter your selling price';
      } else if (Number.isNaN(customPrice) || customPrice < 0) {
        nextErrors.customPrice = 'Selling price must be 0 or more';
      }
    }

    if (form.discountPrice !== '') {
      if (Number.isNaN(discountPrice) || discountPrice < 0) {
        nextErrors.discountPrice = 'Discount price must be 0 or more';
      } else if (discountPrice > effectivePrice) {
        nextErrors.discountPrice = 'Cannot exceed the selling price';
      }
    }

    const filledSpecifications = specifications.filter(
      (spec) => spec.label?.trim() || spec.value?.trim()
    );
    if (
      filledSpecifications.some(
        (spec) => !spec.label?.trim() || !spec.value?.trim()
      )
    ) {
      nextErrors.specifications = 'Every specification needs a label and a value';
    }

    const optionsError = validateOptionRows(optionRows);
    if (optionsError) {
      nextErrors.options = optionsError;
    } else if (trackVariantStock) {
      const variantError = validateVariantTable(optionRows, variantTable);
      if (variantError) nextErrors.options = variantError;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    try {
      setSubmitting(true);

      const cleanedSpecifications = specifications
        .filter((spec) => spec.label?.trim() && spec.value?.trim())
        .map((spec) => ({
          key: specificationKey(spec.label),
          label: spec.label.trim(),
          value: spec.value.trim(),
        }));

      const payload = {
        masterProductId: selectedProduct._id,
        productVariantId: selectedVariantId || undefined,
        useDefaultPrice: form.useDefaultPrice,
        customPrice: form.useDefaultPrice ? null : Number(form.customPrice),
        discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
        stockQuantity: Number(form.stockQuantity),
        minimumStockAlert: Number(form.minimumStockAlert),
        reorderPoint: Number(form.reorderPoint),
        availabilityStatus: form.availabilityStatus,
        specifications: cleanedSpecifications,
        options: rowsToOptions(optionRows),
        trackVariantStock,
        ...(trackVariantStock
          ? { variantStock: tableToVariantStock(optionRows, variantTable) }
          : {}),
        listingDescription: listingDescription.trim() || undefined,
        locationInShop: form.locationInShop || undefined,
        batchNumber: form.batchNumber || undefined,
        expiryDate: form.expiryDate || undefined,
        reason: 'Initial inventory setup',
      };

      const created = await shopInventoryV2Api.createInventoryItem(shopId, payload);

      // Photos go up once the listing exists. A failed upload keeps the
      // listing; the owner can add photos again from the edit page.
      const inventoryId = created?.data?.inventory?._id;
      if (inventoryId && listingFiles.length) {
        try {
          await shopInventoryV2Api.uploadInventoryImages(shopId, inventoryId, listingFiles);
        } catch (uploadError) {
          toast.error(`Product added, but the photos failed to upload: ${parseError(uploadError)}`);
          navigate(`/dashboard/shop/${shopId}/inventory/${inventoryId}`);
          return;
        }
      }

      toast.success('Product added');
      navigate(`/dashboard/shop/${shopId}/inventory`);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <AddInventorySkeleton />;

  const selectedVariant = selectedProduct?.variants?.find(
    (variant) => variant._id === selectedVariantId
  );
  const catalogSpecifications = getCatalogSpecifications(
    selectedProduct,
    selectedVariant
  );
  const adminPrice =
    selectedVariant?.pricing?.defaultPrice ??
    selectedProduct?.pricing?.defaultPrice ??
    0;
  const sellingPrice = form.useDefaultPrice
    ? adminPrice
    : Number(form.customPrice || 0);
  const finalPrice =
    form.discountPrice !== '' ? Number(form.discountPrice) : sellingPrice;
  const combinationStockTotal = Object.values(variantTable).reduce(
    (sum, entry) => sum + (Number(entry.stockQuantity) || 0),
    0
  );

  return (
    <div className="pb-28 lg:mx-auto lg:max-w-3xl lg:pb-0">
      <div className="mb-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
          aria-label="Back to inventory"
          className="-ml-2 rounded-full p-2 text-secondary-500 transition-colors hover:bg-secondary-100"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">
            Add Product
          </h1>
          {shop?.name && (
            <p className="truncate text-xs text-secondary-500">{shop.name}</p>
          )}
        </div>
      </div>

      {catalogEmpty && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            The master catalog is empty. An admin has to add products at{' '}
            <a href="/admin/catalog" className="font-semibold underline">
              /admin/catalog
            </a>{' '}
            first.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-7">
        <FormSection title="Product">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category" required error={errors.categoryId}>
              <CategorySelect
                shopId={shopId}
                value={categoryId}
                onChange={handleCategoryChange}
              />
            </Field>
            <Field label="Subcategory" required error={errors.subcategoryId}>
              <SubcategorySelect
                shopId={shopId}
                categoryId={categoryId}
                value={subcategoryId}
                onChange={handleSubcategoryChange}
              />
            </Field>
          </div>

          <Field label="Product" required error={errors.product}>
            <ProductAutocomplete
              shopId={shopId}
              categoryId={categoryId}
              subcategoryId={subcategoryId}
              selectedProduct={selectedProduct}
              onSelect={async (product) => {
                try {
                  const response = await shopCatalogApi.getProductById(shopId, product._id);
                  setSelectedProduct(response.data?.product || product);
                } catch (error) {
                  setSelectedProduct(product);
                }
                setSelectedVariantId('');
                setErrors((prev) => ({
                  ...prev,
                  product: '',
                  productVariantId: '',
                }));
              }}
              onClear={() => {
                setSelectedProduct(null);
                setSelectedVariantId('');
              }}
            />
          </Field>

          {selectedProduct && (
            <ProductPreviewCard product={selectedProduct} variant={selectedVariant} />
          )}

          {selectedProduct?.variants?.length > 0 && (
            <Field label="Variant" required error={errors.productVariantId}>
              <select
                value={selectedVariantId}
                onChange={(event) => {
                  setSelectedVariantId(event.target.value);
                  setErrors((prev) => ({ ...prev, productVariantId: '' }));
                }}
                className={`input-field ${errors.productVariantId ? 'border-red-500' : ''}`}
              >
                <option value="">Select variant</option>
                {selectedProduct.variants.map((variant) => (
                  <option key={variant._id} value={variant._id}>
                    {variant.variantName}
                    {variant.pricing?.defaultPrice !== undefined
                      ? ` - ${formatCurrency(variant.pricing.defaultPrice)}`
                      : ''}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </FormSection>

        <FormSection title="Price">
          <PricingModeToggle
            product={
              selectedVariant
                ? {
                    ...selectedProduct,
                    pricing: selectedVariant.pricing || selectedProduct?.pricing,
                  }
                : selectedProduct
            }
            useDefaultPrice={form.useDefaultPrice}
            customPrice={form.customPrice}
            onUseDefaultPriceChange={(value) =>
              setForm((prev) => ({
                ...prev,
                useDefaultPrice: value,
                customPrice: value ? '' : prev.customPrice,
              }))
            }
            onCustomPriceChange={(value) => updateForm('customPrice', value)}
            discountPrice={form.discountPrice}
            onDiscountPriceChange={(value) => updateForm('discountPrice', value)}
            customPriceError={errors.customPrice}
            discountPriceError={errors.discountPrice}
          />
        </FormSection>

        <FormSection title="Stock">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Opening stock"
              required
              error={errors.stockQuantity}
              hint={trackVariantStock ? 'Total of all combinations — set per combination below' : undefined}
            >
              <input
                type="number"
                inputMode="numeric"
                min="0"
                value={trackVariantStock ? combinationStockTotal : form.stockQuantity}
                onChange={(event) => updateForm('stockQuantity', event.target.value)}
                disabled={trackVariantStock}
                className={`input-field ${errors.stockQuantity ? 'border-red-500' : ''}`}
              />
            </Field>
            <Field label="Availability">
              <select
                value={form.availabilityStatus}
                onChange={(event) =>
                  updateForm('availabilityStatus', event.target.value)
                }
                className="input-field"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
                <option value="discontinued">Discontinued</option>
              </select>
            </Field>
          </div>

          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-secondary-200 px-4 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
          >
            More options
            <ChevronDownIcon
              className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`}
            />
          </button>

          {showMore && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Low stock alert at" error={errors.minimumStockAlert}>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={form.minimumStockAlert}
                  onChange={(event) =>
                    updateForm('minimumStockAlert', event.target.value)
                  }
                  className={`input-field ${errors.minimumStockAlert ? 'border-red-500' : ''}`}
                />
              </Field>
              <Field label="Reorder point" error={errors.reorderPoint}>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={form.reorderPoint}
                  onChange={(event) => updateForm('reorderPoint', event.target.value)}
                  className={`input-field ${errors.reorderPoint ? 'border-red-500' : ''}`}
                />
              </Field>
              <Field label="Shelf or location">
                <input
                  type="text"
                  value={form.locationInShop}
                  onChange={(event) =>
                    updateForm('locationInShop', event.target.value)
                  }
                  className="input-field"
                  placeholder="Aisle 2 / Rack B"
                />
              </Field>
              <Field label="Batch number">
                <input
                  type="text"
                  value={form.batchNumber}
                  onChange={(event) => updateForm('batchNumber', event.target.value)}
                  className="input-field"
                />
              </Field>
              <Field label="Expiry date">
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(event) => updateForm('expiryDate', event.target.value)}
                  className="input-field"
                />
              </Field>
            </div>
          )}
        </FormSection>

        <FormSection title="Specifications">
          <SpecificationEditor
            specifications={specifications}
            onChange={(next) => {
              setSpecifications(next);
              setErrors((prev) => ({ ...prev, specifications: '' }));
            }}
            catalogSpecifications={catalogSpecifications}
            disabled={!selectedProduct}
          />
          {errors.specifications && (
            <p className="text-sm text-red-600">{errors.specifications}</p>
          )}
        </FormSection>

        <FormSection title="Product attributes / variants (optional)">
          <p className="text-xs text-secondary-500">
            Add the choices a customer makes when buying this product — e.g. Size, Color, Storage or Flavour — with their values.
            Leave empty if there is nothing to choose.
          </p>
          <ProductOptionsEditor
            rows={optionRows}
            onChange={(next) => {
              setOptionRows(next);
              if (!next.length) setTrackVariantStock(false);
              setErrors((prev) => ({ ...prev, options: '' }));
            }}
            disabled={!selectedProduct}
            lockRequired={trackVariantStock}
          />
          {optionRows.length > 0 && (
            <label className="flex items-start gap-2.5 rounded-xl border border-secondary-200 p-3 text-sm">
              <input
                type="checkbox"
                checked={trackVariantStock}
                onChange={(event) => {
                  setTrackVariantStock(event.target.checked);
                  setErrors((prev) => ({ ...prev, options: '' }));
                }}
                disabled={!selectedProduct}
                className="mt-0.5 h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
              />
              <span>
                <span className="font-semibold text-secondary-800">Track stock &amp; price per combination</span>
                <span className="block text-xs text-secondary-500">
                  e.g. Black / L has its own stock and can cost more. Customers can only buy combinations that are in stock.
                </span>
              </span>
            </label>
          )}
          {trackVariantStock && (
            <VariantStockTable
              optionRows={optionRows}
              value={variantTable}
              onChange={setVariantTable}
              listingPrice={finalPrice || undefined}
              disabled={!selectedProduct}
            />
          )}
          {errors.options && <p className="text-sm text-red-600">{errors.options}</p>}
        </FormSection>

        <FormSection title="Your listing details (optional)">
          <ListingDetailsEditor
            description={listingDescription}
            onDescriptionChange={setListingDescription}
            catalogDescription={selectedProduct?.description || ''}
            newFiles={listingFiles}
            onNewFilesChange={setListingFiles}
            disabled={!selectedProduct}
            onError={(message) => toast.error(message)}
          />
        </FormSection>

        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-secondary-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:static lg:rounded-2xl lg:border lg:px-5 lg:pb-3 lg:backdrop-blur-none">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-secondary-500">Customer pays</p>
            <p className="truncate text-lg font-bold text-primary-700">
              {formatCurrency(finalPrice || 0)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
            className="hidden rounded-xl border border-secondary-200 px-5 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50 sm:block"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:bg-primary-300"
          >
            {submitting ? 'Saving...' : 'Save product'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddInventoryItem;

