import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api/admin';
import { format } from 'date-fns';
import {
  BuildingStorefrontIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  ShoppingBagIcon,
  WrenchScrewdriverIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  FunnelIcon,
  StarIcon,
  TruckIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline';
import { Skeleton, SkeletonScreen, CardGridSkeleton } from '../../components/ui/Skeleton';

const SHOP_STATUS_CONFIG = {
  approved:  { label: 'Approved',  color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700 border-amber-200',       dot: 'bg-amber-500'   },
  rejected:  { label: 'Rejected',  color: 'bg-red-100 text-red-700 border-red-200',             dot: 'bg-red-500'     },
  suspended: { label: 'Suspended', color: 'bg-orange-100 text-orange-700 border-orange-200',    dot: 'bg-orange-500'  },
};

const CATEGORY_LABELS = {
  grocery: 'Grocery', dairy: 'Dairy', electronics: 'Electronics', mobile_accessories: 'Mobile Accessories',
  fashion: 'Fashion', textile: 'Textile', footwear: 'Footwear', pharmacy: 'Pharmacy',
  ayurveda: 'Ayurveda', health_fitness: 'Health & Fitness', baby_products: 'Baby Products',
  personal_care: 'Personal Care', restaurant: 'Restaurant', bakery: 'Bakery', paan_tobacco: 'Paan/Tobacco',
  stationery: 'Stationery', hardware: 'Hardware', furniture: 'Furniture', jewellery: 'Jewellery',
  vegetables_fruits: 'Vegetables & Fruits', meat_seafood: 'Meat & Seafood', salon: 'Salon', other: 'Other',
};

function ShopStatusBadge({ status }) {
  const cfg = SHOP_STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-600 border-gray-200', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// Mirrors the shop card rendered in the grid below.
const AdminShopCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
    <div className="p-5">
      <div className="flex items-start gap-4">
        <Skeleton rounded="rounded-xl" className="h-12 w-12 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton rounded="rounded-full" className="h-6 w-20" />
          </div>
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-3/5" />
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="ml-auto h-2.5 w-24" />
      </div>
    </div>
    <div className="border-t border-gray-100 px-4 py-3 bg-gray-50/70 flex items-center gap-2">
      <Skeleton rounded="rounded-xl" className="h-8 flex-1" />
      <Skeleton rounded="rounded-xl" className="h-8 w-24" />
      <Skeleton rounded="rounded-xl" className="h-8 w-8" />
    </div>
  </div>
);

const STATUS_FILTERS = ['all', 'approved', 'pending', 'rejected', 'suspended'];

export default function AdminShopsList() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const LIMIT = 18;

  // Summary counts per status
  const [statusCounts, setStatusCounts] = useState({});

  useEffect(() => {
    fetchShops();
  }, [page, statusFilter, search]);

  // Fetch summary counts once
  useEffect(() => {
    fetchStatusCounts();
  }, []);

  async function fetchStatusCounts() {
    try {
      const results = await Promise.all(
        ['approved', 'pending', 'rejected', 'suspended'].map(s =>
          adminApi.getAllShops({ status: s, limit: 1 })
            .then(r => [s, r.data?.pagination?.total ?? r.pagination?.total ?? 0])
            .catch(() => [s, 0])
        )
      );
      const counts = Object.fromEntries(results);
      setStatusCounts(counts);
    } catch {}
  }

  async function fetchShops() {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search) params.search = search;
      const res = await adminApi.getAllShops(params);
      const data = res.data || res;
      setShops(data.shops || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      console.error('Failed to fetch shops:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    setSearch(draftSearch);
    setPage(1);
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-gray-900">All Shops</h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Browse every shop on the platform. Click a shop to view its orders, services, and full details.
        </p>
      </motion.div>

      {/* Status Summary Cards */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(statusCounts).map(([status, count]) => {
            const cfg = SHOP_STATUS_CONFIG[status];
            return (
              <button
                key={status}
                onClick={() => { setStatusFilter(status === statusFilter ? 'all' : status); setPage(1); }}
                className={`p-4 rounded-2xl border text-left transition-all hover:shadow-md ${
                  statusFilter === status ? `${cfg.color} ring-2 ring-offset-1 ring-current shadow-sm` : 'bg-white border-gray-100'
                }`}
              >
                <p className="text-2xl font-black text-gray-900">{count}</p>
                <p className="text-xs font-semibold text-gray-500 mt-0.5 capitalize">{cfg.label} Shops</p>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Search + Status Filter */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={draftSearch}
                onChange={e => setDraftSearch(e.target.value)}
                placeholder="Search by name or city…"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400 bg-gray-50"
              />
            </div>
            <button type="submit" className="px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors">
              Search
            </button>
            {search && (
              <button type="button" onClick={() => { setSearch(''); setDraftSearch(''); setPage(1); }}
                className="px-3 py-2.5 text-xs font-semibold text-red-600 rounded-xl hover:bg-red-50 transition-colors">
                Clear
              </button>
            )}
          </form>

          {/* Status pills */}
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map(s => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-2 text-xs font-semibold rounded-xl capitalize transition-all ${
                  statusFilter === s
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {s === 'all' ? `All (${total})` : s}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Shops Grid */}
      {loading ? (
        <SkeletonScreen label="Loading shops">
          <CardGridSkeleton count={9} gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" card={AdminShopCardSkeleton} />
        </SkeletonScreen>
      ) : shops.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm"
        >
          <BuildingStorefrontIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">No Shops Found</h3>
          <p className="text-gray-400 text-sm">Try changing your filters or search query.</p>
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shops.map((shop, i) => (
              <motion.div
                key={shop._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <div
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-primary-200 transition-all duration-300 overflow-hidden flex flex-col justify-between"
                >
                  {/* Card Header & Info */}
                  <Link
                    to={`/admin/shops/${shop._id}?tab=info`}
                    className="p-5 block hover:bg-slate-50/50 transition-colors group"
                  >
                    <div className="flex items-start gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center text-xl font-black text-primary-700 shrink-0 group-hover:scale-105 transition-transform">
                        {shop.name?.charAt(0)?.toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-bold text-gray-900 text-base group-hover:text-primary-600 transition-colors truncate leading-tight">
                            {shop.name}
                          </h3>
                          <ShopStatusBadge status={shop.status} />
                        </div>
                        <p className="text-xs text-gray-500 capitalize">
                          {CATEGORY_LABELS[shop.businessCategory] || shop.businessCategory}
                        </p>
                      </div>
                    </div>

                    {/* Location + Owner */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <MapPinIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{shop.address?.city || 'City N/A'}, {shop.address?.state || 'State N/A'}</span>
                      </div>
                      {shop.owner && (
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <UserCircleIcon className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{shop.owner.fullName} {shop.owner.phone ? `(${shop.owner.phone})` : ''}</span>
                        </div>
                      )}
                    </div>

                    {/* Meta row */}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {shop.isDeliveryAvailable && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-md border border-blue-100">
                          <TruckIcon className="h-3 w-3" /> Delivery Available
                        </span>
                      )}
                      {shop.rating > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-md border border-amber-100">
                          <StarIcon className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {shop.rating?.toFixed(1)}
                        </span>
                      )}
                      <span className="text-[10px] text-gray-400 ml-auto">
                        Joined {format(new Date(shop.createdAt), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </Link>

                  {/* Footer Actions: Dedicated View Orders + Services buttons */}
                  <div className="border-t border-gray-100 px-4 py-3 bg-gray-50/70 flex items-center justify-between gap-2">
                    <Link
                      to={`/admin/shops/${shop._id}?tab=orders`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold shadow-sm hover:shadow transition-all"
                    >
                      <ShoppingBagIcon className="h-3.5 w-3.5" />
                      <span>View Orders</span>
                    </Link>

                    <Link
                      to={`/admin/shops/${shop._id}?tab=services`}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-xl text-xs font-semibold transition-all"
                    >
                      <WrenchScrewdriverIcon className="h-3.5 w-3.5 text-gray-500" />
                      <span>Services</span>
                    </Link>

                    <Link
                      to={`/admin/shops/${shop._id}?tab=info`}
                      className="inline-flex items-center justify-center p-2 bg-white hover:bg-gray-100 text-gray-500 border border-gray-200 rounded-xl text-xs transition-all"
                      title="Shop Info"
                    >
                      <BuildingStorefrontIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-400">
                Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of {total} shops
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeftIcon className="h-3.5 w-3.5" /> Prev
                </button>
                <span className="text-xs font-semibold text-gray-700 px-2">{page} / {totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Next <ChevronRightIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
