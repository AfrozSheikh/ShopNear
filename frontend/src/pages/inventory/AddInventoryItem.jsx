import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckIcon, ChevronLeftIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import CatalogProductPicker from '../../components/catalog/CatalogProductPicker';
import PricingModeToggle from '../../components/inventory/PricingModeToggle';
import SpecificationEditor from '../../components/inventory/SpecificationEditor';
import { Field } from '../../components/inventory/FormPrimitives';
import QuantityStepper from '../../components/inventory/QuantityStepper';
import CollapsibleCard from '../../components/inventory/CollapsibleCard';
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
  const productStepRef = useRef(null);

  const { data: categoriesData } = useQuery({
    queryKey: ['catalog-categories', shopId],
    queryFn: () => shopCatalogApi.getCategories(shopId),
    enabled: Boolean(shopId),
  });
  const catalogEmpty = !!(categoriesData && (categoriesData.data?.categories || []).length === 0);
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

  const handleProductSelect = async (product) => {
    setSelectedProduct(product);
    setSelectedVariantId('');
    setSpecifications([]);
    setErrors((prev) => ({ ...prev, product: '', productVariantId: '' }));
    window.requestAnimationFrame(() =>
      productStepRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    );

    // Search results are trimmed; the full record carries variants and specs.
    try {
      const response = await shopCatalogApi.getProductById(shopId, product._id);
      const fullProduct = response.data?.product;
      if (!fullProduct) return;
      setSelectedProduct((prev) => (prev?._id === product._id ? fullProduct : prev));
      if (fullProduct.variants?.length === 1) {
        setSelectedVariantId(fullProduct.variants[0]._id);
      }
    } catch (error) {
      // Keep the search-result copy; it has enough to save the listing.
    }
  };

  const handleProductClear = () => {
    setSelectedProduct(null);
    setSelectedVariantId('');
    setSpecifications([]);
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!selectedProduct) nextErrors.product = 'Please choose a product from the catalog';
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
          ...(spec.hidden ? { hidden: true } : {}),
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

  const hasDiscount = form.discountPrice !== '' && finalPrice < sellingPrice;
  const filledSpecCount = specifications.filter((spec) => spec.label?.trim() && spec.value?.trim()).length;
  const extrasCount = [
    filledSpecCount > 0,
    optionRows.length > 0,
    listingDescription.trim() || listingFiles.length > 0,
  ].filter(Boolean).length;
  const countBadge = (count, verb = 'added') =>
    count > 0 ? (
      <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
        {count} {verb}
      </span>
    ) : null;

  return (
    <div className={`lg:mx-auto lg:max-w-3xl lg:pb-0 ${selectedProduct ? 'pb-28' : 'pb-8'}`}>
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

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        <StepCard
          ref={productStepRef}
          number={1}
          title="Choose the product"
          subtitle={selectedProduct ? null : 'Search or tap a category to browse'}
          done={Boolean(selectedProduct)}
        >
          <CatalogProductPicker
            shopId={shopId}
            selectedProduct={selectedProduct}
            selectedVariant={selectedVariant}
            onSelect={handleProductSelect}
            onClear={handleProductClear}
            error={errors.product}
          />

          {selectedProduct?.variants?.length > 0 && (
            <Field label="Which one?" required error={errors.productVariantId}>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.variants.map((variant) => {
                  const active = variant._id === selectedVariantId;
                  return (
                    <button
                      key={variant._id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant._id);
                        setErrors((prev) => ({ ...prev, productVariantId: '' }));
                      }}
                      aria-pressed={active}
                      className={`rounded-xl border-2 px-3.5 py-2 text-left text-sm transition-colors ${
                        active
                          ? 'border-primary-600 bg-primary-50 text-primary-800'
                          : errors.productVariantId
                            ? 'border-red-300 bg-white text-secondary-700'
                            : 'border-secondary-200 bg-white text-secondary-700 hover:border-primary-300'
                      }`}
                    >
                      <span className="block font-semibold">{variant.variantName}</span>
                      {variant.pricing?.defaultPrice !== undefined && (
                        <span className="block text-xs text-secondary-500">
                          {formatCurrency(variant.pricing.defaultPrice)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </Field>
          )}
        </StepCard>

        {selectedProduct && (
          <>
            <StepCard number={2} title="Price & stock">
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

              <div className="grid gap-3 border-t border-secondary-100 pt-4 sm:grid-cols-2">
                <Field
                  label="How many do you have?"
                  required
                  error={errors.stockQuantity}
                  hint={trackVariantStock ? 'Total of all combinations — set per combination below' : undefined}
                >
                  <QuantityStepper
                    label="Stock quantity"
                    value={trackVariantStock ? String(combinationStockTotal) : form.stockQuantity}
                    onChange={(value) => updateForm('stockQuantity', value)}
                    disabled={trackVariantStock}
                    invalid={Boolean(errors.stockQuantity)}
                  />
                </Field>
                <Field label="Show to customers?">
                  <div role="radiogroup" aria-label="Availability" className="grid grid-cols-3 gap-1 rounded-xl bg-secondary-100 p-1">
                    {AVAILABILITY_OPTIONS.map((option) => {
                      const active = form.availabilityStatus === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateForm('availabilityStatus', option.value)}
                          className={`rounded-lg px-1 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                            active ? `bg-white shadow-sm ${option.activeClass}` : 'text-secondary-600 hover:text-secondary-800'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>
              </div>
            </StepCard>

            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <h2 className="text-sm font-bold text-secondary-900">
                  More details <span className="font-normal text-secondary-500">(optional)</span>
                </h2>
                {extrasCount === 0 && (
                  <p className="text-xs text-secondary-500">You can skip these and save</p>
                )}
              </div>

              <CollapsibleCard
                title="Photos & description"
                description="Add your own photos or notes for customers"
                badge={countBadge((listingFiles.length > 0 ? 1 : 0) + (listingDescription.trim() ? 1 : 0))}
              >
                <ListingDetailsEditor
                  description={listingDescription}
                  onDescriptionChange={setListingDescription}
                  catalogDescription={selectedProduct?.description || ''}
                  newFiles={listingFiles}
                  onNewFilesChange={setListingFiles}
                  onError={(message) => toast.error(message)}
                />
              </CollapsibleCard>

              <CollapsibleCard
                title="Size, colour & other choices"
                description="Let customers pick e.g. Size or Colour"
                badge={countBadge(optionRows.length)}
                forceOpen={Boolean(errors.options)}
              >
                <ProductOptionsEditor
                  rows={optionRows}
                  onChange={(next) => {
                    setOptionRows(next);
                    if (!next.length) setTrackVariantStock(false);
                    setErrors((prev) => ({ ...prev, options: '' }));
                  }}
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
                  />
                )}
                {errors.options && <p className="text-sm text-red-600">{errors.options}</p>}
              </CollapsibleCard>

              <CollapsibleCard
                title="Specifications"
                description="Check what customers see — edit, hide or add details"
                badge={countBadge(filledSpecCount, 'changed')}
                forceOpen={Boolean(errors.specifications)}
              >
                <SpecificationEditor
                  specifications={specifications}
                  onChange={(next) => {
                    setSpecifications(next);
                    setErrors((prev) => ({ ...prev, specifications: '' }));
                  }}
                  catalogSpecifications={catalogSpecifications}
                />
                {errors.specifications && (
                  <p className="text-sm text-red-600">{errors.specifications}</p>
                )}
              </CollapsibleCard>

              <CollapsibleCard
                title="Stock alerts & storage"
                description="Low-stock warning, shelf, batch and expiry"
                forceOpen={Boolean(errors.minimumStockAlert || errors.reorderPoint)}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Warn me when stock falls to" error={errors.minimumStockAlert}>
                    <QuantityStepper
                      label="Low stock alert"
                      value={form.minimumStockAlert}
                      onChange={(value) => updateForm('minimumStockAlert', value)}
                      invalid={Boolean(errors.minimumStockAlert)}
                    />
                  </Field>
                  <Field label="Reorder point" error={errors.reorderPoint}>
                    <QuantityStepper
                      label="Reorder point"
                      value={form.reorderPoint}
                      onChange={(value) => updateForm('reorderPoint', value)}
                      invalid={Boolean(errors.reorderPoint)}
                    />
                  </Field>
                  <Field label="Shelf or location">
                    <input
                      type="text"
                      value={form.locationInShop}
                      onChange={(event) => updateForm('locationInShop', event.target.value)}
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
              </CollapsibleCard>
            </section>

            <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-secondary-200 bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur lg:static lg:rounded-2xl lg:border lg:px-5 lg:pb-3 lg:shadow-none lg:backdrop-blur-none">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-secondary-500">Customer pays</p>
                <p className="flex items-baseline gap-2 truncate">
                  <span className="text-lg font-bold text-primary-700">{formatCurrency(finalPrice || 0)}</span>
                  {hasDiscount && (
                    <span className="text-xs text-secondary-400 line-through">{formatCurrency(sellingPrice)}</span>
                  )}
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
                className="min-w-[9rem] rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:bg-primary-300"
              >
                {submitting ? 'Saving...' : 'Add to shop'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
};

const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Available', activeClass: 'text-emerald-700' },
  { value: 'unavailable', label: 'Unavailable',activeClass: 'text-amber-700' },
  { value: 'discontinued', label: 'Discontinued', activeClass: 'text-secondary-800' },
];

/** A numbered step of the form, ticked off once it is complete. */
const StepCard = React.forwardRef(({ number, title, subtitle = null, done = false, children }, ref) => (
  <section ref={ref} className="scroll-mt-24 space-y-4 rounded-2xl border border-secondary-200 bg-white p-4 sm:p-5">
    <div className="flex items-center gap-3">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
          done ? 'bg-emerald-500 text-white' : 'bg-primary-600 text-white'
        }`}
      >
        {done ? <CheckIcon className="h-4 w-4" /> : number}
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-bold text-secondary-900">{title}</h2>
        {subtitle && <p className="text-xs text-secondary-500">{subtitle}</p>}
      </div>
    </div>
    {children}
  </section>
));
StepCard.displayName = 'StepCard';

export default AddInventoryItem;
