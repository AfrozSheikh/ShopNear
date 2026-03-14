import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  PencilIcon,
  TrashIcon,
  ChevronDownIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  CubeTransparentIcon,
  CheckCircleIcon,
  ArchiveBoxXMarkIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { productsApi } from '../../api/products';
import { inventoryApi } from '../../api/inventory';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { PRODUCT_UNITS } from '../../utils/constants';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const ProductList = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shop, setShop] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    category: '',
    inStock: '',
    sortBy: 'createdAt',
    sortOrder: '-1',
  });

  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    inStock: 0,
    outOfStock: 0,
    lowStock: 0,
  });

  useEffect(() => {
    fetchProducts();
    fetchShopDetails();
  }, [shopId, filters]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: 100,
        ...filters,
        search: searchTerm,
      };

      const response = await productsApi.getShopProducts(shopId, params);
      setProducts(response.data.products);
      
      // Extract unique categories
      const uniqueCategories = [...new Set(response.data.products.map(p => p.category))];
      setCategories(uniqueCategories);

      // Calculate stats
      const inStock = response.data.products.filter(p => p.isInStock).length;
      const outOfStock = response.data.products.filter(p => !p.isInStock).length;
      const lowStock = response.data.products.filter(p => 
        p.availableQuantity > 0 && p.availableQuantity <= (p.lowStockThreshold || 5)
      ).length;

      setStats({
        total: response.data.products.length,
        inStock,
        outOfStock,
        lowStock,
      });

    } catch (error) {
      toast.error('Failed to load products');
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

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProducts();
  };

  const handleDelete = async (productId, productName) => {
    if (!window.confirm(`Are you sure you want to delete "${productName}"?`)) {
      return;
    }

    try {
      await productsApi.deleteProduct(productId);
      toast.success('Product deleted successfully');
      fetchProducts();
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  const handleSort = (field) => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === '-1' ? '1' : '-1',
    }));
  };

  const SortIcon = ({ field }) => {
    if (filters.sortBy !== field) return null;
    return filters.sortOrder === '-1' ? 
      <ArrowDownIcon className="h-4 w-4" /> : 
      <ArrowUpIcon className="h-4 w-4" />;
  };

  const isShopOwner = user && shop && user._id === (shop.owner?._id || shop.owner);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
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

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">
            {shop ? shop.name : 'Products'}
          </h1>
          <p className="text-secondary-500 text-sm">
            Manage your product catalog and inventory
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
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-secondary-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider">Total Products</p>
             <div className="bg-primary-50 p-2 rounded-xl group-hover:bg-primary-100 transition-colors"><CubeTransparentIcon className="h-5 w-5 text-primary-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-secondary-900">{stats.total}</p>
        </div>

        <div className="bg-emerald-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-emerald-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">In Stock</p>
             <div className="bg-emerald-100 p-2 rounded-xl group-hover:bg-emerald-200 transition-colors"><CheckCircleIcon className="h-5 w-5 text-emerald-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-700">{stats.inStock}</p>
        </div>

        <div className="bg-amber-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-amber-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-amber-600 uppercase tracking-wider">Low Stock</p>
             <div className="bg-amber-100 p-2 rounded-xl group-hover:bg-amber-200 transition-colors"><ExclamationTriangleIcon className="h-5 w-5 text-amber-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-amber-700">{stats.lowStock}</p>
        </div>

        <div className="bg-red-50/80 backdrop-blur-xl p-6 rounded-2xl shadow-sm border border-red-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-4">
             <p className="text-xs font-bold text-red-600 uppercase tracking-wider">Out of Stock</p>
             <div className="bg-red-100 p-2 rounded-xl group-hover:bg-red-200 transition-colors"><ArchiveBoxXMarkIcon className="h-5 w-5 text-red-600" /></div>
          </div>
          <p className="text-3xl font-extrabold text-red-700">{stats.outOfStock}</p>
        </div>
      </motion.div>

      {/* Search and Filters */}
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
        <div className="p-4 border-b border-secondary-100 bg-secondary-50/50">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by name or category..."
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
                  {/* Category Filter */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Category
                    </label>
                    <select
                      value={filters.category}
                      onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                      className="input-field"
                    >
                      <option value="">All Categories</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {/* Stock Status */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Stock Status
                    </label>
                    <select
                      value={filters.inStock}
                      onChange={(e) => setFilters({ ...filters, inStock: e.target.value })}
                      className="input-field"
                    >
                      <option value="">All Products</option>
                      <option value="true">In Stock Only</option>
                      <option value="false">Out of Stock</option>
                    </select>
                  </div>

                  {/* Sort By */}
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Sort By
                    </label>
                    <select
                      value={filters.sortBy}
                      onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                      className="input-field"
                    >
                      <option value="createdAt">Date Added</option>
                      <option value="name">Name</option>
                      <option value="price">Price</option>
                      <option value="quantity">Stock Quantity</option>
                    </select>
                  </div>
                </div>

                {/* Active Filters */}
                {(filters.category || filters.inStock) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {filters.category && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800">
                        Category: {filters.category}
                        <button
                          onClick={() => setFilters({ ...filters, category: '' })}
                          className="ml-2 hover:text-primary-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </span>
                    )}
                    {filters.inStock && (
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800">
                        {filters.inStock === 'true' ? 'In Stock' : 'Out of Stock'}
                        <button
                          onClick={() => setFilters({ ...filters, inStock: '' })}
                          className="ml-2 hover:text-primary-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

        {/* Table Header Wrapper (only visible on md+) */}
        <div className="hidden md:block overflow-x-auto border-t border-secondary-100">
          <table className="w-full text-left text-sm text-secondary-600">
            <thead className="bg-secondary-50/80 text-secondary-500 font-bold uppercase tracking-wider text-xs border-b border-secondary-100">
              <tr>
                <th className="px-6 py-4 rounded-tl-xl whitespace-nowrap">Product</th>
                <th className="px-6 py-4 cursor-pointer hover:text-secondary-700 whitespace-nowrap transition-colors" onClick={() => handleSort('price')}>
                  <div className="flex items-center">
                    Price
                    <SortIcon field="price" />
                  </div>
                </th>
                <th className="px-6 py-4 cursor-pointer hover:text-secondary-700 whitespace-nowrap transition-colors" onClick={() => handleSort('quantity')}>
                  <div className="flex items-center">
                    Stock
                    <SortIcon field="quantity" />
                  </div>
                </th>
                <th className="px-6 py-4 whitespace-nowrap">Category</th>
                <th className="px-6 py-4 text-right rounded-tr-xl whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-50">
              {/* ProductList items will map into these tr rows (only on desktop. wait, let's keep the existing grid layout for products, it's easier than a pure table for responsiveness) */}
              {/* Actually, I will remove this fake table header entirely or match the grid. */}
            </tbody>
          </table>
        </div>
        {/* We use a grid for the header to match the grid for the rows */}
        <div className="hidden md:grid grid-cols-12 gap-6 p-4 bg-secondary-50/80 border-t border-secondary-100 font-bold text-xs uppercase tracking-wider text-secondary-500">
          <div className="col-span-5 px-2">Product</div>
          <div className="col-span-2 cursor-pointer hover:text-secondary-700 transition-colors px-2 flex items-center" onClick={() => handleSort('price')}>
            Price <SortIcon field="price" />
          </div>
          <div className="col-span-2 cursor-pointer hover:text-secondary-700 transition-colors px-2 flex items-center" onClick={() => handleSort('quantity')}>
            Stock <SortIcon field="quantity" />
          </div>
          <div className="col-span-2 px-2">Category</div>
          <div className="col-span-1 px-2 text-right">Actions</div>
        </div>
      </div>

      {/* Products List */}
      {products.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
        >
          <div className="bg-primary-50 p-6 rounded-full border-4 border-primary-100 mb-6">
            <CubeTransparentIcon className="h-16 w-16 text-primary-500" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900 mb-2">No products found</h3>
          <p className="text-secondary-500 max-w-sm mb-8">
            {searchTerm || filters.category || filters.inStock
              ? "We couldn't find any products matching your filters."
              : "Start building your catalog by adding new products."}
          </p>
          {isShopOwner && !searchTerm && !filters.category && !filters.inStock && (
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
          {products.map((product, index) => (
            <motion.div
              key={product._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 group p-4 sm:p-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Product Info */}
                <div className="md:col-span-5 flex items-start sm:items-center space-x-4">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-secondary-50 flex-shrink-0 border border-secondary-100 shrink-0">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0].url}
                        alt={product.name}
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
                      to={`/products/${product._id}`}
                      className="font-bold text-lg text-secondary-900 group-hover:text-primary-600 transition-colors"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm font-medium text-secondary-500 mt-1">
                      SKU: <span className="text-secondary-600">{product.sku || 'N/A'}</span>
                    </p>
                  </div>
                </div>

                {/* Price */}
                <div className="md:col-span-2 px-2">
                  <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Price</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-primary-600 text-lg">
                      {formatCurrency(product.price)}
                    </span>
                    {product.mrp > product.price && (
                      <span className="text-sm font-medium text-secondary-400 line-through">
                        {formatCurrency(product.mrp)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Stock */}
                <div className="md:col-span-2 px-2">
                  <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Stock</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {product.availableQuantity > 0 ? (
                      <>
                        <span className={`font-bold px-2.5 py-1 rounded-lg text-sm border ${
                          product.availableQuantity <= (product.lowStockThreshold || 5)
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {product.availableQuantity} {product.unit}
                        </span>
                      </>
                    ) : (
                      <span className="font-bold px-2.5 py-1 rounded-lg text-sm bg-red-50 text-red-700 border border-red-200">
                        Out of Stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Category */}
                <div className="md:col-span-2 px-2">
                  <div className="md:hidden text-xs font-bold text-secondary-500 uppercase tracking-wider mb-1">Category</div>
                  <span className="inline-block px-3 py-1 bg-secondary-100 text-secondary-700 text-sm font-semibold rounded-lg truncate max-w-full">
                    {product.category}
                  </span>
                </div>

                {/* Actions */}
                <div className="md:col-span-1 flex justify-end md:justify-end gap-2 px-2 border-t md:border-t-0 border-secondary-100 pt-4 md:pt-0 mt-2 md:mt-0">
                  {!isShopOwner ? (
                    <button
                      onClick={() => addToCart(product, shopId)}
                      disabled={!product.isInStock}
                      className={`p-2.5 rounded-xl transition-colors ${
                        product.isInStock
                          ? 'text-white bg-primary-600 hover:bg-primary-700 shadow-sm shadow-primary-600/20'
                          : 'text-secondary-400 bg-secondary-100 cursor-not-allowed'
                      }`}
                      title={product.isInStock ? 'Add to Cart' : 'Out of Stock'}
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </button>
                  ) : (
                    <>
                      <Link
                        to={`/dashboard/shop/${shopId}/update-inventory/${product._id}`}
                        className="p-2 text-secondary-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors shrink-0 tooltip-trigger"
                        title="Update Inventory"
                      >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4M12 4v16" />
                        </svg>
                      </Link>
                      <Link
                        to={`/dashboard/shop/${shopId}/edit-product/${product._id}`}
                        className="p-2 text-secondary-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors shrink-0"
                        title="Edit Product"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </Link>
                      <button
                        onClick={() => handleDelete(product._id, product.name)}
                        className="p-2 text-secondary-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                        title="Delete Product"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductList;