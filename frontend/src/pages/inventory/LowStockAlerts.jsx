import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ExclamationTriangleIcon,
  CheckCircleIcon,
  PencilIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { inventoryApi } from '../../api/inventory';
import { shopsApi } from '../../api/shops';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const LowStockAlerts = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [shop, setShop] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    outOfStock: 0,
    lowStock: 0,
  });

  useEffect(() => {
    fetchData();
  }, [shopId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [shopRes, alertsRes] = await Promise.all([
        shopsApi.getShopById(shopId),
        inventoryApi.getLowStockAlerts(shopId),
      ]);

      setShop(shopRes.data.shop);
      setAlerts(alertsRes.data.alerts || []);

      // Calculate stats
      const outOfStock = alertsRes.data.alerts?.filter(a => a.status === 'out_of_stock').length || 0;
      const lowStock = alertsRes.data.alerts?.filter(a => a.status === 'low_stock').length || 0;

      setStats({
        total: alertsRes.data.alerts?.length || 0,
        outOfStock,
        lowStock,
      });
    } catch (error) {
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStock = (productId) => {
    navigate(`/dashboard/shop/${shopId}/update-inventory/${productId}`);
  };

  const handleRefresh = () => {
    fetchData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-secondary-200 rounded"></div>
              ))}
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-20 bg-secondary-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Low Stock Alerts</h1>
              <p className="text-secondary-600">
                {shop?.name} - Products that need attention
              </p>
            </div>
            <button
              onClick={handleRefresh}
              className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
              title="Refresh"
            >
              <ArrowPathIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Total Alerts</p>
                  <p className="text-3xl font-bold">{stats.total}</p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-full">
                  <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Low Stock</p>
                  <p className="text-3xl font-bold text-yellow-600">{stats.lowStock}</p>
                </div>
                <div className="bg-yellow-100 p-3 rounded-full">
                  <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600" />
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Out of Stock</p>
                  <p className="text-3xl font-bold text-red-600">{stats.outOfStock}</p>
                </div>
                <div className="bg-red-100 p-3 rounded-full">
                  <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Alerts List */}
          {alerts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-12 text-center"
            >
              <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircleIcon className="h-10 w-10 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No Alerts!</h3>
              <p className="text-secondary-600">
                All your products have sufficient stock levels.
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert, index) => (
                <motion.div
                  key={alert.product._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`card p-6 ${
                    alert.status === 'out_of_stock' 
                      ? 'border-l-4 border-l-red-500' 
                      : 'border-l-4 border-l-yellow-500'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    {/* Product Info */}
                    <div className="flex items-center space-x-4">
                      <img
                        src={alert.product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                        alt={alert.product.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div>
                        <Link
                          to={`/products/${alert.product._id}`}
                          className="font-semibold hover:text-primary-600"
                        >
                          {alert.product.name}
                        </Link>
                        <p className="text-sm text-secondary-600">
                          SKU: {alert.product.sku || 'N/A'}
                        </p>
                        <p className="text-sm text-secondary-600 mt-1">
                          Price: {formatCurrency(alert.product.price)}
                        </p>
                      </div>
                    </div>

                    {/* Stock Info */}
                    <div className="mt-4 md:mt-0 flex flex-col items-end">
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-sm text-secondary-600">Current Stock</p>
                          <p className={`text-2xl font-bold ${
                            alert.status === 'out_of_stock' ? 'text-red-600' : 'text-yellow-600'
                          }`}>
                            {alert.currentStock}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-secondary-600">Threshold</p>
                          <p className="text-2xl font-bold text-secondary-800">
                            {alert.threshold}
                          </p>
                        </div>
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => handleUpdateStock(alert.product._id)}
                        className="mt-3 inline-flex items-center px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700"
                      >
                        <PencilIcon className="h-4 w-4 mr-2" />
                        Update Stock
                      </button>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="mt-4 flex items-center">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm ${
                      alert.status === 'out_of_stock'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      <ExclamationTriangleIcon className="h-4 w-4 mr-1" />
                      {alert.status === 'out_of_stock' ? 'Out of Stock' : 'Low Stock'}
                    </span>
                    {alert.reorderPoint && (
                      <span className="ml-3 text-sm text-secondary-500">
                        Reorder at: {alert.reorderPoint} units
                      </span>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Quick Actions */}
          <div className="mt-8 flex justify-center space-x-4">
            <Link
              to={`/dashboard/shop/${shopId}/inventory`}
              className="btn-secondary"
            >
              View All Inventory
            </Link>
            <Link
              to={`/dashboard/shop/${shopId}/bulk-update-inventory`}
              className="btn-primary"
            >
              Bulk Update Stock
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LowStockAlerts;