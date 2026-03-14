import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UsersIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  CurrencyRupeeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { formatCurrency } from '../../utils/helpers';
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
import toast from 'react-hot-toast';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalShops: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingShops: 0,
    recentOrders: [],
  });

  const [chartData, setChartData] = useState([
    { name: 'Jan', orders: 400, revenue: 2400 },
    { name: 'Feb', orders: 300, revenue: 1398 },
    { name: 'Mar', orders: 200, revenue: 9800 },
    { name: 'Apr', orders: 278, revenue: 3908 },
    { name: 'May', orders: 189, revenue: 4800 },
    { name: 'Jun', orders: 239, revenue: 3800 },
  ]);

  const [pieData, setPieData] = useState([
    { name: 'Completed', value: 400, color: '#10B981' },
    { name: 'Pending', value: 300, color: '#F59E0B' },
    { name: 'Cancelled', value: 100, color: '#EF4444' },
  ]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getDashboardStats();
      setStats(response.data.stats);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Completed</span>;
      case 'requested':
      case 'pending':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-700 border border-amber-200">Pending</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-700 border border-red-200">Cancelled</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-primary-100 text-primary-700 border border-primary-200">{status}</span>;
    }
  };

  if (loading) {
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

  const statCards = [
    {
       title: 'Total Users',
       value: stats.totalUsers,
       subtitle: '+12% from last month',
       icon: UsersIcon,
       color: 'blue'
    },
    {
       title: 'Total Shops',
       value: stats.totalShops,
       subtitle: `${stats.pendingShops} pending verification`,
       icon: BuildingStorefrontIcon,
       color: 'emerald'
    },
    {
       title: 'Total Orders',
       value: stats.totalOrders,
       subtitle: '+8% from last month',
       icon: ShoppingBagIcon,
       color: 'purple'
    },
    {
       title: 'Total Revenue',
       value: formatCurrency(stats.totalRevenue),
       subtitle: '+15% from last month',
       icon: CurrencyRupeeIcon,
       color: 'amber'
    }
  ];

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">Platform Overview</h1>
        <p className="text-secondary-500 text-sm">
          Welcome back! Here's what's happening across ShopNear today.
        </p>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="relative bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
          >
            <div className={`absolute top-0 right-0 p-4 opacity-5 pointer-events-none`}>
               <stat.icon className="h-24 w-24" />
            </div>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-secondary-500 mb-2">{stat.title}</p>
                <div className="flex items-baseline space-x-2">
                  <p className="text-3xl font-bold text-secondary-900">{stat.value}</p>
                </div>
                <p className={`text-xs font-semibold mt-3 flex items-center ${stat.color === 'emerald' ? 'text-emerald-600' : stat.color === 'amber' ? 'text-amber-600' : 'text-primary-600'}`}>
                   {stat.color === 'emerald' && <ClockIcon className="h-3 w-3 mr-1" />}
                   {stat.color !== 'emerald' && <ArrowTrendingUpIcon className="h-3 w-3 mr-1" />}
                   {stat.subtitle}
                </p>
              </div>
              <div className={`p-3 rounded-xl bg-${stat.color}-100/50`}>
                <stat.icon className={`h-6 w-6 text-${stat.color}-600`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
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
               Revenue Overview
             </h2>
             <select className="text-xs border-secondary-200 rounded-lg text-secondary-600 focus:ring-primary-500 focus:border-primary-500 bg-secondary-50">
                <option>Last 6 Months</option>
                <option>Last Year</option>
             </select>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  itemStyle={{ color: '#0f172a', fontWeight: 600 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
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
          <h2 className="text-lg font-semibold text-secondary-900 mb-6">Order Status Distribution</h2>
          <div className="h-72 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-bold text-secondary-900">800</span>
              <span className="text-xs font-medium text-secondary-500 uppercase tracking-wider">Total</span>
            </div>
          </div>
          <div className="flex justify-center mt-4 space-x-6">
             {pieData.map(entry => (
               <div key={entry.name} className="flex items-center space-x-2">
                 <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                 <span className="text-xs font-medium text-secondary-600">{entry.name}</span>
               </div>
             ))}
          </div>
        </motion.div>
      </div>

      {/* Recent Orders Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="bg-white overflow-hidden rounded-2xl border border-secondary-100 shadow-sm"
      >
        <div className="px-6 py-5 border-b border-secondary-100 flex items-center justify-between bg-secondary-50/50">
          <div>
             <h2 className="text-lg font-semibold text-secondary-900">Recent Transactions</h2>
             <p className="text-xs text-secondary-500 mt-1">Latest physical product orders across shops.</p>
          </div>
          <Link to="/admin/orders" className="text-sm font-medium text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg transition-colors">
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-white">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Shop</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-secondary-100">
              {stats.recentOrders.length === 0 ? (
                 <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-secondary-500 text-sm">
                       No recent orders found.
                    </td>
                 </tr>
              ) : stats.recentOrders.map((order) => (
                <tr key={order._id} className="hover:bg-primary-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-primary-600">
                    <Link to={`/admin/orders/${order._id}`}>#{order.orderNumber?.slice(-6) || 'N/A'}</Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-900 font-medium">
                    {order.customer?.fullName || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600">
                    {order.shop?.name || 'Unknown'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500">
                    {new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-secondary-900">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(order.status)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Quick Actions Base */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
         <Link to="/admin/users" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-primary-300 hover:shadow-lg transition-all">
            <div className="bg-blue-50 text-blue-600 p-4 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
               <UsersIcon className="h-7 w-7" />
            </div>
            <div className="ml-5">
               <h3 className="font-semibold text-secondary-900 group-hover:text-primary-600 transition-colors">Manage Users</h3>
               <p className="text-xs text-secondary-500 mt-1">Review accounts & permissions</p>
            </div>
         </Link>
         
         <Link to="/admin/shops-verification" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-amber-300 hover:shadow-lg transition-all">
            <div className="bg-amber-50 text-amber-600 p-4 rounded-xl group-hover:bg-amber-500 group-hover:text-white transition-colors relative">
               <ClockIcon className="h-7 w-7" />
               {stats.pendingShops > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white"></span>
                  </span>
               )}
            </div>
            <div className="ml-5">
               <h3 className="font-semibold text-secondary-900 group-hover:text-amber-600 transition-colors">Verify Shops</h3>
               <p className="text-xs text-secondary-500 mt-1">{stats.pendingShops} applications pending</p>
            </div>
         </Link>

         <Link to="/admin/audit-logs" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-purple-300 hover:shadow-lg transition-all">
            <div className="bg-purple-50 text-purple-600 p-4 rounded-xl group-hover:bg-purple-500 group-hover:text-white transition-colors">
               <ClipboardDocumentListIcon className="h-7 w-7" />
            </div>
            <div className="ml-5">
               <h3 className="font-semibold text-secondary-900 group-hover:text-purple-600 transition-colors">Audit Logs</h3>
               <p className="text-xs text-secondary-500 mt-1">Track system activity</p>
            </div>
         </Link>
      </div>

    </div>
  );
};

export default Dashboard;