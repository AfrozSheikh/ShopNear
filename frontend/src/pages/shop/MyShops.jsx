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
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
              <div className="grid md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-24 bg-secondary-200 rounded"></div>
                ))}
              </div>
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-32 bg-secondary-200 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">My Shops</h1>
              <p className="text-secondary-600">
                Manage your shops and their inventory
              </p>
            </div>
            <Link
              to="/create-shop"
              className="mt-4 md:mt-0 inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add New Shop
            </Link>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Total Shops</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-4 bg-green-50 border-green-100"
            >
              <p className="text-sm text-green-600 mb-1">Approved</p>
              <p className="text-2xl font-bold text-green-700">{stats.approved}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-4 bg-yellow-50 border-yellow-100"
            >
              <p className="text-sm text-yellow-600 mb-1">Pending</p>
              <p className="text-2xl font-bold text-yellow-700">{stats.pending}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-4 bg-red-50 border-red-100"
            >
              <p className="text-sm text-red-600 mb-1">Rejected</p>
              <p className="text-2xl font-bold text-red-700">{stats.rejected}</p>
            </motion.div>
          </div>

          {/* Shops List */}
          {shops.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-12 text-center"
            >
              <BuildingStorefrontIcon className="h-16 w-16 text-secondary-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No shops yet</h3>
              <p className="text-secondary-600 mb-6">
                Start by adding your first shop to the platform
              </p>
              <Link to="/create-shop" className="btn-primary inline-flex items-center">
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
                  className="card p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    {/* Shop Info */}
                    <div className="flex-1">
                      <div className="flex items-start space-x-4">
                        {/* Shop Image */}
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-secondary-100 flex-shrink-0">
                          {shop.images?.[0] ? (
                            <img
                              src={shop.images[0].url}
                              alt={shop.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <BuildingStorefrontIcon className="h-8 w-8 text-secondary-400" />
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-1">
                            <h3 className="text-lg font-semibold">{shop.name}</h3>
                            {getStatusBadge(shop.status)}
                          </div>
                          <p className="text-sm text-secondary-600 mb-1">
                            {shop.address?.city}, {shop.address?.state}
                          </p>
                          <p className="text-sm text-secondary-500">
                            Created: {formatDate(shop.createdAt)}
                          </p>
                          {shop.statusReason && (
                            <p className="text-sm text-red-600 mt-2">
                              Reason: {shop.statusReason}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 md:mt-0">
                      <Link
                        to={`/shops/${shop._id}`}
                        className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                        title="View Shop"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </Link>

                      {shop.status === SHOP_STATUS.APPROVED && (
                        <>
                          <Link
                            to={`/shop/${shop._id}/products`}
                            className="flex items-center space-x-1 p-2 text-secondary-600 hover:text-primary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                            title="Manage Products"
                          >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                            <span className="text-sm font-medium hidden md:inline">Products</span>
                          </Link>

                          <Link
                            to={`/shop/${shop._id}/inventory`}
                            className="flex items-center space-x-1 p-2 text-secondary-600 hover:text-primary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                            title="Manage Inventory"
                          >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            <span className="text-sm font-medium hidden md:inline">Inventory</span>
                          </Link>

                          <Link
                            to={`/shop/${shop._id}/orders`}
                            className="flex items-center space-x-1 px-3 py-2 bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-lg transition-colors shadow-sm"
                            title="View Orders"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                            </svg>
                            <span className="text-sm font-semibold ml-1">Orders</span>
                          </Link>

                          <Link
                            to={`/shop/${shop._id}/statistics`}
                            className="flex items-center space-x-1 p-2 text-secondary-600 hover:text-primary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                            title="View Statistics"
                          >
                            <ChartBarIcon className="h-5 w-5" />
                            <span className="text-sm font-medium hidden md:inline">Stats</span>
                          </Link>
                        </>
                      )}

                      <Link
                        to={`/edit-shop/${shop._id}`}
                        className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                        title="Edit Shop"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </Link>

                      <button
                        onClick={() => handleDeleteShop(shop._id, shop.name)}
                        className="p-2 text-secondary-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Shop"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Stats for Approved Shops */}
                  {shop.status === SHOP_STATUS.APPROVED && shop.statistics && (
                    <div className="mt-4 pt-4 border-t grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-secondary-500">Products</p>
                        <p className="text-sm font-semibold">{shop.statistics.totalProducts || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary-500">Today's Orders</p>
                        <p className="text-sm font-semibold">{shop.statistics.todayOrders || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary-500">Pending Orders</p>
                        <p className="text-sm font-semibold">{shop.statistics.pendingOrders || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary-500">Low Stock Items</p>
                        <p className="text-sm font-semibold">{shop.statistics.lowStockItems || 0}</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          {/* Tips Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 card p-6 bg-primary-50 border-primary-100"
          >
            <h3 className="text-lg font-semibold text-primary-900 mb-4">
              Tips for Shop Owners
            </h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="flex items-start space-x-3">
                <div className="bg-primary-100 rounded-full p-1">
                  <CheckCircleIcon className="h-5 w-5 text-primary-600" />
                </div>
                <p className="text-sm text-primary-800">
                  Keep your inventory updated to avoid stockouts
                </p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-primary-100 rounded-full p-1">
                  <CheckCircleIcon className="h-5 w-5 text-primary-600" />
                </div>
                <p className="text-sm text-primary-800">
                  Respond to orders quickly to maintain good ratings
                </p>
              </div>
              <div className="flex items-start space-x-3">
                <div className="bg-primary-100 rounded-full p-1">
                  <CheckCircleIcon className="h-5 w-5 text-primary-600" />
                </div>
                <p className="text-sm text-primary-800">
                  Add high-quality photos to attract more customers
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default MyShops;