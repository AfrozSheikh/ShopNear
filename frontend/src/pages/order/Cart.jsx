import React, { useEffect, useState } from 'react';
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
  ClipboardDocumentListIcon,
  BookmarkIcon,
  TruckIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { shopsApi } from '../../api/shops';
import { formatCurrency } from '../../utils/helpers';
import { ORDER_TYPE } from '../../utils/constants';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import ItemVariants from '../../components/order/ItemVariants';
import TrustBadges from '../../components/ui/TrustBadges';
import SmartImage from '../../components/ui/SmartImage';
import toast from 'react-hot-toast';

const SAVED_KEY = 'buyntra:cart-saved-for-later';

const readSaved = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

const writeSaved = (items) => {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
};

const Cart = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, clearCart, addToCart, getCartSavings } = useCart();
  const { requireCustomer } = useCustomerAction();
  const [shop, setShop] = useState(null);
  const [savedItems, setSavedItems] = useState(readSaved);

  useEffect(() => {
    if (!cart.shopId) {
      setShop(null);
      return undefined;
    }
    let cancelled = false;
    shopsApi.getShopById(cart.shopId)
      .then((res) => { if (!cancelled) setShop(res?.data?.shop || null); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [cart.shopId]);

  const handleCheckout = () => {
    if (!requireCustomer('Please login to checkout')) return;
    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }
    navigate('/checkout');
  };

  const handleSaveForLater = (item) => {
    const entry = {
      ...item,
      shopId: cart.shopId,
      shopName: cart.shopName,
      savedAt: Date.now(),
    };
    const next = [entry, ...savedItems.filter((s) => s.lineId !== item.lineId)];
    setSavedItems(next);
    writeSaved(next);
    removeFromCart(item.lineId);
    toast.success('Saved for later');
  };

  const handleMoveToCart = (entry) => {
    const productShape = {
      _id: entry.productId,
      name: entry.name,
      price: entry.price,
      mrp: entry.mrp,
      unit: entry.unit,
      availableQuantity: entry.maxQuantity,
      images: entry.image ? [{ url: entry.image }] : [],
    };
    if (addToCart(productShape, entry.shopId, entry.shopName, entry.quantity || 1) !== false) {
      const next = savedItems.filter((s) => s.lineId !== entry.lineId);
      setSavedItems(next);
      writeSaved(next);
    }
  };

  const handleRemoveSaved = (lineId) => {
    const next = savedItems.filter((s) => s.lineId !== lineId);
    setSavedItems(next);
    writeSaved(next);
  };

  // Empty state (still displays Saved for Later if any!)
  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen py-10 sm:py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-8 sm:p-12 text-center">
            <div className="w-24 h-24 mx-auto mb-5 rounded-full bg-primary-50 flex items-center justify-center">
              <ShoppingCartIcon className="h-12 w-12 text-primary-500" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-secondary-900">Your cart is empty</h1>
            <p className="text-sm text-secondary-500 mt-2 mb-6 max-w-md mx-auto">
              Add items from nearby stores to compare prices, earn savings, and get fast delivery or free store pickup.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/products"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-bold shadow-sm transition-colors"
              >
                <ShoppingBagIcon className="h-5 w-5" />
                Browse Products
              </Link>
              <Link
                to="/shops"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-secondary-300 bg-white text-secondary-800 rounded-xl text-sm font-bold hover:border-primary-300 hover:text-primary-700 transition-colors"
              >
                <BuildingStorefrontIcon className="h-5 w-5" />
                Find Local Shops
              </Link>
            </div>
          </div>

          {savedItems.length > 0 && (
            <section className="mt-6 bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-5">
              <h2 className="text-base font-extrabold text-secondary-900 mb-3 flex items-center gap-2">
                <BookmarkIcon className="h-5 w-5 text-primary-600" />
                Saved for Later ({savedItems.length})
              </h2>
              <div className="divide-y divide-secondary-100">
                {savedItems.map((entry) => (
                  <div key={entry.lineId} className="py-3 flex items-center gap-3">
                    <SmartImage
                      src={resolveImageUrl(entry.image, PLACEHOLDERS.product)}
                      alt={entry.name}
                      fallback={PLACEHOLDERS.product}
                      backdrop={false}
                      className="w-16 h-16 rounded-xl border border-secondary-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link to={`/products/${entry.productId}`} className="text-sm font-bold text-secondary-900 hover:text-primary-700 truncate block">
                        {entry.name}
                      </Link>
                      <p className="text-xs text-secondary-500 truncate">{entry.shopName}</p>
                      <p className="text-sm font-extrabold text-secondary-900 price-tabular mt-0.5">{formatCurrency(entry.price)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveToCart(entry)}
                        className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold"
                      >
                        Move to Cart
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSaved(entry.lineId)}
                        aria-label="Remove saved item"
                        className="p-1.5 text-secondary-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const isListOrder = cart.orderType === ORDER_TYPE.LIST;
  const totalSavings = getCartSavings();
  const mrpTotal = cart.total + totalSavings;
  const freeAbove = Number(shop?.freeDeliveryAbove || shop?.deliveryRates?.freeAbove || 0);
  const freeGap = freeAbove > 0 ? Math.max(0, freeAbove - cart.total) : 0;
  const freePct = freeAbove > 0 ? Math.min(100, Math.round((cart.total / freeAbove) * 100)) : 0;

  return (
    <div className="min-h-screen pb-32 md:pb-12">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b border-secondary-200">
        <div className="flex items-center justify-between px-3 h-14">
          <button type="button" onClick={() => navigate(-1)} className="p-2 -ml-1 rounded-full hover:bg-secondary-100" aria-label="Back">
            <svg className="h-5 w-5 text-secondary-800" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-base font-extrabold text-secondary-900">
            {isListOrder ? 'List Order' : 'My Cart'} ({itemCount})
          </h1>
          <button type="button" onClick={clearCart} className="text-xs font-bold text-red-600 px-2 py-1">
            Clear
          </button>
        </div>
      </div>

      <div className="container-custom pt-4 md:pt-6">
        {/* Desktop Header */}
        <div className="hidden md:flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-secondary-900 flex items-center gap-2.5">
              {isListOrder ? (
                <ClipboardDocumentListIcon className="h-7 w-7 text-primary-600" />
              ) : (
                <ShoppingCartIcon className="h-7 w-7 text-primary-600" />
              )}
              {isListOrder ? 'List Order Cart' : 'Shopping Cart'}
            </h1>
            <p className="text-sm text-secondary-500 mt-0.5 price-tabular">
              {itemCount} item{itemCount !== 1 ? 's' : ''} from <strong className="text-secondary-800">{cart.shopName || 'Local Shop'}</strong>
            </p>
          </div>
          <Link
            to={cart.shopId ? `/shops/${cart.shopId}` : '/products'}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-700 hover:bg-primary-50 px-4 py-2 rounded-xl border border-primary-200 transition-colors"
          >
            Continue shopping at {cart.shopName || 'Store'}
          </Link>
        </div>

        <div className="grid lg:grid-cols-[1fr_360px] gap-5 items-start">
          {/* Left Column: Shop banner, Free Delivery Progress, Items, Saved for Later */}
          <div className="space-y-4">
            {/* List Order Banner */}
            {isListOrder && (
              <div className="flex items-start gap-3 p-4 bg-primary-50 border border-primary-200 rounded-2xl">
                <ClipboardDocumentListIcon className="h-5 w-5 text-primary-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-primary-900 text-sm">Grouped List Order</p>
                  <p className="text-xs text-primary-700 mt-0.5">
                    All {cart.items.length} items will be sent together to <strong>{cart.shopName}</strong> with a single checkout.
                  </p>
                </div>
              </div>
            )}

            {/* Free Delivery Progress Bar */}
            {freeAbove > 0 && shop?.isDeliveryAvailable && (
              <div className="bg-white rounded-2xl border border-secondary-200/80 p-4 shadow-xs">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold mb-2">
                  {freeGap === 0 ? (
                    <>
                      <CheckCircleIcon className="h-5 w-5 text-emerald-600 shrink-0" />
                      <span className="text-emerald-800">You unlocked FREE local delivery from {cart.shopName}!</span>
                    </>
                  ) : (
                    <>
                      <TruckIcon className="h-5 w-5 text-primary-600 shrink-0" />
                      <span className="text-secondary-800">
                        Add <strong className="text-primary-700 price-tabular">{formatCurrency(freeGap)}</strong> more for <strong>FREE delivery</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="h-2 rounded-full bg-secondary-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${freeGap === 0 ? 'bg-emerald-500' : 'bg-primary-600'}`}
                    style={{ width: `${freePct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Shop bar */}
            <div className="bg-white rounded-2xl px-4 py-3 border border-secondary-200/80 shadow-xs flex items-center justify-between">
              <Link
                to={cart.shopId ? `/shops/${cart.shopId}` : '/shops'}
                className="flex items-center gap-3 min-w-0 group"
              >
                <span className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                  <BuildingStorefrontIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-secondary-500">Order from</p>
                  <p className="text-sm font-extrabold text-secondary-900 group-hover:text-primary-700 truncate">
                    {cart.shopName || 'Local Shop'}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-xl transition-colors"
              >
                <TrashIcon className="h-4 w-4" />
                Clear Cart
              </button>
            </div>

            {/* Cart Item Lines */}
            <div className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs divide-y divide-secondary-100 overflow-hidden">
              <AnimatePresence initial={false}>
                {cart.items.map((item) => {
                  const hasDiscount = item.mrp > item.price;
                  const pct = hasDiscount ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
                  const atMax = Boolean(item.maxQuantity && item.quantity >= item.maxQuantity);
                  return (
                    <motion.div
                      key={item.lineId}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-3.5 sm:p-5 flex gap-3 sm:gap-4"
                    >
                      <Link to={`/products/${item.productId}`} className="shrink-0">
                        <SmartImage
                          src={resolveImageUrl(item.image, PLACEHOLDERS.product)}
                          alt={item.name}
                          fallback={PLACEHOLDERS.product}
                          backdrop={false}
                          background="bg-white"
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl border border-secondary-200"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/products/${item.productId}`}
                            className="text-sm sm:text-base font-bold text-secondary-900 hover:text-primary-700 line-clamp-2 leading-snug"
                          >
                            {item.name}
                          </Link>
                          <span className="text-sm sm:text-base font-extrabold text-secondary-900 price-tabular shrink-0">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>

                        <ItemVariants variants={item.variants} className="mt-1" />
                        {item.unit && <p className="text-[11px] text-secondary-500 mt-0.5">{item.unit}</p>}

                        <div className="flex flex-wrap items-baseline gap-1.5 mt-1 price-tabular">
                          <span className="text-xs font-bold text-secondary-700">{formatCurrency(item.price)} each</span>
                          {hasDiscount && (
                            <>
                              <span className="text-[11px] text-secondary-400 line-through">{formatCurrency(item.mrp)}</span>
                              <span className="text-[11px] font-bold text-emerald-700">{pct}% off</span>
                            </>
                          )}
                        </div>

                        {item.maxQuantity && item.maxQuantity <= 5 && (
                          <p className="text-[11px] font-bold text-amber-700 mt-1">
                            Only {item.maxQuantity} available in stock
                          </p>
                        )}

                        <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center rounded-xl border border-secondary-300 bg-secondary-50 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 flex items-center justify-center hover:bg-secondary-200/70 transition-colors"
                            >
                              <MinusIcon className="h-3.5 w-3.5 text-secondary-700" />
                            </button>
                            <span className="min-w-9 h-8 bg-white border-x border-secondary-200 flex items-center justify-center text-xs font-extrabold text-secondary-900 price-tabular">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                              disabled={atMax}
                              aria-label="Increase quantity"
                              className="w-8 h-8 flex items-center justify-center hover:bg-secondary-200/70 disabled:opacity-40 transition-colors"
                            >
                              <PlusIcon className="h-3.5 w-3.5 text-secondary-700" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            {!isListOrder && (
                              <button
                                type="button"
                                onClick={() => handleSaveForLater(item)}
                                className="text-xs font-semibold text-secondary-600 hover:text-primary-700 inline-flex items-center gap-1"
                              >
                                <BookmarkIcon className="h-3.5 w-3.5" />
                                Save for later
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.lineId)}
                              className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-1"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Saved for Later */}
            {savedItems.length > 0 && (
              <section className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 sm:p-5">
                <h2 className="text-sm font-extrabold text-secondary-900 mb-3 flex items-center gap-2">
                  <BookmarkIcon className="h-4 w-4 text-primary-600" />
                  Saved for Later ({savedItems.length})
                </h2>
                <div className="divide-y divide-secondary-100">
                  {savedItems.map((entry) => (
                    <div key={entry.lineId} className="py-3 flex items-center gap-3">
                      <SmartImage
                        src={resolveImageUrl(entry.image, PLACEHOLDERS.product)}
                        alt={entry.name}
                        fallback={PLACEHOLDERS.product}
                        backdrop={false}
                        className="w-14 h-14 rounded-xl border border-secondary-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link to={`/products/${entry.productId}`} className="text-xs sm:text-sm font-bold text-secondary-900 hover:text-primary-700 truncate block">
                          {entry.name}
                        </Link>
                        <p className="text-[11px] text-secondary-500 truncate">{entry.shopName}</p>
                        <p className="text-xs font-extrabold text-secondary-900 price-tabular">{formatCurrency(entry.price)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveToCart(entry)}
                          className="px-3 py-1.5 rounded-lg bg-primary-50 text-primary-700 border border-primary-200 text-xs font-bold hover:bg-primary-100"
                        >
                          Move to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(entry.lineId)}
                          aria-label="Remove saved item"
                          className="p-1.5 text-secondary-400 hover:text-red-600 rounded-lg"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Flipkart-style Price Details Card */}
          <aside className="hidden lg:block sticky sticky-below-header-gap space-y-4">
            <div className="bg-white rounded-2xl border border-secondary-200 shadow-xs p-5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-secondary-500 pb-3 border-b border-secondary-100">
                Price Details
              </h2>

              <div className="space-y-3 py-4 text-sm price-tabular">
                <div className="flex justify-between">
                  <span className="text-secondary-600">Price ({itemCount} item{itemCount === 1 ? '' : 's'})</span>
                  <span className="font-semibold text-secondary-900">{formatCurrency(mrpTotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Discount</span>
                    <span>− {formatCurrency(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-secondary-600">Delivery charges</span>
                  <span className="text-xs text-secondary-500">
                    {freeAbove > 0 && freeGap === 0 ? (
                      <strong className="text-emerald-700 text-sm">FREE</strong>
                    ) : (
                      'At checkout'
                    )}
                  </span>
                </div>
                <div className="pt-3 border-t border-dashed border-secondary-200 flex justify-between items-baseline">
                  <span className="font-extrabold text-secondary-900 text-base">Items Total</span>
                  <span className="text-2xl font-black text-secondary-900">{formatCurrency(cart.total)}</span>
                </div>
              </div>

              {totalSavings > 0 && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 text-center price-tabular">
                  You will save {formatCurrency(totalSavings)} on this order!
                </div>
              )}

              <button
                type="button"
                onClick={handleCheckout}
                className="w-full h-12 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <span>Proceed to Checkout</span>
                <ArrowRightIcon className="h-4.5 w-4.5" />
              </button>

              <div className="mt-4 pt-4 border-t border-secondary-100">
                <TrustBadges compact />
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Checkout Footer */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-secondary-200 px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)]">
        <div className="flex items-center justify-between gap-3">
          <div className="price-tabular">
            <p className="text-xl font-black text-secondary-900 leading-tight">{formatCurrency(cart.total)}</p>
            {totalSavings > 0 ? (
              <p className="text-[11px] font-bold text-emerald-700">You save {formatCurrency(totalSavings)}</p>
            ) : (
              <p className="text-[11px] text-secondary-500">Delivery at checkout</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleCheckout}
            className="px-6 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-extrabold text-sm shadow-sm inline-flex items-center gap-1.5"
          >
            <span>Checkout</span>
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
