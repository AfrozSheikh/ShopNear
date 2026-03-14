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
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircleIcon className="h-3 w-3 mr-1" />
            Approved
          </span>
        );
      case SHOP_STATUS.PENDING:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <ClockIcon className="h-3 w-3 mr-1" />
            Pending
          </span>
        );
      case SHOP_STATUS.REJECTED:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircleIcon className="h-3 w-3 mr-1" />
            Rejected
          </span>
        );
      case SHOP_STATUS.SUSPENDED:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            Suspended
          </span>
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">My Shops</h1>
          <p className="text-secondary-500 text-sm">
            Manage your shops, inventory, and orders from one central hub.
          </p>
        </div>
        <Link
          to="/dashboard/create-shop"
          className="inline-flex items-center justify-center px-5 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add New Shop
        </Link>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-secondary-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider">Total Shops</p>
             <div className="bg-primary-50 p-2 rounded-xl group-hover:bg-primary-100 transition-colors"><BuildingStorefrontIcon className="h-5 w-5 text-primary-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-secondary-900">{stats.total}</p>
        </div>

        <div className="bg-emerald-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-emerald-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Approved</p>
             <div className="bg-emerald-100 p-2 rounded-xl group-hover:bg-emerald-200 transition-colors"><CheckCircleIcon className="h-5 w-5 text-emerald-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-700">{stats.approved}</p>
        </div>

        <div className="bg-amber-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-amber-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">Pending</p>
             <div className="bg-amber-100 p-2 rounded-xl group-hover:bg-amber-200 transition-colors"><ClockIcon className="h-5 w-5 text-amber-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-amber-700">{stats.pending}</p>
        </div>

        <div className="bg-red-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-red-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-red-600 uppercase tracking-wider">Rejected</p>
             <div className="bg-red-100 p-2 rounded-xl group-hover:bg-red-200 transition-colors"><XCircleIcon className="h-5 w-5 text-red-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-red-700">{stats.rejected}</p>
        </div>
      </motion.div>

      {/* Shops List */}
      {shops.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
        >
          <div className="bg-primary-50 p-6 rounded-full border-4 border-primary-100 mb-6">
             <BuildingStorefrontIcon className="h-16 w-16 text-primary-500" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900 mb-2">No shops yet</h3>
          <p className="text-secondary-500 max-w-sm mb-8">
            Start your selling journey by adding your first shop to the platform.
          </p>
          <Link to="/dashboard/create-shop" className="inline-flex items-center justify-center px-6 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20">
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Your First Shop
          </Link>
        </motion.div>
      ) : (
        <div className="space-y-4">
          {shops.map((shop, index) => (
            <motion.div
              key={shop._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 group"
            >
              <div className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  {/* Shop Info Container */}
                  <div className="flex items-start sm:items-center space-x-5 flex-1">
                    <div className="w-20 h-20 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-secondary-50 flex-shrink-0 border border-secondary-200">
                      {shop.images?.[0] ? (
                        <img
                          src={shop.images[0].url}
                          alt={shop.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-3">
                          <BuildingStorefrontIcon className="w-full h-full text-secondary-300 opacity-50" />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center space-x-3 mb-1.5">
                        <Link to={`/shops/${shop._id}`} className="font-bold text-lg text-secondary-900 group-hover:text-primary-600 transition-colors">
                          {shop.name}
                        </Link>
                        {getStatusBadge(shop.status)}
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm font-medium text-secondary-600 flex items-center">
                          <MapPinIcon className="h-4 w-4 mr-1 text-secondary-400" />
                          {shop.address?.city}, {shop.address?.state}
                        </p>
                        <span className="hidden sm:inline text-secondary-300">•</span>
                        <p className="text-sm text-secondary-500 flex items-center">
                          <ClockIcon className="h-4 w-4 mr-1 text-secondary-400" />
                          Created {formatDate(shop.createdAt, 'MMM dd, yyyy')}
                        </p>
                      </div>
                      {shop.statusReason && (
                        <p className="text-sm font-medium text-red-600 mt-2 bg-red-50 inline-block px-3 py-1 rounded-lg border border-red-100">
                          <span className="font-bold mr-1">Reason:</span> {shop.statusReason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions Container */}
                  <div className="flex flex-wrap items-center gap-2 lg:pl-6 lg:border-l border-secondary-100">
                    <Link
                      to={`/shops/${shop._id}`}
                      className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors shrink-0 tooltip-trigger"
                      title="View Public Profile"
                    >
                      <EyeIcon className="h-5 w-5" />
                    </Link>

                    {shop.status === SHOP_STATUS.APPROVED && (
                      <>
                        <Link
                          to={`/dashboard/shop/${shop._id}/products`}
                          className="flex items-center px-4 py-2.5 bg-primary-50 text-primary-700 hover:bg-primary-100 hover:text-primary-800 rounded-xl transition-colors font-semibold shrink-0"
                        >
                          <CubeTransparentIcon className="h-5 w-5 sm:mr-1.5" />
                          <span className="hidden sm:inline">Products</span>
                        </Link>

                        <Link
                          to={`/dashboard/shop/${shop._id}/inventory`}
                          className="flex items-center px-4 py-2.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 rounded-xl transition-colors font-semibold shrink-0"
                        >
                          <ClipboardDocumentListIcon className="h-5 w-5 sm:mr-1.5" />
                          <span className="hidden sm:inline">Inventory</span>
                        </Link>

                        <Link
                          to={`/dashboard/shop/${shop._id}/orders`}
                          className="flex items-center px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 rounded-xl transition-colors font-semibold shrink-0"
                        >
                          <svg className="h-5 w-5 sm:mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                          </svg>
                          <span className="hidden sm:inline">Orders</span>
                        </Link>

                        <Link
                          to={`/dashboard/shop/${shop._id}/statistics`}
                          className="flex items-center px-4 py-2.5 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 rounded-xl transition-colors font-semibold shrink-0"
                        >
                          <ChartBarIcon className="h-5 w-5 sm:mr-1.5" />
                          <span className="hidden sm:inline">Stats</span>
                        </Link>
                      </>
                    )}

                    <Link
                      to={`/dashboard/edit-shop/${shop._id}`}
                      className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors shrink-0"
                      title="Edit Shop Details"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </Link>

                    <button
                      onClick={() => handleDeleteShop(shop._id, shop.name)}
                      className="p-2 text-secondary-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                      title="Delete Shop"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* Quick Stats for Approved Shops (Moves below the flex layout) */}
                {shop.status === SHOP_STATUS.APPROVED && shop.statistics && (
                  <div className="mt-6 pt-5 border-t border-secondary-100 grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="bg-secondary-50 p-4 rounded-xl border border-secondary-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Products</p>
                        <p className="text-xl font-bold text-secondary-900 mt-1">{shop.statistics.totalProducts || 0}</p>
                      </div>
                      <CubeTransparentIcon className="h-8 w-8 text-secondary-300 opacity-50" />
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Today's Orders</p>
                        <p className="text-xl font-bold text-emerald-800 mt-1">{shop.statistics.todayOrders || 0}</p>
                      </div>
                      <CheckCircleIcon className="h-8 w-8 text-emerald-300 opacity-50" />
                    </div>
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Pending Orders</p>
                        <p className="text-xl font-bold text-amber-800 mt-1">{shop.statistics.pendingOrders || 0}</p>
                      </div>
                      <ClockIcon className="h-8 w-8 text-amber-300 opacity-50" />
                    </div>
                    <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">Low Stock Items</p>
                        <p className="text-xl font-bold text-red-800 mt-1">{shop.statistics.lowStockItems || 0}</p>
                      </div>
                      <XCircleIcon className="h-8 w-8 text-red-300 opacity-50" />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Tips Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-primary-50/50 backdrop-blur-xl p-8 rounded-2xl border border-primary-100"
      >
        <h3 className="text-xl font-bold text-primary-900 mb-6 flex items-center">
           <svg className="h-6 w-6 mr-2 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
           </svg>
           Tips for Success
        </h3>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="flex items-start bg-white/60 p-4 rounded-xl border border-primary-100/50">
            <div className="bg-primary-100 p-2 rounded-lg shrink-0 mt-0.5 mr-4">
              <ClipboardDocumentListIcon className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <p className="font-bold text-primary-900 mb-1">Stay Stocked</p>
              <p className="text-sm text-primary-700 leading-relaxed">
                Keep your inventory updated promptly to avoid surprise stockouts and unhappy customers.
              </p>
            </div>
          </div>
          <div className="flex items-start bg-white/60 p-4 rounded-xl border border-primary-100/50">
            <div className="bg-primary-100 p-2 rounded-lg shrink-0 mt-0.5 mr-4">
              <ClockIcon className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <p className="font-bold text-primary-900 mb-1">Be Responsive</p>
              <p className="text-sm text-primary-700 leading-relaxed">
                Respond to orders quickly. Faster processing builds trust and maintains excellent ratings.
              </p>
            </div>
          </div>
          <div className="flex items-start bg-white/60 p-4 rounded-xl border border-primary-100/50">
            <div className="bg-primary-100 p-2 rounded-lg shrink-0 mt-0.5 mr-4">
              <EyeIcon className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <p className="font-bold text-primary-900 mb-1">Visual Appeal</p>
              <p className="text-sm text-primary-700 leading-relaxed">
                Add consistently high-quality cover photos to make your shop stand out in local search.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default MyShops;