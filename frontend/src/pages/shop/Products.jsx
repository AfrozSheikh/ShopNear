import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  PencilIcon,
  ListBulletIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
  CurrencyRupeeIcon,
  CubeTransparentIcon,
  ArrowRightIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { getProductImage, handleImageError, PLACEHOLDERS } from '../../utils/imageUrl';

/**
 * Listings a shop already owns.
 *
 * Product identity (name, images, category) is owned by the admin master
 * catalog, so this page deliberately does not create or rename anything. What a
 * shop owner still controls is the commercial side of their own listing —
 * price, MRP, unit, pack size — plus the ability to remove it outright. The
 * backend enforces the same split; anything else sent in an update is dropped.
 */

const EDITABLE_HINT =
  'Names, images and categories come from the master catalog and are managed by admin.';

function ShopProducts() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!shopId) {
      navigate('/dashboard/my-shops');
    }
  }, [shopId, navigate]);

  const { data, isLoading } = useQuery({
    queryKey: ['shop-products', shopId],
    queryFn: async () => {
      const response = await api.get(`/products/shop/${shopId}`, {
        params: { limit: 100 },
      });
      // The API wraps payloads as { status, data: { products, pagination } }.
      return response.data?.data ?? {};
    },
    enabled: !!shopId,
  });

  const products = data?.products ?? [];

  const deleteMutation = useMutation({
    mutationFn: (productId) => api.delete(`/products/${productId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-products', shopId] });
      toast.success('Product removed from your shop');
      setDeletingProduct(null);
    },
    onError: (error) => {
      // The API refuses to delete anything attached to a live order.
      toast.error(
        error.response?.data?.message || 'Could not remove this product'
      );
      setDeletingProduct(null);
    },
  });

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) =>
      (p.name || '').toLowerCase().includes(normalizedSearch) ||
      (p.category || '').toLowerCase().includes(normalizedSearch)
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-white/20 rounded-xl w-1/3 mb-10" />
            <div className="flex justify-between items-center mb-6">
              <div className="h-12 w-64 bg-white/50 rounded-xl" />
              <div className="h-12 w-32 bg-primary-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-72 bg-white rounded-3xl border border-secondary-100 shadow-sm"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      {/* Hero */}
      <div className="hero-gradient relative border-b border-white/10 pb-28 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-[20%] w-72 h-72 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] right-[10%] w-64 h-64 bg-primary-500/20 rounded-full blur-3xl animate-float-slow" />
        </div>

        <div className="relative z-10 px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/95 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
              <CubeTransparentIcon className="h-4 w-4 text-primary-300" />
              <span>My Listings</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">
              Products in your shop
            </h1>
            <p className="text-white/80 text-sm max-w-xl font-medium mb-8">
              Adjust pricing or remove a listing. {EDITABLE_HINT}
            </p>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-16 relative z-20 space-y-8">
        {/* Search + add */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-lg border border-white/40"
        >
          <div className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
            </div>
            <input
              type="text"
              placeholder="Search by name or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-3 border-secondary-200 rounded-xl leading-5 bg-secondary-50 placeholder-secondary-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors sm:text-sm font-bold shadow-inner"
            />
          </div>
          <Link
            to={`/dashboard/shop/${shopId}/add-inventory`}
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-extrabold rounded-xl text-white bg-gradient-to-r from-primary-600 to-primary-600 hover:from-primary-500 hover:to-primary-500 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
          >
            Add from catalog
            <ArrowRightIcon className="ml-2 h-5 w-5" />
          </Link>
        </motion.div>

        {filteredProducts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-24 bg-white rounded-3xl border border-secondary-200 shadow-sm"
          >
            <div className="w-24 h-24 mx-auto bg-primary-50 rounded-full border border-primary-100 flex items-center justify-center mb-6 shadow-inner">
              <CubeTransparentIcon className="h-12 w-12 text-primary-400" />
            </div>
            <h3 className="mt-2 text-xl font-extrabold text-secondary-900">
              {products.length === 0 ? 'No listings yet' : 'Nothing matches that search'}
            </h3>
            <p className="mt-2 text-sm text-secondary-500 font-medium max-w-md mx-auto">
              {products.length === 0
                ? 'Pick products from the master catalog to start selling them in this shop.'
                : 'Try a different product name or category.'}
            </p>
            {products.length === 0 && (
              <Link
                to={`/dashboard/shop/${shopId}/add-inventory`}
                className="mt-8 inline-flex items-center px-6 py-3 text-sm font-extrabold rounded-xl text-white bg-primary-600 hover:bg-primary-700 transition-colors"
              >
                Browse catalog
                <ArrowRightIcon className="ml-2 h-5 w-5" />
              </Link>
            )}
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredProducts.map((product, index) => (
              <motion.div
                key={product._id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: Math.min(index * 0.05, 0.4) }}
                className="bg-white rounded-[2rem] border border-secondary-200 shadow-sm overflow-hidden hover:shadow-xl hover:border-primary-300 transition-all duration-300 group flex flex-col"
              >
                <div className="aspect-[4/3] bg-secondary-100 relative overflow-hidden flex-shrink-0">
                  <img
                    src={getProductImage(product)}
                    alt={product.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    onError={handleImageError(PLACEHOLDERS.product)}
                  />
                  {product.category && (
                    <div className="absolute top-3 left-3 px-2 py-1 bg-white/90 backdrop-blur border border-white/50 rounded-lg text-[10px] font-black text-secondary-900 uppercase tracking-widest shadow-sm">
                      {product.category}
                    </div>
                  )}

                  <div className="absolute inset-0 bg-primary-900/40 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-[2px]">
                    <button
                      onClick={() => setEditingProduct(product)}
                      title="Edit pricing"
                      aria-label={`Edit pricing for ${product.name}`}
                      className="w-10 h-10 bg-white text-primary-600 rounded-full flex items-center justify-center hover:bg-primary-50 transition-colors shadow-lg hover:scale-110"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <Link
                      to={`/dashboard/shop/${shopId}/inventory/${product._id}`}
                      title="Edit specifications"
                      aria-label={`Edit specifications for ${product.name}`}
                      className="w-10 h-10 bg-white text-secondary-700 rounded-full flex items-center justify-center hover:bg-secondary-50 transition-colors shadow-lg hover:scale-110"
                    >
                      <ListBulletIcon className="h-5 w-5" />
                    </Link>
                    <button
                      onClick={() => setDeletingProduct(product)}
                      title="Remove from shop"
                      aria-label={`Remove ${product.name} from shop`}
                      className="w-10 h-10 bg-white text-red-600 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors shadow-lg hover:scale-110"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <h3 className="text-base font-extrabold text-secondary-900 mb-1 leading-tight line-clamp-2">
                    {product.name}
                  </h3>

                  <div className="mt-4 pt-4 border-t border-secondary-100 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mb-0.5">
                        Price
                      </p>
                      <p className="text-lg font-black text-primary-700">
                        ₹{product.price}
                      </p>
                      {product.mrp > product.price && (
                        <p className="text-[11px] text-secondary-400 line-through">
                          ₹{product.mrp}
                        </p>
                      )}
                    </div>
                    <StockBadge product={product} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {editingProduct && (
          <EditPricingModal
            product={editingProduct}
            shopId={shopId}
            onClose={() => setEditingProduct(null)}
          />
        )}
        {deletingProduct && (
          <DeleteConfirmModal
            product={deletingProduct}
            isDeleting={deleteMutation.isPending}
            onCancel={() => setDeletingProduct(null)}
            onConfirm={() => deleteMutation.mutate(deletingProduct._id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* Stock can arrive as `stock` or nested under the inventory projection. */
function StockBadge({ product }) {
  const stock = product.stock ?? product.inventory?.quantity ?? null;
  if (stock === null) return null;

  const tone =
    stock > 10
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : stock > 0
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-red-50 text-red-700 border-red-200';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-widest border ${tone}`}
    >
      {stock > 0 ? `${stock} left` : 'Out of stock'}
    </span>
  );
}

function EditPricingModal({ product, shopId, onClose }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    price: product.price ?? '',
    mrp: product.mrp ?? '',
    unit: product.unit ?? '',
    quantity: product.quantity ?? '',
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => api.patch(`/products/${product._id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-products', shopId] });
      toast.success('Pricing updated');
      onClose();
    },
    onError: (error) =>
      toast.error(error.response?.data?.message || 'Could not update pricing'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    const price = Number(form.price);
    const mrp = form.mrp === '' ? null : Number(form.mrp);

    if (!Number.isFinite(price) || price < 0) {
      return toast.error('Enter a valid price');
    }
    if (mrp !== null && mrp < price) {
      return toast.error('MRP cannot be lower than the selling price');
    }

    saveMutation.mutate({
      price,
      ...(mrp !== null ? { mrp } : {}),
      ...(form.unit ? { unit: form.unit } : {}),
      ...(form.quantity !== '' ? { quantity: Number(form.quantity) } : {}),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative z-10 border border-secondary-200"
      >
        <div className="px-6 py-5 border-b border-secondary-200 flex justify-between items-start gap-4">
          <div className="min-w-0">
            <h3 className="text-xl font-black text-secondary-900 truncate">
              {product.name}
            </h3>
            <p className="text-xs font-bold text-secondary-500 mt-1">
              Edit pricing
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-secondary-400 hover:bg-secondary-100 hover:text-secondary-900 p-2 rounded-full transition-colors border border-secondary-200 flex-shrink-0"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex items-start gap-3 p-3 bg-secondary-50 border border-secondary-200 rounded-xl">
            <img
              src={getProductImage(product)}
              alt=""
              className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-secondary-200"
              onError={handleImageError(PLACEHOLDERS.product)}
            />
            <p className="text-xs text-secondary-600 font-medium leading-relaxed">
              {EDITABLE_HINT}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="price"
                className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1"
              >
                Selling price (₹) *
              </label>
              <input
                id="price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="mrp"
                className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1"
              >
                MRP (₹)
              </label>
              <input
                id="mrp"
                type="number"
                min="0"
                step="0.01"
                value={form.mrp}
                onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="unit"
                className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1"
              >
                Unit
              </label>
              <input
                id="unit"
                type="text"
                placeholder="kg, piece, packet"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold"
              />
            </div>
            <div>
              <label
                htmlFor="quantity"
                className="block text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1"
              >
                Pack size
              </label>
              <input
                id="quantity"
                type="number"
                min="0"
                step="0.01"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="input-field bg-secondary-50 border-secondary-200 focus:bg-white text-secondary-900 font-bold"
              />
            </div>
          </div>

          <div className="flex justify-end items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-bold text-secondary-600 hover:bg-secondary-50 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="px-7 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-extrabold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function DeleteConfirmModal({ product, isDeleting, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm"
        onClick={onCancel}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-3xl w-full max-w-md p-7 shadow-2xl relative z-10 border border-secondary-200"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
          <ExclamationTriangleIcon className="h-7 w-7 text-red-600" />
        </div>

        <h3 className="text-xl font-extrabold text-secondary-900 text-center mb-2">
          Remove this product?
        </h3>
        <p className="text-sm text-secondary-600 text-center mb-6 leading-relaxed">
          <strong className="text-secondary-800">{product.name}</strong> will stop
          showing to customers. Past orders that include it are not affected.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 text-sm font-bold text-secondary-700 bg-secondary-100 hover:bg-secondary-200 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 text-sm font-extrabold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50"
          >
            {isDeleting ? 'Removing...' : 'Remove'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default ShopProducts;
