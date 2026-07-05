// @ts-nocheck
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
  BoltIcon,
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
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
            <div className="h-10 bg-white/20 rounded-xl w-1/3 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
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

  const stats = [
    {
      name: 'Total Orders',
      value: analytics?.summary?.[0]?.totalOrders || 0,
      icon: ShoppingBagIcon,
      change: '+12%',
      changeType: 'positive',
      hoverBg: 'from-primary-500 to-primary-600',
      iconBg: 'bg-gradient-to-br from-primary-100 to-primary-100 text-primary-700',
      textColor: 'text-primary-700',
    },
    {
      name: 'Gross Revenue',
      value: `₹${(analytics?.summary?.[0]?.totalRevenue || 0).toLocaleString()}`,
      icon: CurrencyRupeeIcon,
      change: '+8%',
      changeType: 'positive',
      hoverBg: 'from-emerald-400 to-teal-500',
      iconBg: 'bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-700',
      textColor: 'text-emerald-700',
    },
    {
      name: 'Average Cart',
      value: `₹${(analytics?.summary?.[0]?.averageOrderValue || 0).toFixed(2)}`,
      icon: CubeIcon,
      change: '+3%',
      changeType: 'positive',
      hoverBg: 'from-primary-500 to-pink-500',
      iconBg: 'bg-gradient-to-br from-primary-100 to-pink-100 text-primary-700',
      textColor: 'text-primary-700',
    },
    {
      name: 'Pending Delivery',
      value: analytics?.byStatus?.find(s => s._id === 'pending')?.count || 0,
      icon: ClockIcon,
      change: '-2%',
      changeType: 'negative',
      hoverBg: 'from-amber-400 to-orange-500',
      iconBg: 'bg-gradient-to-br from-amber-100 to-orange-100 text-orange-700',
      textColor: 'text-orange-700',
    },
  ];

  const COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#3b82f6'];

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      
      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-24 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 right-[15%] w-60 h-60 bg-white/10 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-20%] left-[10%] w-80 h-80 bg-white/5 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, white 1.5px, transparent 1.5px)', backgroundSize: '24px 24px' }} />
        </div>
        
        <div className="relative z-10 px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/95 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
              <BoltIcon className="h-4 w-4 text-amber-300" />
              <span>Performance Analytics</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">Shop Dashboard</h1>
            <p className="text-white/80 text-sm max-w-xl font-medium">
              Real-time insights on your gross revenue, customer orders, and best-performing inventory.
            </p>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 space-y-6">

        {/* ═══════════════════════════════════════════════════════════
             METRICS CARDS
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.1 }}
           className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {stats.map((item, idx) => (
            <div
              key={item.name}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6 relative overflow-hidden group hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
            >
              {/* Animated Progress Line */}
              <div className={`absolute bottom-0 left-0 h-1.5 w-full bg-gradient-to-r ${item.hoverBg} scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500`}></div>
              
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mb-2">{item.name}</p>
                  <p className={`text-3xl font-black ${item.textColor}`}>{item.value}</p>
                  
                  <div className={`mt-4 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-widest border ${item.changeType === 'positive' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                    {item.changeType === 'positive' ? <ArrowTrendingUpIcon className="h-3 w-3 mr-1" /> : <ClockIcon className="h-3 w-3 mr-1" />}
                    {item.change} <span className="text-secondary-400 ml-1 font-semibold normal-case">vs last week</span>
                  </div>
                </div>
                
                <div className={`p-3 rounded-xl ${item.iconBg} shadow-inner group-hover:scale-110 transition-transform duration-300`}>
                   <item.icon className="h-7 w-7" />
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* ═══════════════════════════════════════════════════════════
             CHARTS
           ═══════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          
          {/* Revenue Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-secondary-200 shadow-sm relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-50 rounded-full blur-3xl opacity-50 pointer-events-none -mr-20 -mt-20" />
            
            <div className="flex flex-col sm:flex-row items-center justify-between mb-8 relative z-10">
              <div>
                <h2 className="text-xl font-extrabold text-secondary-900 flex items-center">
                  <span className="bg-primary-100 p-2 rounded-xl mr-3 shadow-inner">
                     <ChartBarIcon className="h-5 w-5 text-primary-600" />
                  </span>
                  Revenue Trajectory
                </h2>
                <p className="text-sm font-semibold text-secondary-500 mt-1 ml-12">Daily gross income over trailing 30 days</p>
              </div>
            </div>
            
            <div className="h-80 w-full relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics?.byDay || []}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorShopRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="_id"
                    axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 600}} dy={10}
                    tickFormatter={(value) => {
                      if (!value) return '';
                      return `${value.day}/${value.month}`;
                    }}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 600}} />
                  <Tooltip
                    contentStyle={{ borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px' }}
                    itemStyle={{ fontWeight: 800, color: '#4f46e5' }}
                    labelStyle={{ fontWeight: 700, color: '#64748b', marginBottom: '8px' }}
                    formatter={(value) => [`₹${value.toLocaleString()}`, 'Income']}
                    labelFormatter={(value) => {
                      if (!value) return '';
                      return `Date: ${value.day}/${value.month}/${value.year}`;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={4}
                    fillOpacity={1}
                    fill="url(#colorShopRevGrad)"
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#4f46e5' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Order Status Distribution */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white p-6 sm:p-8 rounded-3xl border border-secondary-200 shadow-sm relative overflow-hidden flex flex-col"
          >
            <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-50 rounded-full blur-3xl opacity-50 pointer-events-none -mr-10 -mt-10" />
            
            <h2 className="text-xl font-extrabold text-secondary-900 mb-2 relative z-10 flex items-center">
               <span className="bg-emerald-100 p-2 rounded-xl mr-3 shadow-inner">
                 <ShoppingBagIcon className="h-5 w-5 text-emerald-600" />
               </span>
               Order States
            </h2>
            <p className="text-sm font-semibold text-secondary-500 mb-6 ml-12 relative z-10">Fulfillment lifecycle breakdown</p>
            
            <div className="h-64 relative flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.byStatus || []}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="count"
                    stroke="none"
                  >
                    {(analytics?.byStatus || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                     contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                     itemStyle={{ fontWeight: 800 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-4xl font-black text-secondary-900">{analytics?.summary?.[0]?.totalOrders || 0}</span>
                <span className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mt-1">Total Orders</span>
              </div>
            </div>
            
            <div className="flex flex-wrap justify-center mt-6 gap-3 z-10">
               {(analytics?.byStatus || []).map((entry, index) => (
                 <div key={entry._id} className="flex items-center space-x-2 bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                   <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                   <span className="text-xs font-bold text-secondary-700 capitalize">{entry._id.replace('_', ' ')}</span>
                   <span className="text-xs font-black text-secondary-900 ml-1">({entry.count})</span>
                 </div>
               ))}
            </div>
          </motion.div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
             POPULAR ITEMS TABLE
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.5 }}
           className="bg-white rounded-3xl border border-secondary-200 shadow-sm overflow-hidden"
        >
          <div className="px-8 py-6 border-b border-secondary-100 flex flex-col sm:flex-row sm:items-center justify-between bg-gradient-to-r from-secondary-50 to-white">
            <div className="mb-4 sm:mb-0">
               <h2 className="text-xl font-extrabold text-secondary-900 flex items-center">
                 <span className="bg-primary-100 p-2 rounded-xl mr-3 shadow-inner">
                    <CubeIcon className="h-5 w-5 text-primary-600" />
                 </span>
                 Hot Inventory
               </h2>
               <p className="text-sm font-semibold text-secondary-500 mt-1 ml-12">Top moving products by sales volume (Last 30 Days).</p>
            </div>
            <Link 
              to="/dashboard/products" 
              className="px-6 py-2.5 bg-white border-2 border-primary-100 text-primary-700 font-bold rounded-xl hover:bg-primary-50 hover:border-primary-300 transition-colors shadow-sm text-sm"
            >
              Manage Catalog
            </Link>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-secondary-100">
              <thead className="bg-secondary-50/50">
                <tr>
                  <th className="px-8 py-4 text-left text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Product Catalog Name</th>
                  <th className="px-8 py-4 text-left text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Units Moved</th>
                  <th className="px-8 py-4 text-left text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Generated Revenue</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-secondary-50">
                {(!analytics?.popularItems || analytics?.popularItems.length === 0) ? (
                   <tr>
                      <td colSpan="3" className="px-8 py-12 text-center">
                         <CubeIcon className="h-12 w-12 text-secondary-200 mx-auto mb-3" />
                         <p className="text-secondary-500 font-bold text-sm">Awaiting sales data to rank hot items.</p>
                      </td>
                   </tr>
                ) : analytics?.popularItems.map((item, index) => (
                  <tr key={item._id} className="hover:bg-primary-50/30 transition-colors group">
                    <td className="px-8 py-5 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="w-8 text-secondary-300 font-black text-lg">#{index + 1}</span>
                        <span className="text-sm font-extrabold text-secondary-900 group-hover:text-primary-700 transition-colors">
                          {item.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5 whitespace-nowrap">
                      <span className="inline-flex items-center px-3 py-1 bg-secondary-50 text-secondary-700 text-xs font-bold rounded-lg border border-secondary-200 group-hover:bg-white transition-colors">
                        {item.quantity} Units
                      </span>
                    </td>
                    <td className="px-8 py-5 whitespace-nowrap">
                      <div className="text-sm font-black text-emerald-700">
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
    </div>
  );
}

export default ShopDashboard;

