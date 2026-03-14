import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../services/api';
import {
  CurrencyRupeeIcon,
  ShoppingBagIcon,
  CubeIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

function ShopDashboard() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['shop-analytics'],
    queryFn: async () => {
      const response = await api.get('/orders/analytics');
      return response.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
             <div className="h-96 bg-secondary-200 rounded-2xl"></div>
             <div className="h-96 bg-secondary-200 rounded-2xl"></div>
          </div>
        </div>
      </div>
    );
  }

  const stats = [
    {
      name: 'Total Orders',
      value: analytics?.summary?.[0]?.totalOrders || 0,
      icon: ShoppingBagIcon,
      change: '+12%',
      changeType: 'positive',
      color: 'blue'
    },
    {
      name: 'Total Revenue',
      value: `₹${(analytics?.summary?.[0]?.totalRevenue || 0).toLocaleString()}`,
      icon: CurrencyRupeeIcon,
      change: '+8%',
      changeType: 'positive',
      color: 'emerald'
    },
    {
      name: 'Average Order Value',
      value: `₹${(analytics?.summary?.[0]?.averageOrderValue || 0).toFixed(2)}`,
      icon: CubeIcon,
      change: '+3%',
      changeType: 'positive',
      color: 'purple'
    },
    {
      name: 'Pending Orders',
      value: analytics?.byStatus?.find(s => s._id === 'pending')?.count || 0,
      icon: ClockIcon,
      change: '-2%',
      changeType: 'negative',
      color: 'amber'
    },
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  return (
    <div className="space-y-8 pb-10">
      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">Shop Performance</h1>
        <p className="text-sm text-secondary-500">
          Get a quick overview of how your shop is performing this week.
        </p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="relative bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group overflow-hidden"
          >
            {/* Subtle Gradient background on hover */}
            <div className={`absolute inset-0 bg-gradient-to-br from-${item.color}-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

            <div className={`absolute -right-4 -bottom-4 p-8 opacity-5 pointer-events-none transform group-hover:scale-110 transition-transform duration-500`}>
               <item.icon className="h-28 w-28" />
            </div>

            <div className="relative flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-500 mb-2">{item.name}</p>
                <div className="flex items-baseline space-x-2">
                  <p className="text-3xl font-bold text-secondary-900">{item.value}</p>
                </div>
                <p className={`text-xs font-semibold mt-3 flex items-center ${item.changeType === 'positive' ? 'text-emerald-600' : 'text-amber-600'}`}>
                   {item.changeType === 'positive' ? <ArrowTrendingUpIcon className="h-3 w-3 mr-1" /> : <ClockIcon className="h-3 w-3 mr-1" />}
                   {item.change} from last week
                </p>
              </div>
              <div className={`p-3 rounded-xl bg-${item.color}-100/50 text-${item.color}-600 group-hover:bg-${item.color}-500 group-hover:text-white transition-colors duration-300 shadow-sm`}>
                <item.icon className={`h-6 w-6`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Revenue Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-secondary-100 shadow-sm"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-secondary-900 flex items-center">
              <ChartBarIcon className="h-5 w-5 mr-2 text-primary-500" />
              Revenue Over Time
            </h2>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics?.byDay || []}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorShopRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="_id"
                  axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10}
                  tickFormatter={(value) => {
                    if (!value) return '';
                    return `${value.day}/${value.month}`;
                  }}
                />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`₹${value}`, 'Revenue']}
                  labelFormatter={(value) => {
                    if (!value) return '';
                    return `${value.day}/${value.month}/${value.year}`;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorShopRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Order Status Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-secondary-100 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-secondary-900 mb-6">Order Status Breakdown</h2>
          <div className="h-72 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.byStatus || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="count"
                  stroke="none"
                >
                  {(analytics?.byStatus || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              </PieChart>
            </ResponsiveContainer>
             <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-bold text-secondary-900">{analytics?.summary?.[0]?.totalOrders || 0}</span>
              <span className="text-xs font-medium text-secondary-500 uppercase tracking-wider">Orders</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center mt-4 gap-4">
             {(analytics?.byStatus || []).map((entry, index) => (
               <div key={entry._id} className="flex items-center space-x-2">
                 <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                 <span className="text-xs font-medium text-secondary-600 capitalize">{entry._id}</span>
               </div>
             ))}
          </div>
        </motion.div>
      </div>

      {/* Popular Items */}
      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ delay: 0.6 }}
         className="bg-white overflow-hidden rounded-2xl border border-secondary-100 shadow-sm"
      >
        <div className="px-6 py-5 border-b border-secondary-100 flex items-center justify-between bg-secondary-50/50">
          <div>
             <h2 className="text-lg font-semibold text-secondary-900">Popular Products</h2>
             <p className="text-xs text-secondary-500 mt-1">Most ordered products in the last 30 days.</p>
          </div>
          <Link to="/shop/products" className="text-sm font-medium text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg transition-colors">
            View All Products
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-white">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Product</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Quantity Sold</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Revenue</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-secondary-100">
              {(!analytics?.popularItems || analytics?.popularItems.length === 0) ? (
                 <tr>
                    <td colSpan="3" className="px-6 py-8 text-center text-secondary-500 text-sm">
                       No popular items data available yet.
                    </td>
                 </tr>
              ) : analytics?.popularItems.map((item) => (
                <tr key={item._id} className="hover:bg-primary-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-secondary-900">
                      {item.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-secondary-600">{item.quantity} units</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-bold text-secondary-900">
                      ₹{item.revenue.toLocaleString()}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}

export default ShopDashboard;