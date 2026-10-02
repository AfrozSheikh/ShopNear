// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ChartBarIcon,
  CurrencyRupeeIcon,
  HeartIcon,
  ShoppingBagIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';
import { formatCurrency } from '../../utils/helpers';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

// .skeleton paints a light shimmer; on dark panels use a translucent block instead.
const ON_DARK = { background: 'rgba(255, 255, 255, 0.12)', animation: 'none' };

const STATUS_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6'];

const Reports = () => {
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    summary: {},
    topProducts: [],
    topShops: [],
    salesByCategory: [],
    topCustomers: [],
    mostFavoritedShops: [],
    monthlyPerformance: [],
    orderStatusBreakdown: [],
  });

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getAnalyticsOverview();
        setAnalytics(response.data);
      } catch {
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const summaryCards = [
    {
      label: 'Completed Orders',
      value: analytics.summary.completedOrders || 0,
      icon: ShoppingBagIcon,
      accent: 'from-primary-500 to-cyan-500',
    },
    {
      label: 'Revenue',
      value: formatCurrency(analytics.summary.totalRevenue || 0),
      icon: CurrencyRupeeIcon,
      accent: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Repeat Customers',
      value: analytics.summary.repeatCustomers || 0,
      icon: UserGroupIcon,
      accent: 'from-primary-500 to-primary-500',
    },
    {
      label: 'Saved Favorites',
      value: analytics.summary.totalFavorites || 0,
      icon: HeartIcon,
      accent: 'from-rose-500 to-pink-500',
    },
  ];

  if (loading) return <ReportsSkeleton />;

  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="overflow-hidden rounded-2xl border border-secondary-100 bg-gradient-to-br from-secondary-950 via-secondary-900 to-primary-900 p-4 sm:p-6 text-white shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="text-xl font-extrabold sm:text-2xl md:text-3xl">Reports</h1>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Avg Order</p>
              <p className="mt-1 text-xl font-bold">{formatCurrency(analytics.summary.averageOrderValue || 0)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Completion Rate</p>
              <p className="mt-1 text-xl font-bold">{(analytics.summary.completionRate || 0).toFixed(1)}%</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Active Shops</p>
              <p className="mt-1 text-xl font-bold">{analytics.summary.activeShops || 0}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-secondary-100 bg-white p-3.5 sm:p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">{card.label}</p>
                <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-secondary-900">{card.value}</p>
              </div>
              <div className={`rounded-2xl bg-gradient-to-br ${card.accent} p-3 text-white shadow-lg`}>
                <card.icon className="h-6 w-6" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-primary-50 p-3 text-primary-600">
              <CurrencyRupeeIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Revenue and orders trend</h2>
              <p className="text-sm text-secondary-500">Last six months across the platform</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlyPerformance}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#2563eb" radius={[8, 8, 0, 0]} />
                <Bar dataKey="orders" fill="#14b8a6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
              <ShoppingBagIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Order status mix</h2>
              <p className="text-sm text-secondary-500">Distribution across all recorded orders</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.orderStatusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={4}
                >
                  {analytics.orderStatusBreakdown.map((entry, index) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {analytics.orderStatusBreakdown.map((entry, index) => (
              <div key={entry.name} className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-3 py-1.5 text-sm font-medium text-secondary-600">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[index % STATUS_COLORS.length] }} />
                <span className="capitalize">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-primary-50 p-3 text-primary-600">
              <ShoppingBagIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Top selling products</h2>
              <p className="text-sm text-secondary-500">Ranked by total quantity sold in completed orders</p>
            </div>
          </div>
          <div className="space-y-4">
            {analytics.topProducts.map((product, index) => (
              <div key={`${product.productId}-${index}`} className="rounded-2xl border border-secondary-100 bg-secondary-50/70 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">#{index + 1}</p>
                    <h3 className="mt-1 text-lg font-bold text-secondary-900">{product.name}</h3>
                    <p className="text-sm text-secondary-500">{product.shop?.name || 'Unknown shop'}</p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3 sm:text-right">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-secondary-400">Units sold</p>
                      <p className="text-lg font-bold text-secondary-900">{product.quantitySold}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-secondary-400">Revenue</p>
                      <p className="text-lg font-bold text-secondary-900">{formatCurrency(product.revenue)}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-secondary-400">Orders</p>
                      <p className="text-lg font-bold text-secondary-900">{product.orderCount}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-600">
              <BuildingStorefrontIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Top performing shops</h2>
              <p className="text-sm text-secondary-500">Measured by completed-order revenue</p>
            </div>
          </div>
          <div className="space-y-4">
            {analytics.topShops.map((shop, index) => (
              <div key={`${shop.shopId}-${index}`} className="rounded-2xl border border-secondary-100 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">#{index + 1}</p>
                    <h3 className="mt-1 text-lg font-bold text-secondary-900">{shop.name}</h3>
                    <p className="text-sm text-secondary-500 capitalize">
                      {shop.city || 'Unknown city'} · {(shop.businessCategory || 'other').replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-secondary-900">{formatCurrency(shop.revenue)}</p>
                    <p className="text-sm text-secondary-500">{shop.ordersCount} completed orders</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-secondary-50 px-3 py-2">
                    <p className="text-xs uppercase tracking-[0.16em] text-secondary-400">Items sold</p>
                    <p className="mt-1 text-lg font-bold text-secondary-900">{shop.itemsSold}</p>
                  </div>
                  <div className="rounded-2xl bg-secondary-50 px-3 py-2">
                    <p className="text-xs uppercase tracking-[0.16em] text-secondary-400">Avg order</p>
                    <p className="mt-1 text-lg font-bold text-secondary-900">{formatCurrency(shop.averageOrderValue)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-cyan-50 p-3 text-cyan-600">
              <ChartBarIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Category demand</h2>
              <p className="text-sm text-secondary-500">Revenue and units sold by product category</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.salesByCategory} layout="vertical" margin={{ left: 16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" axisLine={false} tickLine={false} />
                <YAxis dataKey="category" type="category" axisLine={false} tickLine={false} width={110} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#0ea5e9" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-rose-50 p-3 text-rose-600">
              <HeartIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-secondary-900">Most favorited shops</h2>
              <p className="text-sm text-secondary-500">Useful signal for customer intent before purchase</p>
            </div>
          </div>
          <div className="space-y-4">
            {analytics.mostFavoritedShops.map((shop, index) => (
              <div key={`${shop.shopId}-${index}`} className="flex items-center justify-between rounded-2xl border border-secondary-100 px-4 py-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">#{index + 1}</p>
                  <h3 className="mt-1 text-lg font-bold text-secondary-900">{shop.name}</h3>
                  <p className="text-sm text-secondary-500 capitalize">
                    {shop.city || 'Unknown city'} · {(shop.businessCategory || 'other').replace(/_/g, ' ')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-rose-500">{shop.favoritesCount}</p>
                  <p className="text-sm text-secondary-500">favorites</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-2xl bg-amber-50 p-3 text-amber-600">
            <UserGroupIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-secondary-900">Highest value customers</h2>
            <p className="text-sm text-secondary-500">Customers driving the most completed-order spend</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-100">
            <thead className="bg-secondary-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">Email</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">Orders</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">Average order</th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-[0.18em] text-secondary-400">Total spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-100">
              {analytics.topCustomers.map((customer) => (
                <tr key={customer.customerId}>
                  <td className="px-4 py-4 text-sm font-semibold text-secondary-900">{customer.fullName || 'Unknown customer'}</td>
                  <td className="px-4 py-4 text-sm text-secondary-500">{customer.email || '-'}</td>
                  <td className="px-4 py-4 text-right text-sm font-semibold text-secondary-900">{customer.ordersCount}</td>
                  <td className="px-4 py-4 text-right text-sm font-semibold text-secondary-900">
                    {formatCurrency(customer.averageOrderValue)}
                  </td>
                  <td className="px-4 py-4 text-right text-sm font-bold text-secondary-900">
                    {formatCurrency(customer.totalSpent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

const PANEL = 'rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6 shadow-sm';

const PanelHeadSkeleton = () => (
  <div className="mb-6 flex items-center gap-3">
    <Skeleton rounded="rounded-2xl" className="h-12 w-12 shrink-0" />
    <div className="flex-1 space-y-1.5">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-3 w-60 max-w-full" />
    </div>
  </div>
);

const RankRowsSkeleton = ({ rows = 4 }) => (
  <div className="space-y-4">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center justify-between gap-4 rounded-2xl border border-secondary-100 p-4">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-2.5 w-8" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <div className="flex flex-col items-end gap-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    ))}
  </div>
);

const ReportsSkeleton = () => (
  <SkeletonScreen label="Loading reports">
    <div className="space-y-4 sm:space-y-6">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-secondary-950 via-secondary-900 to-primary-900 p-4 sm:p-6 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <Skeleton className="h-8 w-32" style={ON_DARK} />
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                <Skeleton className="h-2.5 w-24" style={ON_DARK} />
                <Skeleton className="h-6 w-20" style={ON_DARK} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start justify-between rounded-2xl border border-secondary-100 bg-white p-3.5 sm:p-5 shadow-sm">
            <div className="space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-20" />
            </div>
            <Skeleton rounded="rounded-2xl" className="h-12 w-12 shrink-0" />
          </div>
        ))}
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-2">
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <div className="flex h-80 items-end gap-3">
            {[45, 70, 55, 85, 60, 75].map((h, i) => (
              <Skeleton key={i} rounded="rounded-t-md" className="flex-1" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <div className="flex h-80 items-center justify-center">
            <Skeleton rounded="rounded-full" className="h-[220px] w-[220px]" />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-full" className="h-8 w-24" />
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <RankRowsSkeleton />
        </div>
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <RankRowsSkeleton rows={3} />
        </div>
      </section>

      <section className="grid gap-3 sm:gap-6 xl:grid-cols-2">
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <div className="flex h-80 flex-col justify-around">
            {[85, 70, 55, 40, 30].map((w, i) => (
              <Skeleton key={i} rounded="rounded-r-md" className="h-7" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
        <div className={PANEL}>
          <PanelHeadSkeleton />
          <RankRowsSkeleton />
        </div>
      </section>

      <section className={PANEL}>
        <PanelHeadSkeleton />
        <div className="divide-y divide-secondary-100">
          <div className="grid grid-cols-5 gap-4 bg-secondary-50 px-4 py-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-3 w-2/3" />)}
          </div>
          {Array.from({ length: 5 }).map((_, r) => (
            <div key={r} className="grid grid-cols-5 gap-4 px-4 py-4">
              {Array.from({ length: 5 }).map((__, c) => <Skeleton key={c} className="h-3.5 w-3/4" />)}
            </div>
          ))}
        </div>
      </section>
    </div>
  </SkeletonScreen>
);

export default Reports;

