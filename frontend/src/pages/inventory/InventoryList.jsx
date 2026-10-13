import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArchiveBoxArrowDownIcon,
  ExclamationTriangleIcon,
  ListBulletIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  Squares2X2Icon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { shopsApi } from '../../api/shops';
import CategorySelect from '../../components/catalog/CategorySelect';
import SubcategorySelect from '../../components/catalog/SubcategorySelect';
import InventoryCategoryChips from '../../components/inventory/InventoryCategoryChips';
import InventoryGridCard from '../../components/inventory/InventoryGridCard';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, PageHeaderSkeleton, StatGridSkeleton, TabsSkeleton } from '../../components/ui/Skeleton';
import {
  getInventoryBasePrice,
  getInventoryDisplayPrice,
  getInventoryStockStatus,
  formatAttributes,
  getCatalogItemImage,
  getCatalogItemName,
  getCatalogItemUnitLabel,
} from '../../utils/catalogInventory';

const PAGE_SIZE = 50;
const VIEW_STORAGE_KEY = 'buyntra:inventory-view';

const readStoredView = () => {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

const InventoryListSkeleton = () => (
  <SkeletonScreen label="Loading inventory">
    <div className="space-y-5 pb-10">
      <PageHeaderSkeleton actions={1} />
      <StatGridSkeleton count={5} columns={5} />
      <div className="rounded-2xl border border-secondary-200 bg-white p-3 sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          <Skeleton rounded="rounded-xl" className="h-12" />
          <Skeleton rounded="rounded-xl" className="h-12" />
          <Skeleton rounded="rounded-xl" className="h-12" />
          <Skeleton rounded="rounded-xl" className="h-12 lg:w-20" />
        </div>
        <div className="mt-4">
          <TabsSkeleton count={3} />
        </div>
      </div>
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-secondary-200 bg-white p-3.5 shadow-sm sm:p-5">
            <div className="grid gap-5 xl:grid-cols-[1.6fr_0.8fr_0.8fr_0.7fr_auto] xl:items-center">
              <div className="flex gap-4">
                <Skeleton rounded="rounded-2xl" className="h-20 w-20 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton rounded="rounded-full" className="h-5 w-20" />
                </div>
              </div>
              {Array.from({ length: 3 }).map((__, j) => (
                <div key={j} className="space-y-1.5">
                  <Skeleton className="h-2.5 w-14" />
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
              <div className="flex gap-2">
                <Skeleton rounded="rounded-xl" className="h-10 w-24" />
                <Skeleton rounded="rounded-xl" className="h-10 w-10" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </SkeletonScreen>
);

const InventoryList = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [shop, setShop] = useState(null);
  const [shopLoading, setShopLoading] = useState(true);
  const [inventory, setInventory] = useState([]);
  // Bumped after a removal so the list effect refetches the current page.
  const [refreshKey, setRefreshKey] = useState(0);
  const [removingItem, setRemovingItem] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    categoryId: '',
    subcategoryId: '',
    lowStock: false,
    outOfStock: false,
  });
  const [stats, setStats] = useState({
    totalItems: 0,
    totalUnits: 0,
    totalValue: 0,
    lowStock: 0,
    outOfStock: 0,
  });

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  // Grid looks like the storefront; list keeps the full stock/pricing detail.
  const [view, setView] = useState(readStoredView);

  const changeView = (next) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // Remembered for this visit only.
    }
  };

  const debouncedSearch = useDebounce(searchTerm, 400);

  // Any search/filter change starts again from the first page.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters]);

  useEffect(() => {
    const fetchShop = async () => {
      try {
        setShopLoading(true);
        const response = await shopsApi.getShopById(shopId);
        setShop(response.data.shop);
      } catch (error) {
        toast.error('Failed to load shop details');
      } finally {
        setShopLoading(false);
      }
    };

    fetchShop();
  }, [shopId]);

  useEffect(() => {
    // Ignore responses from superseded requests (e.g. filter changed while on page 3).
    let cancelled = false;
    const fetchInventory = async () => {
      try {
        setLoading(true);
        const response = await shopInventoryV2Api.getInventory(shopId, {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          categoryId: filters.categoryId || undefined,
          subcategoryId: filters.subcategoryId || undefined,
          lowStock: filters.lowStock || undefined,
          outOfStock: filters.outOfStock || undefined,
        });
        if (cancelled) return;

        setInventory(response.data.inventory || []);
        setPagination({
          total: response.data.pagination?.total || 0,
          pages: response.data.pagination?.pages || 1,
        });
        // Summary is computed by the backend across all matching items, not just this page.
        setStats({
          totalItems: 0,
          totalUnits: 0,
          totalValue: 0,
          lowStock: 0,
          outOfStock: 0,
          ...response.data.summary,
        });
      } catch (error) {
        if (!cancelled) toast.error('Failed to load inventory');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchInventory();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, filters, shopId, page, refreshKey]);

  const handleRemoveItem = async () => {
    if (!removingItem) return;
    try {
      setIsRemoving(true);
      await shopInventoryV2Api.deleteInventoryItem(shopId, removingItem._id);
      toast.success('Removed from your shop');
      setRemovingItem(null);
      // Removing the last item on a page would otherwise leave it empty.
      if (inventory.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Could not remove this item'
      );
    } finally {
      setIsRemoving(false);
    }
  };

  const goToPage = (nextPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isShopOwner = user && shop && user._id === (shop.owner?._id || shop.owner);

  const resetFilters = () => {
    setSearchTerm('');
    setFilters({
      categoryId: '',
      subcategoryId: '',
      lowStock: false,
      outOfStock: false,
    });
  };

  if (loading || shopLoading) return <InventoryListSkeleton />;

  if (!isShopOwner) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
          <h1 className="text-3xl font-bold text-red-600">Access denied</h1>
          <p className="mt-3 text-sm text-secondary-600">
            You do not have permission to manage this shop inventory.
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-6 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-red-700"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">
            Inventory
          </h1>
          {shop?.name && (
            <p className="truncate text-xs text-secondary-500">{shop.name}</p>
          )}
        </div>
        <Link
          to={`/dashboard/shop/${shopId}/add-inventory`}
          className="inline-flex shrink-0 items-center rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <PlusIcon className="mr-1.5 h-4 w-4" />
          Add
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-xl border border-secondary-100 bg-white p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-secondary-500">
            Items
          </p>
          <p className="mt-1 text-xl font-extrabold text-secondary-900">
            {stats.totalItems}
          </p>
        </div>
        <div className="rounded-xl border border-primary-100 bg-primary-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-primary-600">
            Units
          </p>
          <p className="mt-1 text-xl font-extrabold text-primary-800">
            {stats.totalUnits}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
            Value
          </p>
          <p className="mt-1 truncate text-xl font-extrabold text-emerald-800">
            {formatCurrency(stats.totalValue)}
          </p>
        </div>
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
            Low stock
          </p>
          <p className="mt-1 text-xl font-extrabold text-amber-800">
            {stats.lowStock}
          </p>
        </div>
        <div className="rounded-xl border border-red-100 bg-red-50 p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-red-600">
            Out of stock
          </p>
          <p className="mt-1 text-xl font-extrabold text-red-800">
            {stats.outOfStock}
          </p>
        </div>
      </div>

      <InventoryCategoryChips
        shopId={shopId}
        value={filters.categoryId}
        onChange={(value) =>
          setFilters((prev) => ({ ...prev, categoryId: value, subcategoryId: '' }))
        }
      />

      <div className="rounded-2xl border border-secondary-200 bg-white p-3 sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by product name, SKU, or barcode"
              className="w-full rounded-xl border border-secondary-200 bg-white px-4 py-3 pl-11 text-sm text-secondary-900 shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
            <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
          </div>

          <CategorySelect
            shopId={shopId}
            value={filters.categoryId}
            onChange={(value) =>
              setFilters((prev) => ({
                ...prev,
                categoryId: value,
                subcategoryId: '',
              }))
            }
          />

          <SubcategorySelect
            shopId={shopId}
            categoryId={filters.categoryId}
            value={filters.subcategoryId}
            onChange={(value) =>
              setFilters((prev) => ({ ...prev, subcategoryId: value }))
            }
          />

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-secondary-200 bg-white px-4 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50"
          >
            Reset
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({ ...prev, lowStock: !prev.lowStock }))
            }
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              filters.lowStock
                ? 'bg-amber-100 text-amber-800'
                : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
            }`}
          >
            Low stock only
          </button>
          <button
            type="button"
            onClick={() =>
              setFilters((prev) => ({ ...prev, outOfStock: !prev.outOfStock }))
            }
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              filters.outOfStock
                ? 'bg-red-100 text-red-800'
                : 'bg-secondary-100 text-secondary-600 hover:bg-secondary-200'
            }`}
          >
            Out of stock only
          </button>
          <Link
            to={`/dashboard/shop/${shopId}/low-stock`}
            className="inline-flex items-center rounded-full bg-primary-50 px-4 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100"
          >
            <ExclamationTriangleIcon className="mr-2 h-4 w-4" />
            View low stock alerts
          </Link>
          <div className="ml-auto inline-flex rounded-full bg-secondary-100 p-1" role="group" aria-label="Layout">
            {[
              { id: 'grid', label: 'Grid', Icon: Squares2X2Icon },
              { id: 'list', label: 'List', Icon: ListBulletIcon },
            ].map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => changeView(id)}
                aria-pressed={view === id}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                  view === id ? 'bg-white text-primary-700 shadow-sm' : 'text-secondary-600 hover:text-secondary-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {inventory.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-secondary-200 bg-white p-14 text-center shadow-sm"
        >
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primary-50">
            <ArchiveBoxArrowDownIcon className="h-10 w-10 text-primary-600" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900">
            No inventory items found
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm text-secondary-500">
            {searchTerm ||
            filters.categoryId ||
            filters.subcategoryId ||
            filters.lowStock ||
            filters.outOfStock
              ? 'No inventory items matched the current filters.'
              : 'Start by selecting approved products from the master catalog and adding them to this shop.'}
          </p>
          {!searchTerm &&
            !filters.categoryId &&
            !filters.subcategoryId &&
            !filters.lowStock &&
            !filters.outOfStock && (
              <Link
                to={`/dashboard/shop/${shopId}/add-inventory`}
                className="mt-8 inline-flex items-center justify-center rounded-xl bg-primary-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-primary-700"
              >
                <PlusIcon className="mr-2 h-5 w-5" />
                Add your first inventory item
              </Link>
            )}
        </motion.div>
      ) : (
        <div className="space-y-4">
          {view === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {inventory.map((item) => (
                <InventoryGridCard
                  key={item._id}
                  item={item}
                  onUpdate={() => navigate(`/dashboard/shop/${shopId}/inventory/${item._id}`)}
                  onRemove={() => setRemovingItem(item)}
                />
              ))}
            </div>
          ) : inventory.map((item, index) => {
            const stockStatus = getInventoryStockStatus(item);
            const displayPrice = getInventoryDisplayPrice(item);
            const basePrice = getInventoryBasePrice(item);

            return (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="grid gap-5 xl:grid-cols-[1.6fr_0.8fr_0.8fr_0.7fr_auto] xl:items-center">
                  <div className="flex gap-4">
                    <SmartImage
                      src={getCatalogItemImage(item.masterProduct, item.productVariant)}
                      alt={getCatalogItemName(item.masterProduct, item.productVariant)}
                      className="h-20 w-20 rounded-2xl border border-secondary-100"
                      backdrop={false}
                    />
                    <div className="min-w-0">
                      <h3 className="text-lg font-bold text-secondary-900">
                        {getCatalogItemName(item.masterProduct, item.productVariant)}
                      </h3>
                      <p className="mt-1 text-sm text-secondary-500">
                        {[getCatalogItemUnitLabel(item.masterProduct, item.productVariant)]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                      <p className="mt-1 text-sm text-secondary-500">
                        {[item.category?.name, item.subcategory?.name]
                          .filter(Boolean)
                          .join(' / ')}
                      </p>
                      {[
                        formatAttributes(item.masterProduct?.attributes),
                        formatAttributes(item.productVariant?.attributes),
                      ].filter(Boolean).length > 0 && (
                        <p className="mt-1 line-clamp-1 text-xs text-secondary-400">
                          {[
                            formatAttributes(item.masterProduct?.attributes),
                            formatAttributes(item.productVariant?.attributes),
                          ]
                            .filter(Boolean)
                            .join(' / ')}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                          SKU {item.productVariant?.identifiers?.sku || item.masterProduct?.identifiers?.sku || 'Not set'}
                        </span>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            item.availabilityStatus === 'available'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.availabilityStatus === 'unavailable'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.availabilityStatus.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                      Pricing
                    </p>
                    <p className="mt-2 text-xl font-extrabold text-secondary-900">
                      {formatCurrency(displayPrice)}
                    </p>
                    {item.pricing?.discountPrice && item.pricing.discountPrice < basePrice && (
                      <p className="text-sm text-secondary-400 line-through">
                        {formatCurrency(basePrice)}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-medium text-secondary-500">
                      {item.pricing?.useDefaultPrice ? 'Using admin price' : 'Custom shop price'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                      Stock
                    </p>
                    <p className="mt-2 text-xl font-extrabold text-secondary-900">
                      {item.stock?.stockQuantity || 0}
                    </p>
                    <p className="text-sm text-secondary-500">
                      Available {item.stock?.availableQuantity || 0}
                    </p>
                    <p className="text-sm text-secondary-500">
                      Alert at {item.stock?.minimumStockAlert ?? 5}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-secondary-500">
                      Status
                    </p>
                    <span
                      className={`mt-2 inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${stockStatus.bg} ${stockStatus.color} ${stockStatus.border}`}
                    >
                      {stockStatus.label}
                    </span>
                  </div>

                  <div className="flex justify-start gap-2 xl:justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/dashboard/shop/${shopId}/inventory/${item._id}`)
                      }
                      className="inline-flex items-center justify-center rounded-xl bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                    >
                      <PencilIcon className="mr-2 h-4 w-4" />
                      Update
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemovingItem(item)}
                      aria-label={`Remove ${getCatalogItemName(item.masterProduct, item.productVariant)} from shop`}
                      className="inline-flex items-center justify-center rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <TrashIcon className="mr-2 h-4 w-4" />
                      Remove
                    </button>
                  </div>
                </div>

                {(item.stock?.availableQuantity || 0) <=
                  (item.stock?.minimumStockAlert ?? 5) && (
                  <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                    Low stock alert. Reorder soon to avoid running out of this
                    item.
                  </div>
                )}
              </motion.div>
            );
          })}

          {pagination.pages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-secondary-200 bg-white px-5 py-4 shadow-sm sm:flex-row">
              <p className="text-sm text-secondary-500">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, pagination.total)} of{' '}
                <span className="font-semibold text-secondary-800">{pagination.total}</span> items
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  className="rounded-xl border border-secondary-200 bg-white px-4 py-2 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-2 text-sm font-medium text-secondary-600">
                  Page {page} of {pagination.pages}
                </span>
                <button
                  type="button"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= pagination.pages}
                  className="rounded-xl border border-secondary-200 bg-white px-4 py-2 text-sm font-semibold text-secondary-700 transition-colors hover:bg-secondary-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {removingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
            onClick={() => !isRemoving && setRemovingItem(null)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-secondary-200 bg-white p-7 shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
              <ExclamationTriangleIcon className="h-7 w-7 text-red-600" />
            </div>
            <h3 className="mb-2 text-center text-xl font-extrabold text-secondary-900">
              Remove this item?
            </h3>
            <p className="mb-6 text-center text-sm leading-relaxed text-secondary-600">
              <strong className="text-secondary-800">
                {getCatalogItemName(
                  removingItem.masterProduct,
                  removingItem.productVariant
                )}
              </strong>{' '}
              will stop showing to customers. You can add it again from the
              catalog later, and past orders are not affected.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRemovingItem(null)}
                disabled={isRemoving}
                className="flex-1 rounded-xl bg-secondary-100 px-4 py-2.5 text-sm font-bold text-secondary-700 transition-colors hover:bg-secondary-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRemoveItem}
                disabled={isRemoving}
                className="flex-1 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {isRemoving ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default InventoryList;
