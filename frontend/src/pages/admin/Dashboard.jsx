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
  SparklesIcon,
  WrenchScrewdriverIcon,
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
    pendingServices: 0,
    recentOrders: [],
  });

  const [chartData, setChartData] = useState([]);
  const [pieData, setPieData] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getDashboardStats();
      const { stats } = response.data;
      setStats(stats);
      if (stats.chartData?.length) setChartData(stats.chartData);
      if (stats.pieData?.length) {
        const colors = { Completed: '#10B981', Requested: '#F59E0B', Pending: '#F59E0B', Accepted: '#3B82F6', Cancelled: '#EF4444', Rejected: '#EF4444' };
        setPieData(stats.pieData.map(d => ({ ...d, color: colors[d.name] || '#6B7280' })));
      }
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-800 border border-emerald-200">Completed</span>;
      case 'requested':
      case 'pending':
        return <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border border-amber-200">Pending</span>;
      case 'cancelled':
        return <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border border-red-200">Cancelled</span>;
      default:
        return <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-secondary-100 to-secondary-200 text-secondary-800 border border-secondary-300 capitalize">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-white/20 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-36 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="h-96 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
               <div className="h-96 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
            </div>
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
       gradient: 'from-primary-500 to-primary-600',
       bgHover: 'group-hover:bg-primary-50',
       textColor: 'text-primary-600',
       subtitleIcon: ArrowTrendingUpIcon,
    },
    {
       title: 'Total Shops',
       value: stats.totalShops,
       subtitle: `${stats.pendingShops} pending verification`,
       icon: BuildingStorefrontIcon,
       gradient: 'from-emerald-500 to-teal-600',
       bgHover: 'group-hover:bg-emerald-50',
       textColor: 'text-emerald-600',
       subtitleIcon: ClockIcon,
    },
    {
       title: 'Total Orders',
       value: stats.totalOrders,
       subtitle: '+8% from last month',
       icon: ShoppingBagIcon,
       gradient: 'from-primary-500 to-pink-600',
       bgHover: 'group-hover:bg-primary-50',
       textColor: 'text-primary-600',
       subtitleIcon: ArrowTrendingUpIcon,
    },
    {
       title: 'Total Revenue',
       value: formatCurrency(stats.totalRevenue),
       subtitle: '+15% from last month',
       icon: CurrencyRupeeIcon,
       gradient: 'from-amber-500 to-orange-600',
       bgHover: 'group-hover:bg-amber-50',
       textColor: 'text-amber-600',
       subtitleIcon: ArrowTrendingUpIcon,
    }
  ];

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      
      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-20 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-[10%] w-64 h-64 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] right-[20%] w-80 h-80 bg-primary-500/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        
        <div className="relative z-10 px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-xs font-bold uppercase tracking-wider mb-4">
              <SparklesIcon className="h-4 w-4 text-amber-400" />
              <span>Admin Control Center</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">Platform Overview</h1>
            <p className="text-white/70 text-sm mt-2 max-w-xl">
              Welcome back! Here's a real-time snapshot of what's happening across ShopNear today.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-14 relative z-20 space-y-6">

        {/* ═══════════════════════════════════════════════════════════
             STATS CARDS
           ═══════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat, idx) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`group relative bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden cursor-default`}
            >
              {/* Subtle hover gradient ring */}
              <div className="absolute inset-0 rounded-2xl border-2 border-transparent group-hover:border-primary-100 transition-colors pointer-events-none" />
              
              <div className="flex items-start justify-between relative z-10">
                <div>
                  <p className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-1">{stat.title}</p>
                  <p className="text-3xl font-extrabold text-secondary-900 group-hover:text-primary-600 transition-colors">{stat.value}</p>
                  <div className={`text-xs font-bold mt-3 flex items-center ${stat.textColor}`}>
                     <stat.subtitleIcon className="h-3.5 w-3.5 mr-1" />
                     {stat.subtitle}
                  </div>
                </div>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300 flex-shrink-0`}>
                  <stat.icon className="h-7 w-7 text-white" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════
             CHARTS
           ═══════════════════════════════════════════════════════════ */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm"
          >
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-lg font-extrabold text-secondary-900 flex items-center">
                 <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center mr-3">
                   <ChartBarIcon className="h-5 w-5 text-primary-600" />
                 </div>
                 Revenue Overview
               </h2>
               <select className="text-sm font-semibold border-secondary-200 rounded-xl text-secondary-700 focus:ring-primary-500 focus:border-primary-500 bg-secondary-50 py-2 pl-4 pr-10 cursor-pointer hover:bg-secondary-100 transition-colors">
                  <option>Last 6 Months</option>
                  <option>Last Year</option>
               </select>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12, fontWeight: 600}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                    itemStyle={{ color: '#0f172a', fontWeight: 700 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={4} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Order Status Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm"
          >
            <div className="flex items-center mb-8">
               <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center mr-3">
                 <ShoppingBagIcon className="h-5 w-5 text-emerald-600" />
               </div>
               <h2 className="text-lg font-extrabold text-secondary-900">Order Status Distribution</h2>
            </div>
            <div className="h-72 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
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
                    itemStyle={{ fontWeight: 700 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-4xl font-extrabold text-secondary-900">800</span>
                <span className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mt-1">Total Orders</span>
              </div>
            </div>
            <div className="flex justify-center mt-6 gap-6">
               {pieData.map(entry => (
                 <div key={entry.name} className="flex items-center space-x-2 bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                   <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: entry.color }} />
                   <span className="text-xs font-bold text-secondary-700">{entry.name}</span>
                 </div>
               ))}
            </div>
          </motion.div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
             RECENT TRANSACTIONS TABLE
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white overflow-hidden rounded-2xl border border-secondary-100 shadow-sm"
        >
          <div className="px-6 py-5 border-b border-secondary-100 flex items-center justify-between">
            <div className="flex items-center">
               <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-50 to-primary-50 border border-secondary-100 flex items-center justify-center mr-4">
                  <ClipboardDocumentListIcon className="h-5 w-5 text-primary-600" />
               </div>
               <div>
                 <h2 className="text-lg font-extrabold text-secondary-900">Recent Transactions</h2>
                 <p className="text-xs font-medium text-secondary-400 mt-0.5">Latest physical product orders across shops.</p>
               </div>
            </div>
            <Link to="/admin/orders" className="text-sm font-bold text-primary-600 hover:text-white bg-primary-50 hover:bg-primary-600 px-4 py-2 rounded-xl transition-all shadow-sm">
              View All
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-secondary-100">
              <thead className="bg-secondary-50/50">
                <tr>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Order ID</th>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Customer</th>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Shop</th>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Date</th>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Amount</th>
                  <th className="px-6 py-4 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-secondary-50">
                {stats.recentOrders.length === 0 ? (
                   <tr>
                      <td colSpan="6" className="px-6 py-12 text-center">
                         <div className="inline-flex w-16 h-16 rounded-2xl bg-secondary-50 items-center justify-center mb-3">
                           <ShoppingBagIcon className="h-8 w-8 text-secondary-300" />
                         </div>
                         <p className="text-secondary-500 font-medium">No recent orders found.</p>
                      </td>
                   </tr>
                ) : stats.recentOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-secondary-50/50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link to={`/admin/orders/${order._id}`} className="text-sm font-bold text-primary-600 group-hover:text-primary-700 transition-colors">
                        #{order.orderNumber?.slice(-6) || 'N/A'}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-900 font-bold">
                      {order.customer?.fullName || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500 font-medium">
                      {order.shop?.name || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500 font-medium">
                      {new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-extrabold text-secondary-900">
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

        {/* ═══════════════════════════════════════════════════════════
             QUICK ACTIONS
           ═══════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
           <Link to="/admin/users" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-primary-300 hover:shadow-lg transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-primary-600 text-white flex items-center justify-center rounded-xl shadow-md group-hover:scale-110 transition-transform">
                 <UsersIcon className="h-7 w-7" />
              </div>
              <div className="ml-5">
                 <h3 className="font-extrabold text-secondary-900 group-hover:text-primary-600 transition-colors text-lg">Manage Users</h3>
                 <p className="text-xs text-secondary-400 font-medium mt-0.5">Review accounts & permissions</p>
              </div>
           </Link>
           
           <Link to="/admin/shops-verification" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-amber-300 hover:shadow-lg transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center rounded-xl shadow-md group-hover:scale-110 transition-transform relative">
                 <ClockIcon className="h-7 w-7" />
                 {stats.pendingShops > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white"></span>
                    </span>
                 )}
              </div>
              <div className="ml-5">
                 <h3 className="font-extrabold text-secondary-900 group-hover:text-amber-600 transition-colors text-lg">Verify Shops</h3>
                 <p className="text-xs text-secondary-400 font-medium mt-0.5">{stats.pendingShops} applications pending</p>
              </div>
           </Link>

           <Link to="/admin/services-verification" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-indigo-300 hover:shadow-lg transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center rounded-xl shadow-md group-hover:scale-110 transition-transform relative">
                 <WrenchScrewdriverIcon className="h-7 w-7" />
                 {stats.pendingServices > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white"></span>
                    </span>
                 )}
              </div>
              <div className="ml-5">
                 <h3 className="font-extrabold text-secondary-900 group-hover:text-indigo-600 transition-colors text-lg">Verify Services</h3>
                 <p className="text-xs text-secondary-400 font-medium mt-0.5">{stats.pendingServices || 0} applications pending</p>
              </div>
           </Link>

           <Link to="/admin/audit-logs" className="group flex items-center p-6 bg-white rounded-2xl border border-secondary-100 hover:border-primary-300 hover:shadow-lg transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-pink-600 text-white flex items-center justify-center rounded-xl shadow-md group-hover:scale-110 transition-transform">
                 <ClipboardDocumentListIcon className="h-7 w-7" />
              </div>
              <div className="ml-5">
                 <h3 className="font-extrabold text-secondary-900 group-hover:text-primary-600 transition-colors text-lg">Audit Logs</h3>
                 <p className="text-xs text-secondary-400 font-medium mt-0.5">Track system activity</p>
              </div>
           </Link>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;