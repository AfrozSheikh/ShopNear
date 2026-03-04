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
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="card">
                  <div className="h-48 bg-secondary-200"></div>
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-secondary-200 rounded w-3/4"></div>
                    <div className="h-4 bg-secondary-200 rounded w-1/2"></div>
                    <div className="h-4 bg-secondary-200 rounded w-2/3"></div>
                  </div>
                </div>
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
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {shop ? shop.name : 'Products'}
              </h1>
              <p className="text-secondary-600">
                Manage your product catalog and inventory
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

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Total Products</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-4 bg-green-50 border-green-100"
            >
              <p className="text-sm text-green-600 mb-1">In Stock</p>
              <p className="text-2xl font-bold text-green-700">{stats.inStock}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-4 bg-yellow-50 border-yellow-100"
            >
              <p className="text-sm text-yellow-600 mb-1">Low Stock</p>
              <p className="text-2xl font-bold text-yellow-700">{stats.lowStock}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-4 bg-red-50 border-red-100"
            >
              <p className="text-sm text-red-600 mb-1">Out of Stock</p>
              <p className="text-2xl font-bold text-red-700">{stats.outOfStock}</p>
            </motion.div>
          </div>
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
                  placeholder="Search products by name or category..."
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

          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-secondary-50 font-medium text-sm text-secondary-600">
            <div className="col-span-5">Product</div>
            <div className="col-span-2 cursor-pointer" onClick={() => handleSort('price')}>
              <div className="flex items-center">
                Price
                <SortIcon field="price" />
              </div>
            </div>
            <div className="col-span-2 cursor-pointer" onClick={() => handleSort('quantity')}>
              <div className="flex items-center">
                Stock
                <SortIcon field="quantity" />
              </div>
            </div>
            <div className="col-span-2">Category</div>
            <div className="col-span-1">Actions</div>
          </div>
        </div>

        {/* Products List */}
        {products.length === 0 ? (
          <div className="card p-12 text-center">
            <img
              src="/images/no-products.svg"
              alt="No products"
              className="w-32 h-32 mx-auto mb-4 opacity-50"
            />
            <h3 className="text-xl font-semibold mb-2">No products found</h3>
            <p className="text-secondary-600 mb-6">
              {searchTerm || filters.category || filters.inStock
                ? 'Try adjusting your filters'
                : 'Start adding products to your catalog'}
            </p>
            {isShopOwner && !searchTerm && !filters.category && !filters.inStock && (
              <Link
                to={`/shop/${shopId}/create-product`}
                className="btn-primary inline-flex items-center"
              >
                <PlusIcon className="h-5 w-5 mr-2" />
                Add Your First Product
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {products.map((product, index) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="card p-4 hover:shadow-md transition-shadow"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Product Info */}
                  <div className="md:col-span-5 flex items-center space-x-4">
                    <img
                      src={product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded-lg"
                    />
                    <div>
                      <Link
                        to={`/products/${product._id}`}
                        className="font-semibold hover:text-primary-600"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm text-secondary-600">
                        SKU: {product.sku || 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="md:col-span-2">
                    <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Price:</div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-primary-600">
                        {formatCurrency(product.price)}
                      </span>
                      {product.mrp > product.price && (
                        <span className="text-sm text-secondary-400 line-through">
                          {formatCurrency(product.mrp)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stock */}
                  <div className="md:col-span-2">
                    <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Stock:</div>
                    <div className="flex items-center">
                      {product.availableQuantity > 0 ? (
                        <>
                          <span className={`font-semibold ${
                            product.availableQuantity <= (product.lowStockThreshold || 5)
                              ? 'text-yellow-600'
                              : 'text-green-600'
                          }`}>
                            {product.availableQuantity} {product.unit}
                          </span>
                          {product.availableQuantity <= (product.lowStockThreshold || 5) && (
                            <span className="ml-2 badge-warning">Low Stock</span>
                          )}
                        </>
                      ) : (
                        <span className="text-red-600 font-semibold">Out of Stock</span>
                      )}
                    </div>
                  </div>

                  {/* Category */}
                  <div className="md:col-span-2">
                    <div className="md:hidden text-sm font-medium text-secondary-600 mb-1">Category:</div>
                    <span className="badge-primary">{product.category}</span>
                  </div>

                  {/* Actions */}
                  <div className="md:col-span-1 flex justify-end space-x-2">
                    {!isShopOwner ? (
                      <button
                        onClick={() => addToCart(product, shopId)}
                        disabled={!product.isInStock}
                        className={`p-2 rounded-lg transition-colors ${
                          product.isInStock
                            ? 'text-primary-600 hover:bg-primary-50'
                            : 'text-secondary-400 cursor-not-allowed'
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
                          to={`/shop/${shopId}/update-inventory/${product._id}`}
                          className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="Update Inventory"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4M12 4v16" />
                          </svg>
                        </Link>
                        <Link
                          to={`/shop/${shopId}/edit-product/${product._id}`}
                          className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="Edit Product"
                        >
                          <PencilIcon className="h-5 w-5" />
                        </Link>
                        <button
                          onClick={() => handleDelete(product._id, product.name)}
                          className="p-2 text-secondary-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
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
    </div>
  );
};

export default ProductList;