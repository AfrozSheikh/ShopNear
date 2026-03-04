import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  PencilIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  ExclamationTriangleIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { inventoryApi } from '../../api/inventory';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const InventoryList = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [inventory, setInventory] = useState([]);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    lowStock: '',
    outOfStock: '',
    category: '',
  });

  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalValue: 0,
    totalStock: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  });

  useEffect(() => {
    fetchInventory();
    fetchShopDetails();
  }, [shopId]);

  useEffect(() => {
    if (inventory.length > 0) {
      calculateStats();
      extractCategories();
    }
  }, [inventory]);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const response = await inventoryApi.getShopInventory(shopId, {
        limit: 100,
        ...filters,
        search: searchTerm,
      });
      setInventory(response.data.inventory);
    } catch (error) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const fetchShopDetails = async () => {
    try {
      const response = await shopsApi.getShopById(shopId);
      setShop(response.data.shop);
    } catch (error) {
      console.error('Failed to fetch shop details');
    }
  };

  const calculateStats = () => {
    const totalProducts = inventory.length;
    const totalValue = inventory.reduce((sum, item) => 
      sum + (item.quantity * item.productDetails.price), 0
    );
    const totalStock = inventory.reduce((sum, item) => sum + item.quantity, 0);
    const lowStockCount = inventory.filter(item => 
      item.quantity > 0 && item.quantity <= (item.lowStockThreshold || 5)
    ).length;
    const outOfStockCount = inventory.filter(item => item.quantity === 0).length;

    setStats({
      totalProducts,
      totalValue,
      totalStock,
      lowStockCount,
      outOfStockCount,
    });
  };

  const extractCategories = () => {
    const uniqueCategories = [...new Set(
      inventory.map(item => item.productDetails?.category).filter(Boolean)
    )];
    setCategories(uniqueCategories);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchInventory();
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    fetchInventory();
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters({
      lowStock: '',
      outOfStock: '',
      category: '',
    });
    setSearchTerm('');
    fetchInventory();
  };

  const handleUpdateStock = (productId) => {
    navigate(`/shop/${shopId}/update-inventory/${productId}`);
  };

  const getStockStatus = (item) => {
    if (item.quantity === 0) {
      return { label: 'Out of Stock', color: 'text-red-600', bg: 'bg-red-100' };
    }
    if (item.quantity <= (item.lowStockThreshold || 5)) {
      return { label: 'Low Stock', color: 'text-yellow-600', bg: 'bg-yellow-100' };
    }
    return { label: 'In Stock', color: 'text-green-600', bg: 'bg-green-100' };
  };

  const isShopOwner = user && shop && user._id === (shop.owner?._id || shop.owner);

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-24 bg-secondary-200 rounded"></div>
              ))}
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-16 bg-secondary-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isShopOwner) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom text-center">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-secondary-600 mt-2">You don't have permission to view this page.</p>
          <button onClick={() => navigate(-1)} className="btn-primary mt-4">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">Inventory Management</h1>
              <p className="text-secondary-600">
                {shop?.name} - Manage your stock levels and track inventory
              </p>
            </div>
            {isShopOwner && (
              <div className="mt-4 md:mt-0 flex space-x-3">
                <Link
                  to={`/shop/${shopId}/bulk-upload`}
                  className="inline-flex items-center px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                >
                  <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Bulk Upload
                </Link>
                <Link
                  to={`/shop/${shopId}/create-product`}
                  className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  <PlusIcon className="h-5 w-5 mr-2" />
                  Add Product
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-4"
          >
            <p className="text-sm text-secondary-600 mb-1">Total Products</p>
            <p className="text-2xl font-bold">{stats.totalProducts}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-4"
          >
            <p className="text-sm text-secondary-600 mb-1">Total Stock</p>
            <p className="text-2xl font-bold">{stats.totalStock}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card p-4"
          >
            <p className="text-sm text-secondary-600 mb-1">Inventory Value</p>
            <p className="text-2xl font-bold text-primary-600">
              {formatCurrency(stats.totalValue)}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-4 bg-yellow-50 border-yellow-100"
          >
            <p className="text-sm text-yellow-600 mb-1">Low Stock</p>
            <p className="text-2xl font-bold text-yellow-700">{stats.lowStockCount}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card p-4 bg-red-50 border-red-100"
          >
            <p className="text-sm text-red-600 mb-1">Out of Stock</p>
            <p className="text-2xl font-bold text-red-700">{stats.outOfStockCount}</p>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3 mb-6">
          <Link
            to={`/shop/${shopId}/low-stock`}
            className="inline-flex items-center px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
          >
            <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
            View Low Stock Alerts
          </Link>
          <Link
            to={`/shop/${shopId}/bulk-update-inventory`}
            className="inline-flex items-center px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
          >
            <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Bulk Update
          </Link>
          <Link
            to={`/shop/${shopId}/products`}
            className="inline-flex items-center px-4 py-2 border border-secondary-300 text-secondary-600 rounded-lg hover:bg-secondary-50"
          >
            Manage Products
          </Link>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="p-4 border-b">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search products by name, SKU, or category..."
                  className="w-full px-4 py-2 pl-10 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 border border-secondary-300 rounded-lg hover:bg-secondary-50 flex items-center"
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Filters
                <ChevronDownIcon className={`h-4 w-4 ml-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>
            </form>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 border-b"
              >
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Stock Status */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Stock Status
                    </label>
                    <select
                      value={filters.lowStock}
                      onChange={(e) => handleFilterChange('lowStock', e.target.value)}
                      className="input-field"
                    >
                      <option value="">All Products</option>
                      <option value="true">Low Stock Only</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      &nbsp;
                    </label>
                    <select
                      value={filters.outOfStock}
                      onChange={(e) => handleFilterChange('outOfStock', e.target.value)}
                      className="input-field"
                    >
                      <option value="">All Products</option>
                      <option value="true">Out of Stock Only</option>
                    </select>
                  </div>

                  {/* Category Filter */}
                  {categories.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Category
                      </label>
                      <select
                        value={filters.category}
                        onChange={(e) => handleFilterChange('category', e.target.value)}
                        className="input-field"
                      >
                        <option value="">All Categories</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Filter Actions */}
                <div className="flex justify-end space-x-4 mt-4">
                  <button
                    onClick={clearFilters}
                    className="btn-secondary"
                  >
                    Clear All
                  </button>
                  <button
                    onClick={applyFilters}
                    className="btn-primary"
                  >
                    Apply Filters
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-secondary-50 font-medium text-sm text-secondary-600">
            <div className="col-span-4">Product</div>
            <div className="col-span-2">Category</div>
            <div className="col-span-1 text-right">Price</div>
            <div className="col-span-2 text-center">Current Stock</div>
            <div className="col-span-1 text-center">Reserved</div>
            <div className="col-span-1 text-center">Available</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>
        </div>

        {/* Inventory List */}
        {inventory.length === 0 ? (
          <div className="card p-12 text-center">
            <img
              src="/images/no-inventory.svg"
              alt="No inventory"
              className="w-32 h-32 mx-auto mb-4 opacity-50"
            />
            <h3 className="text-xl font-semibold mb-2">No inventory items found</h3>
            <p className="text-secondary-600 mb-6">
              {searchTerm || filters.category || filters.lowStock || filters.outOfStock
                ? 'Try adjusting your filters'
                : 'Add products to your catalog to start managing inventory'}
            </p>
            {!searchTerm && !filters.category && !filters.lowStock && !filters.outOfStock && (
              <Link
                to={`/shop/${shopId}/create-product`}
                className="btn-primary inline-flex items-center"
              >
                Add Your First Product
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {inventory.map((item, index) => {
              const stockStatus = getStockStatus(item);
              return (
                <motion.div
                  key={item._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="card p-4 hover:shadow-md transition-shadow"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    {/* Product Info */}
                    <div className="md:col-span-4 flex items-center space-x-4">
                      <img
                        src={item.productDetails?.images?.[0]?.url || '/images/product-placeholder.jpg'}
                        alt={item.productDetails?.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div>
                        <Link
                          to={`/products/${item.product}`}
                          className="font-semibold hover:text-primary-600"
                        >
                          {item.productDetails?.name}
                        </Link>
                        <p className="text-xs text-secondary-500">
                          SKU: {item.productDetails?.sku || 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Category */}
                    <div className="md:col-span-2">
                      <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Category:</div>
                      <span className="badge-primary">{item.productDetails?.category || 'N/A'}</span>
                    </div>

                    {/* Price */}
                    <div className="md:col-span-1 text-right">
                      <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Price:</div>
                      <span className="font-semibold">
                        {formatCurrency(item.productDetails?.price || 0)}
                      </span>
                    </div>

                    {/* Current Stock */}
                    <div className="md:col-span-2 text-center">
                      <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Current Stock:</div>
                      <span className={`font-semibold ${stockStatus.color}`}>
                        {item.quantity} {item.productDetails?.unit}
                      </span>
                      <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs ${stockStatus.bg} ${stockStatus.color}`}>
                        {stockStatus.label}
                      </span>
                    </div>

                    {/* Reserved */}
                    <div className="md:col-span-1 text-center">
                      <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Reserved:</div>
                      <span className="text-secondary-600">{item.reservedQuantity || 0}</span>
                    </div>

                    {/* Available */}
                    <div className="md:col-span-1 text-center">
                      <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Available:</div>
                      <span className="font-semibold text-green-600">
                        {item.availableQuantity || 0}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="md:col-span-1 text-right">
                      <button
                        onClick={() => handleUpdateStock(item.product)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        title="Update Stock"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  {/* Low Stock Warning */}
                  {item.quantity > 0 && item.quantity <= (item.lowStockThreshold || 5) && (
                    <div className="mt-3 pt-3 border-t border-yellow-200 bg-yellow-50 -mx-4 -mb-4 px-4 py-2 rounded-b-lg">
                      <div className="flex items-center text-sm text-yellow-700">
                        <ExclamationTriangleIcon className="h-4 w-4 mr-2" />
                        Low stock alert. Current stock is below threshold ({item.lowStockThreshold || 5} units)
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryList;