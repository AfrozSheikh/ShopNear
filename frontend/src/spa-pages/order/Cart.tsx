// @ts-nocheck
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCartIcon,
  TrashIcon,
  PlusIcon,
  MinusIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  TagIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { formatCurrency } from '../../utils/helpers';
import { ORDER_TYPE } from '../../utils/constants';
import ItemVariants from '../../components/order/ItemVariants';
import toast from 'react-hot-toast';
import SmartImage from '../../components/ui/SmartImage';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")?.replace('/api/v1', '') || 'http://localhost:3000';

const getImgUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const Cart = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, clearCart } = useCart();
  const { requireCustomer } = useCustomerAction();

  const handleCheckout = () => {
    if (!requireCustomer('Please login to checkout')) return;
    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    navigate('/checkout');
  };

  // Keyed by cart line: the same product with different options is a separate line.
  const handleQuantityChange = (lineId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(lineId);
    } else {
      updateQuantity(lineId, newQuantity);
    }
  };

  // ── Empty state ────────────────────────────────────────────────
  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center py-10 sm:py-16">
        <div className="text-center max-w-md mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-28 h-28 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary-100 to-primary-100 flex items-center justify-center"
          >
            <ShoppingCartIcon className="h-14 w-14 text-primary-400" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-2xl sm:text-3xl font-extrabold text-secondary-900 mb-3"
          >
            Your cart is empty
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-secondary-500 mb-5 sm:mb-8"
          >
            Looks like you haven't added anything yet. Start exploring local shops!
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-2xl font-bold hover:shadow-lg hover:shadow-primary-500/30 transition-all"
            >
              <ShoppingBagIcon className="h-5 w-5" />
              Browse Products
            </Link>
            <Link
              to="/shops"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 border-2 border-secondary-200 text-secondary-700 rounded-2xl font-bold hover:border-primary-300 hover:text-primary-600 transition-all"
            >
              <BuildingStorefrontIcon className="h-5 w-5" />
              Find Shops
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const isListOrder = cart.orderType === ORDER_TYPE.LIST;

  return (
    <>
    {/* ═══════════════════════════════════════════════════════════
        MOBILE CART — clean layout
        ═══════════════════════════════════════════════════════════ */}
    <div className="md:hidden bg-secondary-50 min-h-screen pb-32">
      {/* Header */}
      <div className="bg-white sticky top-0 z-30 border-b border-secondary-100">
        <div className="flex items-center justify-between px-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-full hover:bg-secondary-100">
            <svg className="h-6 w-6 text-secondary-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h1 className="text-base font-extrabold text-secondary-900">
            {isListOrder ? 'List Order' : 'My Cart'} ({cart.items.length})
          </h1>
          <button
            onClick={clearCart}
            className="text-xs font-bold text-primary-500"
          >
            Edit
          </button>
        </div>
      </div>

      {/* Items */}
      <div className="px-3 pt-3 space-y-3">
        {cart.items.map((item) => (
          <div key={item.lineId} className="bg-white rounded-2xl p-3 shadow-sm border border-secondary-100">
            <div className="flex gap-3">
              <Link to={`/products/${item.productId}`} className="flex-shrink-0">
                <SmartImage
                  src={getImgUrl(item.image) || `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" fill="#f1f5f9"><rect width="100" height="100"/></svg>')}`}
                  alt={item.name}
                  className="w-20 h-20 rounded-xl"
                  background="bg-secondary-50"
                  backdrop={false}
                />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col">
                <Link
                  to={`/products/${item.productId}`}
                  className="text-sm font-extrabold text-secondary-900 line-clamp-2"
                >
                  {item.name}
                </Link>
                <ItemVariants variants={item.variants} className="mt-1" />
                {item.unit && (
                  <p className="text-[11px] text-secondary-500 mt-0.5">{item.unit}</p>
                )}
                <p className="text-[11px] text-secondary-500 truncate">{cart.shopName || 'Local shop'}</p>
                <div className="mt-auto flex items-center justify-between pt-1.5">
                  <span className="text-sm font-extrabold text-primary-600">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => removeFromCart(item.lineId)}
                      className="p-1 text-secondary-400 hover:text-red-500"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                    <div className="flex items-center bg-secondary-100 rounded-full">
                      <button
                        onClick={() => handleQuantityChange(item.lineId,item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-full text-secondary-700"
                      >
                        <MinusIcon className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2 text-xs font-bold text-secondary-900 min-w-[24px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleQuantityChange(item.lineId,item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-full bg-primary-500 text-white"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Total card + sticky checkout */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-secondary-200 shadow-[0_-4px_25px_-4px_rgba(0,0,0,0.12)] px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-semibold text-secondary-500 uppercase tracking-wider">Total Amount</p>
            <p className="text-2xl font-extrabold text-secondary-900 leading-tight">{formatCurrency(cart.total)}</p>
          </div>
          {cart.items.reduce((s, i) => s + (i.mrp ? (i.mrp - i.price) * i.quantity : 0), 0) > 0 && (
            <div className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-right">
              <p className="text-xs font-bold text-emerald-700">
                You Save {formatCurrency(cart.items.reduce((s, i) => s + (i.mrp ? (i.mrp - i.price) * i.quantity : 0), 0))}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={handleCheckout}
          className="w-full py-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-extrabold text-base shadow-lg shadow-primary-600/30 flex items-center justify-center gap-2 transition-all"
        >
          <span>Proceed to Checkout</span>
          <ArrowRightIcon className="h-5 w-5" />
        </button>
      </div>
    </div>

    <div className="hidden md:block min-h-screen bg-secondary-50 py-8">
      <div className="container-custom">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900 flex items-center gap-3">
              {isListOrder ? (
                <ClipboardDocumentListIcon className="h-8 w-8 text-primary-600" />
              ) : (
                <ShoppingCartIcon className="h-8 w-8 text-primary-600" />
              )}
              {isListOrder ? 'List Order' : 'Shopping Cart'}
            </h1>
            <p className="text-secondary-500 text-sm mt-1">
              {itemCount} item{itemCount !== 1 ? 's' : ''} • {cart.shopName || 'Your Cart'}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm font-bold text-primary-600 hover:text-primary-700 bg-primary-50 hover:bg-primary-100 px-4 py-2.5 rounded-xl transition-all"
          >
            <ArrowRightIcon className="h-4 w-4 rotate-180" />
            Continue Shopping
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-3 sm:gap-6">
          {/* Cart items */}
          <div className="lg:col-span-2">
            {/* List Order Banner */}
            {isListOrder && (
              <div className="mb-4 flex items-start gap-3 p-4 bg-gradient-to-r from-primary-50 to-primary-50 border-2 border-primary-200 rounded-2xl">
                <span className="flex-shrink-0 w-8 h-8 rounded-xl bg-primary-100 flex items-center justify-center"><svg className="h-5 w-5 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg></span>
                <div className="flex-1">
                  <p className="font-bold text-primary-800 text-sm">List Order</p>
                  <p className="text-xs text-primary-600 mt-0.5">
                    All {cart.items.length} item{cart.items.length > 1 ? 's' : ''} below are part of a single grouped order from{' '}
                    <span className="font-semibold">{cart.shopName || 'this shop'}</span>.
                    Payment is made once for the entire list.
                  </p>
                </div>
              </div>
            )}

            {/* Shop info bar */}
            <div className="bg-white rounded-2xl px-5 py-4 mb-4 shadow-sm border border-secondary-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center">
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <p className="text-xs text-secondary-400 font-medium">Shopping from</p>
                  <p className="font-bold text-secondary-900">{cart.shopName || 'Local Shop'}</p>
                </div>
              </div>
              <button
                onClick={clearCart}
                className="flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 font-medium transition-colors px-3 py-1.5 rounded-xl hover:bg-red-50"
              >
                <TrashIcon className="h-4 w-4" />
                Clear Cart
              </button>
            </div>

            {/* Items */}
            <div className="bg-white rounded-2xl shadow-sm border border-secondary-100 overflow-hidden divide-y divide-secondary-50">
              <AnimatePresence>
                {cart.items.map((item) => (
                  <motion.div
                    key={item.lineId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10, height: 0 }}
                    className="p-4"
                  >
                    <div className="flex items-center gap-4">
                      {/* Image */}
                      <Link to={`/products/${item.productId}`} className="flex-shrink-0">
                        <SmartImage
                          src={getImgUrl(item.image) || `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" fill="#f1f5f9"><rect width="100" height="100"/></svg>')}`}
                          alt={item.name}
                          className="w-20 h-20 rounded-xl border border-secondary-100"
                          backdrop={false}
                        />
                      </Link>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <Link
                          to={`/products/${item.productId}`}
                          className="font-bold text-secondary-900 hover:text-primary-600 transition-colors block truncate"
                        >
                          {item.name}
                        </Link>
                        <ItemVariants variants={item.variants} className="mt-1" />
                        {item.unit && (
                          <p className="text-xs text-secondary-400 mt-0.5">{item.unit}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-primary-600 font-bold">{formatCurrency(item.price)}</span>
                          <span className="text-secondary-300 text-sm">×</span>
                          <span className="text-secondary-500 text-sm">{item.quantity}</span>
                          <span className="text-secondary-300 text-sm">=</span>
                          <span className="font-bold text-secondary-800">{formatCurrency(item.price * item.quantity)}</span>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex flex-col items-end gap-2 flex-shrink-0">
                        <button
                          onClick={() => removeFromCart(item.lineId)}
                          className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                        <div className="flex items-center bg-secondary-50 rounded-xl border border-secondary-200 overflow-hidden">
                          <button
                            onClick={() => handleQuantityChange(item.lineId,item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="p-2 hover:bg-secondary-100 disabled:opacity-40 transition-colors"
                          >
                            <MinusIcon className="h-3.5 w-3.5 text-secondary-600" />
                          </button>
                          <span className="px-3 py-1.5 font-bold text-secondary-900 text-sm border-x border-secondary-200 min-w-[36px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQuantityChange(item.lineId,item.quantity + 1)}
                            className="p-2 hover:bg-secondary-100 transition-colors"
                          >
                            <PlusIcon className="h-3.5 w-3.5 text-secondary-600" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <Link
              to="/products"
              className="mt-4 inline-flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-semibold"
            >
              <ArrowRightIcon className="h-4 w-4 rotate-180" />
              Continue Shopping
            </Link>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-secondary-100 p-4 sm:p-6 sticky top-24">
              <h2 className="text-lg font-extrabold text-secondary-900 mb-5 flex items-center gap-2">
                <TagIcon className="h-5 w-5 text-primary-600" />
                Order Summary
              </h2>

              <div className="space-y-3 mb-5">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Subtotal ({itemCount} items)</span>
                  <span className="font-semibold text-secondary-900">{formatCurrency(cart.total)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Delivery</span>
                  <span className="text-secondary-400 text-xs">Calculated at checkout</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Taxes</span>
                  <span className="text-emerald-600 text-xs font-medium">Included</span>
                </div>
                <div className="border-t border-secondary-100 pt-4 mt-2">
                  <div className="flex justify-between">
                    <span className="font-bold text-secondary-900">Total</span>
                    <span className="text-2xl font-extrabold text-primary-600">{formatCurrency(cart.total)}</span>
                  </div>
                </div>
              </div>

              <motion.button
                onClick={handleCheckout}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-4 rounded-2xl font-bold text-white text-lg bg-gradient-to-r from-primary-600 to-primary-600 shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 transition-all duration-300 flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRightIcon className="h-5 w-5" />
              </motion.button>

              {/* Payment badges */}
              <div className="mt-5 pt-5 border-t border-secondary-100">
                <p className="text-xs text-secondary-400 mb-3 text-center">Safe payments via</p>
                <div className="flex justify-center gap-2">
                  {['UPI', 'Cards', 'COD'].map((method) => (
                    <span
                      key={method}
                      className="px-2.5 py-1 rounded-lg bg-secondary-50 border border-secondary-200 text-xs font-bold text-secondary-500"
                    >
                      {method}
                    </span>
                  ))}
                  <span className="px-2.5 py-1 rounded-lg bg-secondary-50 border border-secondary-200 text-xs font-bold text-primary-500">
                    Razorpay
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default Cart;

