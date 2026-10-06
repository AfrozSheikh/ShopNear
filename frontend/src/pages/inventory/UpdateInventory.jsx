import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronDownIcon, ChevronLeftIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import ProductPreviewCard from '../../components/catalog/ProductPreviewCard';
import PricingModeToggle from '../../components/inventory/PricingModeToggle';
import SpecificationEditor from '../../components/inventory/SpecificationEditor';
import { Field, FormSection } from '../../components/inventory/FormPrimitives';
import ProductOptionsEditor from '../../components/inventory/ProductOptionsEditor';
import VariantStockTable, {
  tableToVariantStock,
  validateVariantTable,
  variantStockToTable,
} from '../../components/inventory/VariantStockTable';
import ListingDetailsEditor from '../../components/inventory/ListingDetailsEditor';
import { Skeleton, SkeletonScreen, PageHeaderSkeleton, FormSkeleton } from '../../components/ui/Skeleton';
import { optionsToRows, rowsToOptions, validateOptionRows } from '../../utils/productOptions';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { formatCurrency, parseError } from '../../utils/helpers';
import {
  getCatalogItemDefaultPrice,
  getCatalogSpecifications,
  getInventoryDisplayPrice,
  getInventoryStockStatus,
  isInternalSpecificationKey,
  specificationKey,
} from '../../utils/catalogInventory';

const defaultSettings = {
  useDefaultPrice: true,
  customPrice: '',
  discountPrice: '',
  availabilityStatus: 'available',
  minimumStockAlert: '5',
  reorderPoint: '10',
  locationInShop: '',
  batchNumber: '',
  expiryDate: '',
};

const ADJUSTMENT_TYPES = [
  { value: 'set', label: 'Set' },
  { value: 'add', label: 'Add' },
  { value: 'remove', label: 'Remove' },
];

const UpdateInventorySkeleton = () => (
  <SkeletonScreen label="Loading product">
    <div className="pb-28 lg:mx-auto lg:max-w-3xl lg:pb-0">
      <PageHeaderSkeleton back subtitle={false} />
      <div className="space-y-7">
        <div className="flex gap-3 rounded-2xl border border-secondary-100 bg-white p-3">
          <Skeleton rounded="rounded-xl" className="h-20 w-20 shrink-0" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton rounded="rounded-full" className="h-6 w-24" />
          </div>
          <Skeleton rounded="rounded-xl" className="h-10 w-full" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton rounded="rounded-xl" className="h-11" />
            <Skeleton rounded="rounded-xl" className="h-11" />
          </div>
          <Skeleton rounded="rounded-xl" className="h-11 w-full" />
        </div>
        <FormSkeleton sections={2} fields={2} columns={2} />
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

const UpdateInventory = () => {
  const { shopId, inventoryId, productId } = useParams();
  const navigate = useNavigate();
  const itemId = inventoryId || productId;

  const [loading, setLoading] = useState(true);
  const [savingStock, setSavingStock] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [inventory, setInventory] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState('set');
  const [adjustmentQuantity, setAdjustmentQuantity] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [settings, setSettings] = useState(defaultSettings);
  const [specifications, setSpecifications] = useState([]);
  const [optionRows, setOptionRows] = useState([]);
  const [trackVariantStock, setTrackVariantStock] = useState(false);
  const [variantTable, setVariantTable] = useState({});
  const [listingDescription, setListingDescription] = useState('');
  const [listingImages, setListingImages] = useState([]);
  const [listingFiles, setListingFiles] = useState([]);
  const [showMore, setShowMore] = useState(false);
  const [errors, setErrors] = useState({});

  // After a save the item is re-read quietly; only the first load shows the
  // skeleton, so the page doesn't flash and jump back to the top.
  const loadInventoryItem = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const response = await shopInventoryV2Api.getInventoryItemById(shopId, itemId);
      const item = response.data.inventory;
      setInventory(item);
      setAdjustmentQuantity(String(item.stock?.stockQuantity || 0));
      setSpecifications(
        (item.specifications || [])
          .filter((spec) => !isInternalSpecificationKey(spec.key || spec.label))
          .map((spec) => ({
            label: spec.label || '',
            value: spec.value || '',
            ...(spec.hidden ? { hidden: true } : {}),
          }))
      );
      setOptionRows(optionsToRows(item.options));
      setTrackVariantStock(Boolean(item.trackVariantStock));
      setVariantTable(variantStockToTable(item.variantStock));
      setListingDescription(item.listing?.description || '');
      setListingImages(item.listing?.images || []);
      setListingFiles([]);
      setSettings({
        useDefaultPrice: item.pricing?.useDefaultPrice !== false,
        customPrice:
          item.pricing?.useDefaultPrice === false && item.pricing?.customPrice !== undefined
            ? String(item.pricing.customPrice)
            : '',
        discountPrice:
          item.pricing?.discountPrice !== undefined && item.pricing?.discountPrice !== null
            ? String(item.pricing.discountPrice)
            : '',
        availabilityStatus: item.availabilityStatus || 'available',
        minimumStockAlert: String(item.stock?.minimumStockAlert ?? 5),
        reorderPoint: String(item.stock?.reorderPoint ?? 10),
        locationInShop: item.operational?.locationInShop || '',
        batchNumber: item.operational?.batchNumber || '',
        expiryDate: item.operational?.expiryDate
          ? new Date(item.operational.expiryDate).toISOString().split('T')[0]
          : '',
      });
    } catch (error) {
      toast.error('Failed to load inventory item');
      navigate(`/dashboard/shop/${shopId}/inventory`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventoryItem();
  }, [itemId, shopId]);

  const updateSettingsField = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const validateSettings = () => {
    const nextErrors = {};
    const customPrice =
      settings.customPrice === '' ? null : Number(settings.customPrice);
    const discountPrice =
      settings.discountPrice === '' ? null : Number(settings.discountPrice);
    const sellingPrice = settings.useDefaultPrice
      ? getCatalogItemDefaultPrice(inventory?.masterProduct, inventory?.productVariant)
      : customPrice;

    if (!settings.useDefaultPrice) {
      if (settings.customPrice === '') {
        nextErrors.customPrice = 'Enter your selling price';
      } else if (Number.isNaN(customPrice) || customPrice < 0) {
        nextErrors.customPrice = 'Selling price must be 0 or more';
      }
    }

    if (settings.discountPrice !== '') {
      if (Number.isNaN(discountPrice) || discountPrice < 0) {
        nextErrors.discountPrice = 'Discount price must be 0 or more';
      } else if (discountPrice > sellingPrice) {
        nextErrors.discountPrice = 'Cannot exceed the selling price';
      }
    }

    if (
      Number.isNaN(Number(settings.minimumStockAlert)) ||
      Number(settings.minimumStockAlert) < 0
    ) {
      nextErrors.minimumStockAlert = 'Must be 0 or more';
    }

    if (
      Number.isNaN(Number(settings.reorderPoint)) ||
      Number(settings.reorderPoint) < 0
    ) {
      nextErrors.reorderPoint = 'Must be 0 or more';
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

  const handleStockSubmit = async (event) => {
    event.preventDefault();

    const quantity = Number(adjustmentQuantity);
    if (Number.isNaN(quantity) || quantity < 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    try {
      setSavingStock(true);
      await shopInventoryV2Api.updateInventoryStock(shopId, itemId, {
        adjustmentType,
        quantity,
        reason: adjustmentReason || undefined,
      });

      toast.success('Stock updated');
      await loadInventoryItem({ silent: true });
      setAdjustmentReason('');
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSavingStock(false);
    }
  };

  const handleDetailsSubmit = async (event) => {
    event.preventDefault();
    if (!validateSettings()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    try {
      setSavingDetails(true);
      await shopInventoryV2Api.updateInventoryItem(shopId, itemId, {
        useDefaultPrice: settings.useDefaultPrice,
        customPrice: settings.useDefaultPrice ? null : Number(settings.customPrice),
        discountPrice:
          settings.discountPrice === '' ? null : Number(settings.discountPrice),
        availabilityStatus: settings.availabilityStatus,
        specifications: specifications
          .filter((spec) => spec.label?.trim() && spec.value?.trim())
          .map((spec) => ({
            key: specificationKey(spec.label),
            label: spec.label.trim(),
            value: spec.value.trim(),
            ...(spec.hidden ? { hidden: true } : {}),
          })),
        options: rowsToOptions(optionRows),
        trackVariantStock,
        ...(trackVariantStock
          ? { variantStock: tableToVariantStock(optionRows, variantTable) }
          : {}),
        listingDescription,
        listingImageIds: listingImages.map((image) => image._id),
        minimumStockAlert: Number(settings.minimumStockAlert),
        reorderPoint: Number(settings.reorderPoint),
        locationInShop: settings.locationInShop || undefined,
        batchNumber: settings.batchNumber || undefined,
        expiryDate: settings.expiryDate || undefined,
      });

      if (listingFiles.length) {
        try {
          await shopInventoryV2Api.uploadInventoryImages(shopId, itemId, listingFiles);
        } catch (uploadError) {
          toast.error(`Changes saved, but the new photos failed to upload: ${parseError(uploadError)}`);
          await loadInventoryItem({ silent: true });
          return;
        }
      }

      toast.success('Product updated');
      await loadInventoryItem({ silent: true });
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSavingDetails(false);
    }
  };

  if (loading) return <UpdateInventorySkeleton />;

  if (!inventory) return null;

  const stockStatus = getInventoryStockStatus(inventory);
  const currentStock = inventory.stock?.stockQuantity || 0;
  const projectedStock =
    adjustmentType === 'set'
      ? Number(adjustmentQuantity || 0)
      : adjustmentType === 'add'
        ? currentStock + Number(adjustmentQuantity || 0)
        : currentStock - Number(adjustmentQuantity || 0);
  const adminPrice = getCatalogItemDefaultPrice(
    inventory.masterProduct,
    inventory.productVariant
  );
  const sellingPrice = settings.useDefaultPrice
    ? adminPrice
    : Number(settings.customPrice || 0);
  const finalPrice =
    settings.discountPrice !== ''
      ? Number(settings.discountPrice)
      : sellingPrice || getInventoryDisplayPrice(inventory);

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
        <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">
          Edit Product
        </h1>
      </div>

      <div className="space-y-7">
        <ProductPreviewCard
          product={inventory.masterProduct}
          variant={inventory.productVariant}
        />

        {inventory.trackVariantStock ? (
          <FormSection
            title="Stock"
            action={
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${stockStatus.bg} ${stockStatus.color}`}
              >
                {inventory.stock?.availableQuantity || 0} available
              </span>
            }
          >
            <p className="rounded-xl bg-secondary-50 px-4 py-3 text-sm text-secondary-600">
              {currentStock} units across {inventory.variantStock?.length || 0} combinations
              {inventory.stock?.reservedQuantity ? ` · ${inventory.stock.reservedQuantity} reserved for open orders` : ''}.
              Stock is set per combination under Product attributes below.
            </p>
          </FormSection>
        ) : (
        <form onSubmit={handleStockSubmit}>
          <FormSection
            title="Stock"
            action={
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${stockStatus.bg} ${stockStatus.color}`}
              >
                {inventory.stock?.availableQuantity || 0} available
              </span>
            }
          >
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary-100 p-1">
              {ADJUSTMENT_TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAdjustmentType(option.value)}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    adjustmentType === option.value
                      ? 'bg-white text-primary-700 shadow-sm'
                      : 'text-secondary-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={adjustmentType === 'set' ? 'New quantity' : 'Units'}>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={adjustmentQuantity}
                  onChange={(event) => setAdjustmentQuantity(event.target.value)}
                  className="input-field"
                />
              </Field>
              <Field label="Reason (optional)">
                <input
                  type="text"
                  value={adjustmentReason}
                  onChange={(event) => setAdjustmentReason(event.target.value)}
                  className="input-field"
                  placeholder="Restock, damage, correction"
                />
              </Field>
            </div>

            <div className="flex items-center gap-3">
              <p className="min-w-0 flex-1 text-xs text-secondary-500">
                {currentStock} &rarr;{' '}
                <span className="font-bold text-secondary-900">
                  {Number.isNaN(projectedStock) ? '-' : Math.max(projectedStock, 0)}
                </span>{' '}
                after update
              </p>
              <button
                type="submit"
                disabled={savingStock}
                className="rounded-xl bg-secondary-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-secondary-800 disabled:bg-secondary-400"
              >
                {savingStock ? 'Saving...' : 'Update stock'}
              </button>
            </div>
          </FormSection>
        </form>
        )}

        <form onSubmit={handleDetailsSubmit} className="space-y-7">
          <FormSection title="Price">
            <PricingModeToggle
              product={{
                ...inventory.masterProduct,
                pricing:
                  inventory.productVariant?.pricing || inventory.masterProduct?.pricing,
              }}
              useDefaultPrice={settings.useDefaultPrice}
              customPrice={settings.customPrice}
              onUseDefaultPriceChange={(value) =>
                setSettings((prev) => ({
                  ...prev,
                  useDefaultPrice: value,
                  customPrice: value ? '' : prev.customPrice,
                }))
              }
              onCustomPriceChange={(value) => updateSettingsField('customPrice', value)}
              discountPrice={settings.discountPrice}
              onDiscountPriceChange={(value) =>
                updateSettingsField('discountPrice', value)
              }
              customPriceError={errors.customPrice}
              discountPriceError={errors.discountPrice}
            />
          </FormSection>

          <FormSection title="Availability">
            <Field label="Status">
              <select
                value={settings.availabilityStatus}
                onChange={(event) =>
                  updateSettingsField('availabilityStatus', event.target.value)
                }
                className="input-field"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
                <option value="discontinued">Discontinued</option>
              </select>
            </Field>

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
                    value={settings.minimumStockAlert}
                    onChange={(event) =>
                      updateSettingsField('minimumStockAlert', event.target.value)
                    }
                    className={`input-field ${errors.minimumStockAlert ? 'border-red-500' : ''}`}
                  />
                </Field>
                <Field label="Reorder point" error={errors.reorderPoint}>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={settings.reorderPoint}
                    onChange={(event) =>
                      updateSettingsField('reorderPoint', event.target.value)
                    }
                    className={`input-field ${errors.reorderPoint ? 'border-red-500' : ''}`}
                  />
                </Field>
                <Field label="Shelf or location">
                  <input
                    type="text"
                    value={settings.locationInShop}
                    onChange={(event) =>
                      updateSettingsField('locationInShop', event.target.value)
                    }
                    className="input-field"
                    placeholder="Aisle 2 / Rack B"
                  />
                </Field>
                <Field label="Batch number">
                  <input
                    type="text"
                    value={settings.batchNumber}
                    onChange={(event) =>
                      updateSettingsField('batchNumber', event.target.value)
                    }
                    className="input-field"
                  />
                </Field>
                <Field label="Expiry date">
                  <input
                    type="date"
                    value={settings.expiryDate}
                    onChange={(event) =>
                      updateSettingsField('expiryDate', event.target.value)
                    }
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
              catalogSpecifications={getCatalogSpecifications(
                inventory.masterProduct,
                inventory.productVariant
              )}
            />
            {errors.specifications && (
              <p className="text-sm text-red-600">{errors.specifications}</p>
            )}
          </FormSection>

          <FormSection title="Product attributes / variants (optional)">
            <p className="text-xs text-secondary-500">
              The choices a customer makes when buying this product — e.g. Size, Color, Storage or Flavour — with their values.
              Leave empty if there is nothing to choose.
            </p>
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
                    {inventory.trackVariantStock
                      ? 'Turning this off keeps the current total as the product stock.'
                      : `e.g. Black / L has its own stock and can cost more. The current ${currentStock} units are not split automatically — enter each combination's stock below.`}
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
          </FormSection>

          <FormSection title="Your listing details (optional)">
            <ListingDetailsEditor
              description={listingDescription}
              onDescriptionChange={setListingDescription}
              catalogDescription={inventory.masterProduct?.description || ''}
              existingImages={listingImages}
              onExistingImagesChange={setListingImages}
              newFiles={listingFiles}
              onNewFilesChange={setListingFiles}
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
              type="submit"
              disabled={savingDetails}
              className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:bg-primary-300"
            >
              {savingDetails ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateInventory;
