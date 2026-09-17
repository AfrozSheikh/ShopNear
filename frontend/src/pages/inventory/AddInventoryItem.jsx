import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  CubeTransparentIcon,
  ExclamationTriangleIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';
import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import CategorySelect from '../../components/catalog/CategorySelect';
import SubcategorySelect from '../../components/catalog/SubcategorySelect';
import ProductAutocomplete from '../../components/catalog/ProductAutocomplete';
import ProductPreviewCard from '../../components/catalog/ProductPreviewCard';
import PricingModeToggle from '../../components/inventory/PricingModeToggle';
import SpecificationEditor from '../../components/inventory/SpecificationEditor';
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

const AddInventoryItem = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();

  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
      nextErrors.productVariantId = 'Please select a product specification';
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
      nextErrors.minimumStockAlert = 'Minimum stock alert must be 0 or more';
    }

    if (Number.isNaN(reorderPoint) || reorderPoint < 0) {
      nextErrors.reorderPoint = 'Reorder point must be 0 or more';
    }

    if (!form.useDefaultPrice) {
      if (form.customPrice === '') {
        nextErrors.customPrice = 'Custom selling price is required';
      } else if (Number.isNaN(customPrice) || customPrice < 0) {
        nextErrors.customPrice = 'Custom selling price must be 0 or more';
      }
    }

    if (form.discountPrice !== '') {
      if (Number.isNaN(discountPrice) || discountPrice < 0) {
        nextErrors.discountPrice = 'Discount price must be 0 or more';
      } else if (discountPrice > effectivePrice) {
        nextErrors.discountPrice = 'Discount price cannot exceed the selling price';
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
      nextErrors.specifications =
        'Every specification needs both a label and a value';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validateForm()) return;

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
        locationInShop: form.locationInShop || undefined,
        batchNumber: form.batchNumber || undefined,
        expiryDate: form.expiryDate || undefined,
        reason: 'Initial inventory setup',
      };

      await shopInventoryV2Api.createInventoryItem(shopId, payload);

      toast.success('Inventory item added successfully');
      navigate(`/dashboard/shop/${shopId}/inventory`);
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-64 rounded bg-secondary-200" />
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="h-[520px] rounded-3xl bg-secondary-200" />
            <div className="h-[520px] rounded-3xl bg-secondary-200" />
          </div>
        </div>
      </div>
    );
  }

  const selectedVariant = selectedProduct?.variants?.find(
    (variant) => variant._id === selectedVariantId
  );
  const catalogSpecifications = getCatalogSpecifications(
    selectedProduct,
    selectedVariant
  );
  const pricingProduct = selectedVariant
    ? {
        ...selectedProduct,
        pricing: selectedVariant.pricing || selectedProduct?.pricing,
        unit: selectedVariant.unit || selectedProduct?.unit,
      }
    : selectedProduct;
  const activeAdminPrice = pricingProduct?.pricing?.defaultPrice || 0;
  const sellingPrice = form.useDefaultPrice
    ? activeAdminPrice
    : Number(form.customPrice || 0);
  const hasDiscountPrice = form.discountPrice !== '';
  const finalPrice = hasDiscountPrice
    ? Number(form.discountPrice)
    : sellingPrice || activeAdminPrice;
  const displayedSellingPrice = form.useDefaultPrice ? activeAdminPrice : sellingPrice;
  const displayedFinalPrice = hasDiscountPrice
    ? finalPrice
    : displayedSellingPrice;

  return (
    <div className="space-y-8 pb-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900">
            Add Inventory From Catalog
          </h1>
          <p className="mt-2 text-sm text-secondary-500">
            {shop?.name} now uses the admin-managed master catalog. Select a
            product, then set shop-specific stock, pricing, and availability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
          className="inline-flex items-center justify-center rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
        >
          Back to inventory
        </button>
      </motion.div>

      {catalogEmpty && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          <ExclamationTriangleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Master catalog is empty</p>
            <p className="mt-1">
              No categories or products have been added yet. An admin must first populate the master catalog at{' '}
              <a href="/admin/catalog" className="font-semibold underline hover:text-amber-900">
                /admin/catalog
              </a>{' '}
              before shop owners can add inventory.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
        >
          <div>
            <div className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary-700">
              Step 1 to 4
            </div>
            <h2 className="mt-3 text-xl font-bold text-secondary-900">
              Choose the catalog path
            </h2>
            <p className="mt-1 text-sm text-secondary-500">
              Follow the same dependent flow customers see: category,
              subcategory, product, and then product specification.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Category *
              </label>
              <CategorySelect
                shopId={shopId}
                value={categoryId}
                onChange={handleCategoryChange}
              />
              {errors.categoryId && (
                <p className="mt-1 text-sm text-red-600">{errors.categoryId}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Subcategory *
              </label>
              <SubcategorySelect
                shopId={shopId}
                categoryId={categoryId}
                value={subcategoryId}
                onChange={handleSubcategoryChange}
              />
              {errors.subcategoryId && (
                <p className="mt-1 text-sm text-red-600">{errors.subcategoryId}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-secondary-700">
              Product search *
            </label>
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
            {errors.product && (
              <p className="mt-1 text-sm text-red-600">{errors.product}</p>
            )}
          </div>

          <ProductPreviewCard product={selectedProduct} variant={selectedVariant} />

          {selectedProduct?.variants?.length > 0 && (
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Product specification *
              </label>
              <select
                value={selectedVariantId}
                onChange={(event) => {
                  setSelectedVariantId(event.target.value);
                  setErrors((prev) => ({ ...prev, productVariantId: '' }));
                }}
                className={`input-field ${errors.productVariantId ? 'border-red-500' : ''}`}
              >
                <option value="">Select specification</option>
                {selectedProduct.variants.map((variant) => (
                  <option key={variant._id} value={variant._id}>
                    {variant.variantName}
                    {variant.pricing?.defaultPrice !== undefined
                      ? ` - ${formatCurrency(variant.pricing.defaultPrice)}`
                      : ''}
                  </option>
                ))}
              </select>
              {errors.productVariantId && (
                <p className="mt-1 text-sm text-red-600">{errors.productVariantId}</p>
              )}
            </div>
          )}

          <div className="border-t border-secondary-100 pt-6">
            <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-amber-700">
              Step 5 to 7
            </div>
            <h2 className="mt-3 text-xl font-bold text-secondary-900">
              Set shop-specific inventory
            </h2>
            <p className="mt-1 text-sm text-secondary-500">
              Pricing can inherit the admin default or be overridden locally for
              this shop.
            </p>
          </div>

          <PricingModeToggle
            product={pricingProduct}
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

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Opening stock *
              </label>
              <input
                type="number"
                min="0"
                value={form.stockQuantity}
                onChange={(event) => updateForm('stockQuantity', event.target.value)}
                className={`input-field ${errors.stockQuantity ? 'border-red-500' : ''}`}
              />
              {errors.stockQuantity && (
                <p className="mt-1 text-sm text-red-600">{errors.stockQuantity}</p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Availability
              </label>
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
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Minimum stock alert
              </label>
              <input
                type="number"
                min="0"
                value={form.minimumStockAlert}
                onChange={(event) =>
                  updateForm('minimumStockAlert', event.target.value)
                }
                className={`input-field ${errors.minimumStockAlert ? 'border-red-500' : ''}`}
              />
              {errors.minimumStockAlert && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.minimumStockAlert}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Reorder point
              </label>
              <input
                type="number"
                min="0"
                value={form.reorderPoint}
                onChange={(event) => updateForm('reorderPoint', event.target.value)}
                className={`input-field ${errors.reorderPoint ? 'border-red-500' : ''}`}
              />
              {errors.reorderPoint && (
                <p className="mt-1 text-sm text-red-600">{errors.reorderPoint}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Shelf or location
              </label>
              <input
                type="text"
                value={form.locationInShop}
                onChange={(event) =>
                  updateForm('locationInShop', event.target.value)
                }
                className="input-field"
                placeholder="Aisle 2 / Rack B"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-secondary-700">
                Batch number
              </label>
              <input
                type="text"
                value={form.batchNumber}
                onChange={(event) => updateForm('batchNumber', event.target.value)}
                className="input-field"
                placeholder="Optional batch identifier"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-secondary-700">
              Expiry date
            </label>
            <input
              type="date"
              value={form.expiryDate}
              onChange={(event) => updateForm('expiryDate', event.target.value)}
              className="input-field"
            />
          </div>

          <div className="border-t border-secondary-100 pt-6">
            <div className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
              Step 8
            </div>
            <h2 className="mt-3 text-xl font-bold text-secondary-900">
              Specifications shown to customers
            </h2>
          </div>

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

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => navigate(`/dashboard/shop/${shopId}/inventory`)}
              className="flex-1 rounded-xl border border-secondary-200 bg-white px-4 py-3 font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-primary-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-primary-300"
            >
              {submitting ? 'Saving inventory...' : 'Save inventory'}
            </button>
          </div>
        </motion.form>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="space-y-6"
        >
          <div className="rounded-3xl border border-primary-100 bg-gradient-to-br from-primary-50 via-white to-amber-50 p-6 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-600 text-white">
              <ShoppingBagIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-secondary-900">
              Structured inventory flow
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-secondary-600">
              <li className="flex items-start gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 text-emerald-600" />
                Admin controls categories, subcategories, products, specifications, and base pricing.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 text-emerald-600" />
                Shop owners only manage stock, availability, and local pricing.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 text-emerald-600" />
                Default pricing falls back automatically when custom pricing is not used.
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary-100">
                <CubeTransparentIcon className="h-5 w-5 text-secondary-700" />
              </div>
              <div>
                <h3 className="font-bold text-secondary-900">Pricing preview</h3>
                <p className="text-sm text-secondary-500">
                  Final values for this inventory item
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl bg-secondary-50 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-secondary-500">Admin default price</span>
                <span className="font-semibold text-secondary-900">
                  {formatCurrency(activeAdminPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-secondary-500">Selected selling price</span>
                <span className="font-semibold text-secondary-900">
                  {formatCurrency(displayedSellingPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-secondary-200 pt-3">
                <span className="font-semibold text-secondary-700">
                  Final customer price
                </span>
                <span className="text-lg font-extrabold text-primary-700">
                  {formatCurrency(displayedFinalPrice)}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AddInventoryItem;
