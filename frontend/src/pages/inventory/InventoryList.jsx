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
  CubeTransparentIcon,
  ArchiveBoxArrowDownIcon,
  CurrencyRupeeIcon,
  CheckCircleIcon,
  ArchiveBoxXMarkIcon,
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
    navigate(`/dashboard/shop/${shopId}/update-inventory/${productId}`);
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
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="flex gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-12 w-32 bg-secondary-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-20 bg-secondary-200 rounded-2xl"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!isShopOwner) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white/80 backdrop-blur-xl p-10 rounded-3xl shadow-xl border border-red-100 text-center max-w-md">
          <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <XMarkIcon className="h-10 w-10 text-red-500" />
          </div>
          <h1 className="text-3xl font-extrabold text-red-600 mb-3">Access Denied</h1>
          <p className="text-secondary-600 mb-8 max-w-sm mx-auto">
            You don't have permission to view this shop's inventory.
          </p>
          <button 
            onClick={() => navigate(-1)} 
            className="w-full py-3.5 px-6 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-sm shadow-red-600/20"
          >
            Go Back
          </button>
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
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">Inventory Management</h1>
          <p className="text-secondary-500 text-sm">
            {shop?.name} - Manage your stock levels and track inventory
          </p>
        </div>
        {isShopOwner && (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/dashboard/shop/${shopId}/bulk-upload`}
              className="inline-flex items-center justify-center px-4 py-2.5 bg-white border border-primary-200 text-primary-700 font-semibold rounded-xl hover:bg-primary-50 transition-colors shadow-sm"
            >
              <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Bulk Upload
            </Link>
            <Link
              to={`/dashboard/shop/${shopId}/create-product`}
              className="inline-flex items-center justify-center px-5 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Product
            </Link>
          </div>
        )}
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-5 gap-4"
      >
        <div className="bg-white/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-secondary-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider">Products</p>
             <div className="bg-primary-50 p-2 rounded-xl group-hover:bg-primary-100 transition-colors hidden sm:block"><CubeTransparentIcon className="h-5 w-5 text-primary-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-secondary-900">{stats.totalProducts}</p>
        </div>

        <div className="bg-indigo-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-indigo-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Total Stock</p>
             <div className="bg-indigo-100 p-2 rounded-xl group-hover:bg-indigo-200 transition-colors hidden sm:block"><ArchiveBoxArrowDownIcon className="h-5 w-5 text-indigo-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-indigo-700">{stats.totalStock}</p>
        </div>

        <div className="bg-emerald-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-emerald-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Total Value</p>
             <div className="bg-emerald-100 p-2 rounded-xl group-hover:bg-emerald-200 transition-colors hidden sm:block"><CurrencyRupeeIcon className="h-5 w-5 text-emerald-600" /></div>
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-emerald-700 truncate" title={formatCurrency(stats.totalValue)}>
            {formatCurrency(stats.totalValue)}
          </p>
        </div>

        <div className="bg-amber-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-amber-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">Low Stock</p>
             <div className="bg-amber-100 p-2 rounded-xl group-hover:bg-amber-200 transition-colors hidden sm:block"><ExclamationTriangleIcon className="h-5 w-5 text-amber-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-amber-700">{stats.lowStockCount}</p>
        </div>

        <div className="col-span-2 md:col-span-1 bg-red-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-red-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-red-600 uppercase tracking-wider">Out of Stock</p>
             <div className="bg-red-100 p-2 rounded-xl group-hover:bg-red-200 transition-colors hidden sm:block"><ArchiveBoxXMarkIcon className="h-5 w-5 text-red-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-red-700">{stats.outOfStockCount}</p>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link to={`/dashboard/shop/${shopId}/low-stock`} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${location.pathname.includes('/low-stock') ? 'bg-primary-100 text-primary-700' : 'text-secondary-600 hover:bg-secondary-100'}`}>
          <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
          View Low Stock Alerts
        </Link>
        <Link
          to={`/dashboard/shop/${shopId}/bulk-update-inventory`}
          className="inline-flex items-center justify-center px-4 py-2 bg-white border border-secondary-200 text-secondary-700 font-semibold rounded-xl hover:bg-secondary-50 transition-colors shadow-sm"
        >
          <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
          Bulk Update
        </Link>
        <Link
          to={`/dashboard/shop/${shopId}/products`}
          className="inline-flex items-center justify-center px-4 py-2 bg-white border border-secondary-200 text-secondary-700 font-semibold rounded-xl hover:bg-secondary-50 transition-colors shadow-sm"
        >
          Manage Products
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
        <div className="p-4 border-b border-secondary-100 bg-secondary-50/50">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by name, SKU, or category..."
                className="w-full px-4 py-2.5 pl-11 bg-white border border-secondary-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-shadow"
              />
              <MagnifyingGlassIcon className="absolute left-4 top-3 h-5 w-5 text-secondary-400" />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="px-5 py-2.5 bg-white border border-secondary-200 text-secondary-700 font-semibold rounded-xl hover:bg-secondary-50 hover:text-secondary-900 transition-colors flex items-center justify-center whitespace-nowrap"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
              <ChevronDownIcon className={`h-4 w-4 ml-2 transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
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

        {/* Table Header Wrapper (only visible on md+) */}
        <div className="hidden md:grid grid-cols-12 gap-6 p-4 bg-secondary-50/80 border-t border-secondary-100 font-bold text-xs uppercase tracking-wider text-secondary-500">
          <div className="col-span-4 px-2">Product</div>
          <div className="col-span-2 px-2">Category</div>
          <div className="col-span-1 px-2 text-right">Price</div>
          <div className="col-span-2 px-2 text-center">Current Stock</div>
          <div className="col-span-1 px-2 text-center">Reserved</div>
          <div className="col-span-1 px-2 text-center">Available</div>
          <div className="col-span-1 px-2 text-right">Actions</div>
        </div>
      </div>

      {/* Inventory List */}
      {inventory.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
        >
          <div className="bg-primary-50 p-6 rounded-full border-4 border-primary-100 mb-6">
            <ArchiveBoxArrowDownIcon className="h-16 w-16 text-primary-500" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900 mb-2">No inventory items found</h3>
          <p className="text-secondary-500 max-w-sm mb-8">
            {searchTerm || filters.category || filters.lowStock || filters.outOfStock
              ? "We couldn't find any inventory matching your filters."
              : "Start managing your stock by adding products."}
          </p>
          {!searchTerm && !filters.category && !filters.lowStock && !filters.outOfStock && (
            <Link
              to={`/dashboard/shop/${shopId}/create-product`}
              className="inline-flex items-center justify-center px-6 py-3 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20"
            >
              <PlusIcon className="h-5 w-5 mr-2" />
              Add Your First Product
            </Link>
          )}
        </motion.div>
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
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 group p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  {/* Product Info */}
                  <div className="md:col-span-4 flex items-start sm:items-center space-x-4">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-secondary-50 flex-shrink-0 border border-secondary-100 shrink-0">
                      {item.productDetails?.images?.[0] ? (
                        <img
                          src={item.productDetails.images[0].url}
                          alt={item.productDetails.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-secondary-100">
                          <CubeTransparentIcon className="w-8 h-8 text-secondary-300" />
                        </div>
                      )}
                    </div>
                    <div>
                      <Link
                        to={`/products/${item.product}`}
                        className="font-bold text-lg text-secondary-900 group-hover:text-primary-600 transition-colors line-clamp-2"
                      >
                        {item.productDetails?.name}
                      </Link>
                      <p className="text-sm font-medium text-secondary-500 mt-1">
                        SKU: <span className="text-secondary-600">{item.productDetails?.sku || 'N/A'}</span>
                      </p>
                    </div>
                  </div>

                  {/* Category */}
                  <div className="md:col-span-2 px-2">
                    <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Category</div>
                    <span className="inline-block px-3 py-1 bg-secondary-100 text-secondary-700 text-sm font-semibold rounded-lg truncate max-w-full">
                      {item.productDetails?.category || 'N/A'}
                    </span>
                  </div>

                  {/* Price */}
                  <div className="md:col-span-1 px-2 md:text-right">
                    <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Price</div>
                    <span className="font-extrabold text-secondary-900">
                      {formatCurrency(item.productDetails?.price || 0)}
                    </span>
                  </div>

                  {/* Current Stock */}
                  <div className="md:col-span-2 px-2 md:text-center">
                    <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Current Stock</div>
                    <div className="flex flex-wrap items-center md:justify-center gap-2">
                      <span className={`font-bold text-lg ${stockStatus.color}`}>
                        {item.quantity} {item.productDetails?.unit}
                      </span>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${stockStatus.bg.replace('bg-', 'border-')} ${stockStatus.color.replace('text-', 'bg-').replace('600', '50')} ${stockStatus.color}`}>
                        {stockStatus.label}
                      </span>
                    </div>
                  </div>

                  {/* Reserved */}
                  <div className="md:col-span-1 px-2 md:text-center">
                    <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Reserved</div>
                    <span className="font-semibold text-secondary-600 px-3 py-1 bg-secondary-100 rounded-lg inline-block">
                      {item.reservedQuantity || 0}
                    </span>
                  </div>

                  {/* Available */}
                  <div className="md:col-span-1 px-2 md:text-center">
                    <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Available</div>
                    <span className="font-bold text-lg text-emerald-600">
                      {item.availableQuantity || 0}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="md:col-span-1 px-2 md:text-right border-t md:border-t-0 border-secondary-100 pt-4 md:pt-0 mt-2 md:mt-0 flex justify-end">
                    <button
                      onClick={() => handleUpdateStock(item.product)}
                      className="inline-flex items-center justify-center p-2.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl transition-colors shrink-0 tooltip-trigger shadow-sm"
                      title="Update Stock"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                {/* Low Stock Warning */}
                {item.quantity > 0 && item.quantity <= (item.lowStockThreshold || 5) && (
                  <div className="mt-4 pt-3 border-t border-amber-200 bg-amber-50/50 -mx-4 sm:-mx-5 -mb-4 sm:-mb-5 px-4 sm:px-5 py-3 rounded-b-2xl">
                    <div className="flex items-center text-sm font-semibold text-amber-700">
                      <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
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
  );
};

export default InventoryList;