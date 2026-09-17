import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowPathIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import ProductPreviewCard from '../../components/catalog/ProductPreviewCard';
import PricingModeToggle from '../../components/inventory/PricingModeToggle';
import SpecificationEditor from '../../components/inventory/SpecificationEditor';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { formatCurrency, parseError } from '../../utils/helpers';
import {
  getCatalogItemDefaultPrice,
  getCatalogSpecifications,
  getInventoryDisplayPrice,
  getInventoryStockStatus,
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
  const [errors, setErrors] = useState({});

  const loadInventoryItem = async () => {
    try {
      setLoading(true);
      const response = await shopInventoryV2Api.getInventoryItemById(shopId, itemId);
      const item = response.data.inventory;
      setInventory(item);
      setAdjustmentQuantity(String(item.stock?.stockQuantity || 0));
      setSpecifications(
        (item.specifications || []).map((spec) => ({
          label: spec.label || '',
          value: spec.value || '',
        }))
      );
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
        nextErrors.customPrice = 'Custom selling price is required';
      } else if (Number.isNaN(customPrice) || customPrice < 0) {
        nextErrors.customPrice = 'Custom selling price must be 0 or more';
      }
    }

    if (settings.discountPrice !== '') {
      if (Number.isNaN(discountPrice) || discountPrice < 0) {
        nextErrors.discountPrice = 'Discount price must be 0 or more';
      } else if (discountPrice > sellingPrice) {
        nextErrors.discountPrice = 'Discount price cannot exceed the selling price';
      }
    }

    if (
      Number.isNaN(Number(settings.minimumStockAlert)) ||
      Number(settings.minimumStockAlert) < 0
    ) {
      nextErrors.minimumStockAlert = 'Minimum stock alert must be 0 or more';
    }

    if (
      Number.isNaN(Number(settings.reorderPoint)) ||
      Number(settings.reorderPoint) < 0
    ) {
      nextErrors.reorderPoint = 'Reorder point must be 0 or more';
    }

    const filledSpecifications = specifications.filter(
      (spec) => spec.label?.trim() || spec.value?.trim()
    );
    if (
      filledSpecifications.some(
        (spec) => !spec.label?.trim() || !spec.value?.trim()
      )
    ) {
      nextErrors.specifications =
        'Every specification needs both a label and a value';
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

      toast.success('Stock updated successfully');
      await loadInventoryItem();
      setAdjustmentReason('');
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSavingStock(false);
    }
  };

  const handleDetailsSubmit = async (event) => {
    event.preventDefault();
    if (!validateSettings()) return;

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
          })),
        minimumStockAlert: Number(settings.minimumStockAlert),
        reorderPoint: Number(settings.reorderPoint),
        locationInShop: settings.locationInShop || undefined,
        batchNumber: settings.batchNumber || undefined,
        expiryDate: settings.expiryDate || undefined,
      });

      toast.success('Inventory settings updated');
      await loadInventoryItem();
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSavingDetails(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-72 rounded bg-secondary-200" />
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="h-[560px] rounded-3xl bg-secondary-200" />
            <div className="h-[560px] rounded-3xl bg-secondary-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!inventory) return null;

  const stockStatus = getInventoryStockStatus(inventory);
  const currentPrice = getInventoryDisplayPrice(inventory);
  const currentStock = inventory.stock?.stockQuantity || 0;
  const projectedStock =
    adjustmentType === 'set'
      ? Number(adjustmentQuantity || 0)
      : adjustmentType === 'add'
        ? currentStock + Number(adjustmentQuantity || 0)
        : currentStock - Number(adjustmentQuantity || 0);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900">
            Update Inventory Item
          </h1>
          <p className="mt-2 text-sm text-secondary-500">
            Manage stock movements, pricing overrides, and local availability
            for this catalog product.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
          className="inline-flex items-center justify-center rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
        >
          Back to inventory
        </button>
      </div>

      <ProductPreviewCard
        product={inventory.masterProduct}
        variant={inventory.productVariant}
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleStockSubmit}
          className="space-y-6 rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-100">
              <ArrowPathIcon className="h-6 w-6 text-primary-700" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">
                Stock adjustment
              </h2>
              <p className="text-sm text-secondary-500">
                Current customer price {formatCurrency(currentPrice)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-secondary-50 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                Current Stock
              </p>
              <p className="mt-2 text-3xl font-extrabold text-secondary-900">
                {inventory.stock?.stockQuantity || 0}
              </p>
            </div>
            <div className="rounded-2xl bg-secondary-50 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                Available
              </p>
              <p className="mt-2 text-3xl font-extrabold text-secondary-900">
                {inventory.stock?.availableQuantity || 0}
              </p>
            </div>
            <div className={`rounded-2xl p-4 text-center ${stockStatus.bg}`}>
              <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                Stock Status
              </p>
              <p className={`mt-2 text-xl font-extrabold ${stockStatus.color}`}>
                {stockStatus.label}
              </p>
            </div>
          </div>

          <div>
            <label className="mb-3 block text-sm font-medium text-secondary-700">
              Adjustment type
            </label>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { value: 'set', label: 'Set exact stock', accent: 'primary' },
                { value: 'add', label: 'Add units', accent: 'emerald' },
                { value: 'remove', label: 'Remove units', accent: 'red' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAdjustmentType(option.value)}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    adjustmentType === option.value
                      ? option.accent === 'primary'
                        ? 'border-primary-300 bg-primary-50'
                        : option.accent === 'emerald'
                          ? 'border-emerald-300 bg-emerald-50'
                          : 'border-red-300 bg-red-50'
                      : 'border-secondary-200 bg-white hover:border-secondary-300'
                  }`}
                >
                  <p className="font-semibold text-secondary-900">{option.label}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-secondary-700">
              {adjustmentType === 'set'
                ? 'New stock quantity'
                : adjustmentType === 'add'
                  ? 'Units to add'
                  : 'Units to remove'}
            </label>
            <input
              type="number"
              min="0"
              value={adjustmentQuantity}
              onChange={(event) => setAdjustmentQuantity(event.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-secondary-700">
              Reason
            </label>
            <input
              type="text"
              value={adjustmentReason}
              onChange={(event) => setAdjustmentReason(event.target.value)}
              className="input-field"
              placeholder="Restock, sale correction, damaged stock..."
            />
          </div>

          <div className="rounded-2xl bg-primary-50 p-4 text-sm text-primary-800">
            <p className="font-semibold">Preview</p>
            <div className="mt-3 flex items-center justify-between">
              <span>Projected stock after update</span>
              <span className="text-lg font-extrabold">
                {Number.isNaN(projectedStock) ? '-' : Math.max(projectedStock, 0)}
              </span>
            </div>
          </div>

          {(inventory.stock?.availableQuantity || 0) <=
            (inventory.stock?.minimumStockAlert ?? 5) && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <ExclamationTriangleIcon className="mt-0.5 h-5 w-5" />
              <div>
                <p className="font-semibold">Low stock warning</p>
                <p className="mt-1">
                  This item is already at or below its alert threshold.
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={savingStock}
            className="w-full rounded-xl bg-primary-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-primary-300"
          >
            {savingStock ? 'Updating stock...' : 'Save stock movement'}
          </button>
        </motion.form>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          onSubmit={handleDetailsSubmit}
          className="space-y-6 rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold text-secondary-900">
              Pricing, availability and specifications
            </h2>
            <p className="mt-1 text-sm text-secondary-500">
              Adjust shop-level selling rules while keeping the catalog product unchanged.
            </p>
          </div>

          <PricingModeToggle
            product={{
              ...inventory.masterProduct,
              pricing: inventory.productVariant?.pricing || inventory.masterProduct?.pricing,
              unit: inventory.productVariant?.unit || inventory.masterProduct?.unit,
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

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Availability
              </label>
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
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Minimum stock alert
              </label>
              <input
                type="number"
                min="0"
                value={settings.minimumStockAlert}
                onChange={(event) =>
                  updateSettingsField('minimumStockAlert', event.target.value)
                }
                className={`input-field ${errors.minimumStockAlert ? 'border-red-500' : ''}`}
              />
              {errors.minimumStockAlert && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.minimumStockAlert}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Reorder point
              </label>
              <input
                type="number"
                min="0"
                value={settings.reorderPoint}
                onChange={(event) =>
                  updateSettingsField('reorderPoint', event.target.value)
                }
                className={`input-field ${errors.reorderPoint ? 'border-red-500' : ''}`}
              />
              {errors.reorderPoint && (
                <p className="mt-1 text-sm text-red-600">{errors.reorderPoint}</p>
              )}
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Shelf or location
              </label>
              <input
                type="text"
                value={settings.locationInShop}
                onChange={(event) =>
                  updateSettingsField('locationInShop', event.target.value)
                }
                className="input-field"
                placeholder="Aisle 2 / Rack B"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Batch number
              </label>
              <input
                type="text"
                value={settings.batchNumber}
                onChange={(event) =>
                  updateSettingsField('batchNumber', event.target.value)
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Expiry date
              </label>
              <input
                type="date"
                value={settings.expiryDate}
                onChange={(event) =>
                  updateSettingsField('expiryDate', event.target.value)
                }
                className="input-field"
              />
            </div>
          </div>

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

          <button
            type="submit"
            disabled={savingDetails}
            className="w-full rounded-xl bg-secondary-900 px-4 py-3 font-semibold text-white transition-colors hover:bg-secondary-800 disabled:cursor-not-allowed disabled:bg-secondary-500"
          >
            {savingDetails ? 'Saving details...' : 'Save details and specifications'}
          </button>
        </motion.form>
      </div>
    </div>
  );
};

export default UpdateInventory;
