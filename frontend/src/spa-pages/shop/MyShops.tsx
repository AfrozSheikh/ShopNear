// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PlusIcon,
  BuildingStorefrontIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  ChartBarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  MapPinIcon,
  CubeTransparentIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { SHOP_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';

const MyShops = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
  });

  useEffect(() => {
    fetchMyShops();
  }, []);

  const fetchMyShops = async () => {
    try {
      setLoading(true);
      const response = await shopsApi.getMyShops({ limit: 100 });
      const shopsData = response.data.shops;
      setShops(shopsData);
      
      // Calculate stats
      setStats({
        total: shopsData.length,
        approved: shopsData.filter(s => s.status === SHOP_STATUS.APPROVED).length,
        pending: shopsData.filter(s => s.status === SHOP_STATUS.PENDING).length,
        rejected: shopsData.filter(s => s.status === SHOP_STATUS.REJECTED).length,
      });
    } catch (error) {
      toast.error('Failed to fetch your shops');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteShop = async (shopId, shopName) => {
    if (!window.confirm(`Are you sure you want to delete "${shopName}"?`)) {
      return;
    }

    try {
      await shopsApi.deleteShop(shopId);
      toast.success('Shop deleted successfully');
      fetchMyShops(); // Refresh list
    } catch (error) {
      toast.error('Failed to delete shop');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case SHOP_STATUS.APPROVED:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-emerald-100 text-emerald-800 uppercase tracking-widest border border-emerald-200">
            <CheckCircleIcon className="h-3 w-3 mr-1" />
            Approved
          </span>
        );
      case SHOP_STATUS.PENDING:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800 uppercase tracking-widest border border-amber-200">
            <ClockIcon className="h-3 w-3 mr-1" />
            Pending Review
          </span>
        );
      case SHOP_STATUS.REJECTED:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-red-100 text-red-800 uppercase tracking-widest border border-red-200">
            <XCircleIcon className="h-3 w-3 mr-1" />
            Rejected
          </span>
        );
      case SHOP_STATUS.SUSPENDED:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-red-100 text-red-800 uppercase tracking-widest border border-red-200">
            <ShieldCheckIcon className="h-3 w-3 mr-1" />
            Suspended
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
            <div className="flex justify-between items-end mb-8">
              <div className="h-10 bg-white/20 rounded-xl w-1/3"></div>
              <div className="h-12 bg-white/20 rounded-xl w-40"></div>
            </div>
            <div className="grid md:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
              ))}
            </div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-44 bg-white rounded-2xl border border-secondary-100 shadow-sm"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      
      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-32 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 right-[10%] w-64 h-64 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] left-[15%] w-72 h-72 bg-primary-500/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        
        <div className="relative z-10 px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-xs font-bold uppercase tracking-wider mb-4">
              <BuildingStorefrontIcon className="h-4 w-4 text-primary-300" />
              <span>Merchant Portal</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">My Establishments</h1>
            <p className="text-white/70 text-sm max-w-xl font-medium">
              Manage your shop listings, streamline inventory, and fulfill orders all from one powerful interface.
            </p>
          </motion.div>

          <motion.div 
             initial={{ opacity: 0, scale: 0.95 }} 
             animate={{ opacity: 1, scale: 1 }}
             transition={{ delay: 0.1 }}
             className="shrink-0"
          >
            <Link
              to="/dashboard/create-shop"
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white text-primary-700 font-extrabold rounded-xl hover:bg-primary-50 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 w-full sm:w-auto border border-primary-100"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add New Shop
            </Link>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-20 relative z-20 space-y-6">

        {/* ═══════════════════════════════════════════════════════════
             STATS CARDS
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6"
        >
          {/* Total Shops */}
          <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-primary-400 to-primary-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Total Shops</p>
              <p className="text-4xl font-extrabold text-primary-700">{stats.total}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-50 to-primary-50 flex items-center justify-center border border-primary-100 shadow-inner group-hover:scale-110 transition-transform">
               <BuildingStorefrontIcon className="h-6 w-6 text-primary-600" />
            </div>
          </div>
          
          {/* Approved */}
          <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Approved</p>
              <p className="text-4xl font-extrabold text-emerald-600">{stats.approved}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center border border-emerald-100 shadow-inner group-hover:scale-110 transition-transform">
               <CheckCircleIcon className="h-6 w-6 text-emerald-600" />
            </div>
          </div>

          {/* Pending */}
          <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Pending</p>
              <p className="text-4xl font-extrabold text-amber-600">{stats.pending}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center border border-amber-100 shadow-inner group-hover:scale-110 transition-transform">
               <ClockIcon className="h-6 w-6 text-amber-600" />
            </div>
          </div>

          {/* Rejected */}
          <div className="bg-white p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-400 to-rose-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Rejected</p>
              <p className="text-4xl font-extrabold text-red-600">{stats.rejected}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-50 to-rose-50 flex items-center justify-center border border-red-100 shadow-inner group-hover:scale-110 transition-transform">
               <XCircleIcon className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </motion.div>

        {/* ═══════════════════════════════════════════════════════════
             SHOPS LIST
           ═══════════════════════════════════════════════════════════ */}
        {shops.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white px-8 py-20 rounded-3xl border border-secondary-200 shadow-sm text-center flex flex-col items-center justify-center mt-8 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-primary-50/50 to-transparent pointer-events-none"></div>
            <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-primary-100 to-primary-100 rounded-full border-4 border-white shadow-xl flex items-center justify-center mb-6">
               <BuildingStorefrontIcon className="h-10 w-10 text-primary-600 shadow-inner" />
            </div>
            <h3 className="text-3xl font-extrabold text-secondary-900 mb-3 tracking-tight">Your Digital Storefront Awaits</h3>
            <p className="text-secondary-500 font-medium max-w-md mb-8 text-lg">
              Begin your selling journey by setting up your first shop on our network. It only takes a few minutes.
            </p>
            <Link to="/dashboard/create-shop" className="relative group inline-flex items-center justify-center px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-extrabold rounded-2xl hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-1 transition-all overflow-hidden text-lg">
              <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></span>
              <PlusIcon className="relative z-10 h-6 w-6 mr-2" />
              <span className="relative z-10">Add Your First Shop</span>
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-6 pt-4">
            {shops.map((shop, index) => (
              <motion.div
                key={shop._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-3xl border border-secondary-200 shadow-sm hover:border-primary-300 hover:shadow-xl transition-all duration-300 group overflow-hidden relative"
              >
                {/* Decorative left accent line */}
                <div className={`absolute top-0 left-0 w-1.5 h-full ${shop.status === 'approved' ? 'bg-emerald-500' : shop.status === 'pending' ? 'bg-amber-400' : 'bg-red-500'} scale-y-0 group-hover:scale-y-100 origin-top transition-transform duration-500 hidden md:block`}></div>

                <div className="p-6 sm:p-8">
                  <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-8">
                    
                    {/* Primary Shop Info */}
                    <div className="flex items-start sm:items-center space-x-6 flex-1">
                      <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-secondary-100 group-hover:border-primary-200 transition-colors flex-shrink-0 shadow-sm relative group/img bg-secondary-50 flex items-center justify-center">
                        {shop.images?.[0] ? (
                          <img
                            src={shop.images[0].url}
                            alt={shop.name}
                            className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-500"
                          />
                        ) : (
                          <BuildingStorefrontIcon className="h-12 w-12 text-secondary-300 opacity-50" />
                        )}
                        <div className="absolute inset-0 bg-secondary-900/10 group-hover/img:bg-transparent transition-colors duration-300"></div>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3 mb-2">
                          <Link to={`/dashboard/shop/${shop._id}/details`} className="font-extrabold text-2xl text-secondary-900 hover:text-primary-600 transition-colors">
                            {shop.name}
                          </Link>
                          {getStatusBadge(shop.status)}
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-4 mb-3">
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                            <MapPinIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            {shop.address?.city}, {shop.address?.state}
                          </p>
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                            <ClockIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            Registered on {formatDate(shop.createdAt, 'MMM dd, yyyy')}
                          </p>
                        </div>

                        {shop.statusReason && shop.status === 'rejected' && (
                          <div className="bg-red-50 p-3 rounded-xl border border-red-100 inline-block mt-1">
                             <span className="text-[10px] font-extrabold text-red-500 uppercase tracking-widest block mb-0.5">Rejection Reason</span>
                             <p className="text-sm font-bold text-red-800">{shop.statusReason}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Operational Actions */}
                    <div className="flex flex-wrap items-center justify-start xl:justify-end gap-3 xl:w-96 shrink-0 xl:pl-8 xl:border-l border-secondary-100">
                      
                      {shop.status === SHOP_STATUS.APPROVED && (
                        <div className="grid grid-cols-2 gap-3 w-full mb-2">
                          <Link
                            to={`/dashboard/shop/${shop._id}/create-product`}
                            className="flex flex-col items-center justify-center p-3 bg-gradient-to-b from-primary-50 to-primary-50 hover:from-primary-100 hover:to-primary-100 text-primary-700 rounded-xl transition-all border border-primary-100 hover:shadow-sm"
                          >
                            <CubeTransparentIcon className="h-6 w-6 mb-1" />
                            <span className="text-xs font-extrabold uppercase tracking-wider">Add Inventory</span>
                          </Link>

                          <Link
                            to={`/dashboard/shop/${shop._id}/inventory`}
                            className="flex flex-col items-center justify-center p-3 bg-gradient-to-b from-primary-50 to-fuchsia-50 hover:from-primary-100 hover:to-fuchsia-100 text-primary-700 rounded-xl transition-all border border-primary-100 hover:shadow-sm"
                          >
                            <ClipboardDocumentListIcon className="h-6 w-6 mb-1" />
                            <span className="text-xs font-extrabold uppercase tracking-wider">Inventory</span>
                          </Link>

                          <Link
                            to={`/dashboard/shop/${shop._id}/orders`}
                            className="flex flex-col items-center justify-center p-3 bg-gradient-to-b from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 text-emerald-700 rounded-xl transition-all border border-emerald-100 hover:shadow-sm"
                          >
                            <ChartBarIcon className="h-6 w-6 mb-1" />
                            <span className="text-xs font-extrabold uppercase tracking-wider">Orders</span>
                          </Link>

                          <Link
                            to={`/dashboard/shop/${shop._id}/statistics`}
                            className="flex flex-col items-center justify-center p-3 bg-gradient-to-b from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 text-amber-700 rounded-xl transition-all border border-amber-100 hover:shadow-sm"
                          >
                            <ChartBarIcon className="h-6 w-6 mb-1" />
                            <span className="text-xs font-extrabold uppercase tracking-wider">Metrics</span>
                          </Link>
                        </div>
                      )}

                      <div className="flex w-full space-x-2">
                        <Link
                          to={`/shops/${shop._id}`}
                          className="flex-1 p-2.5 flex items-center justify-center text-secondary-500 hover:text-white bg-secondary-50 hover:bg-secondary-800 rounded-xl transition-all font-bold text-sm border border-secondary-200"
                        >
                          <EyeIcon className="h-4 w-4 mr-2" /> Public View
                        </Link>
                        <Link
                          to={`/dashboard/edit-shop/${shop._id}`}
                          className="flex-1 p-2.5 flex items-center justify-center text-primary-600 hover:text-white bg-primary-50 hover:bg-primary-600 rounded-xl transition-all font-bold text-sm border border-primary-100"
                        >
                          <PencilIcon className="h-4 w-4 mr-2" /> Edit
                        </Link>
                        <button
                          onClick={() => handleDeleteShop(shop._id, shop.name)}
                          className="p-2.5 flex items-center justify-center text-red-600 hover:text-white bg-red-50 hover:bg-red-600 rounded-xl transition-all border border-red-100"
                          title="Delete Shop"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>

                    </div>
                  </div>

                  {/* Performance Snapshot */}
                  {shop.status === SHOP_STATUS.APPROVED && shop.statistics && (
                    <div className="mt-8 relative">
                      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-secondary-200 to-transparent"></div>
                      <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-secondary-50 to-white p-4 rounded-xl border border-secondary-100/50 shadow-sm flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mb-1">Catalog Size</p>
                            <p className="text-2xl font-black text-secondary-900">{shop.statistics.totalProducts || 0}</p>
                          </div>
                          <CubeTransparentIcon className="h-10 w-10 text-secondary-200" />
                        </div>
                        <div className="bg-gradient-to-br from-emerald-50 to-white p-4 rounded-xl border border-emerald-100/50 shadow-sm flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest mb-1">Orders Today</p>
                            <p className="text-2xl font-black text-emerald-800">{shop.statistics.todayOrders || 0}</p>
                          </div>
                          <CheckCircleIcon className="h-10 w-10 text-emerald-200" />
                        </div>
                        <div className="bg-gradient-to-br from-amber-50 to-white p-4 rounded-xl border border-amber-100/50 shadow-sm flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-extrabold text-amber-600 uppercase tracking-widest mb-1">Pending Orders</p>
                            <p className="text-2xl font-black text-amber-800">{shop.statistics.pendingOrders || 0}</p>
                          </div>
                          <ClockIcon className="h-10 w-10 text-amber-200" />
                        </div>
                        <div className="bg-gradient-to-br from-red-50 to-white p-4 rounded-xl border border-red-100/50 shadow-sm flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-extrabold text-red-600 uppercase tracking-widest mb-1">Low Stock Alerts</p>
                            <p className="text-2xl font-black text-red-800">{shop.statistics.lowStockItems || 0}</p>
                          </div>
                          <XCircleIcon className="h-10 w-10 text-red-200" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
             TIPS DESK
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gradient-to-r from-primary-900 to-primary-900 rounded-3xl overflow-hidden relative shadow-2xl mt-12"
        >
          {/* Decorative background */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pb-4 pointer-events-none mix-blend-overlay"></div>
          
          <div className="p-8 md:p-10 relative z-10">
            <h3 className="text-2xl font-extrabold text-white mb-8 flex items-center tracking-tight">
               <span className="bg-white/20 p-2.5 rounded-xl mr-4 backdrop-blur-md">
                 <ChartBarIcon className="h-6 w-6 text-primary-200" />
               </span>
               Merchant Success Playbook
            </h3>
            
            <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
              <div className="flex flex-col bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 hover:bg-white/15 transition-colors">
                <div className="bg-primary-500/30 p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                  <ClipboardDocumentListIcon className="h-6 w-6 text-white" />
                </div>
                <p className="font-extrabold text-lg text-white mb-2">Maintain High Inventory</p>
                <p className="text-sm text-primary-100 leading-relaxed font-medium">
                  Consistent stock levels prevent order cancellations and boost your visibility ranking among local competitors.
                </p>
              </div>
              
              <div className="flex flex-col bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 hover:bg-white/15 transition-colors">
                <div className="bg-primary-500/30 p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                  <ClockIcon className="h-6 w-6 text-white" />
                </div>
                <p className="font-extrabold text-lg text-white mb-2">Speed is Capital</p>
                <p className="text-sm text-primary-100 leading-relaxed font-medium">
                  Accept and process incoming orders immediately. Fast processing correlates directly with 5-star customer ratings.
                </p>
              </div>
              
              <div className="flex flex-col bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/20 hover:bg-white/15 transition-colors">
                <div className="bg-teal-500/30 p-3 rounded-xl w-12 h-12 flex items-center justify-center mb-4">
                  <EyeIcon className="h-6 w-6 text-white" />
                </div>
                <p className="font-extrabold text-lg text-white mb-2">Visual Merchandising</p>
                <p className="text-sm text-primary-100 leading-relaxed font-medium">
                  Shops with professional, high-resolution storefront and product photography see a 40% higher conversion rate.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MyShops;

