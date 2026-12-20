import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ORDER_TYPE } from '../utils/constants';
import { isDemoItem, showDemoNotice } from '../demo/demoNotice';
import {
  cartLineId,
  findSelectedCombination,
  hasProductOptions,
  missingOptionLabels,
  selectionToVariants,
} from '../utils/productOptions';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const CartContext = createContext();

const EMPTY_CART = { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

// Carts saved before options existed have no lineId; one per product was the rule then.
const withLineIds = (items = []) =>
  items.map((item) => (item.lineId ? item : { ...item, lineId: cartLineId(item.productId, item.variants) }));

const calculateTotal = (items) =>
  items.reduce((sum, item) => sum + item.price * item.quantity, 0);

const buildCartItem = (product, quantity, selection = {}) => {
  const variants = selectionToVariants(product, selection);
  const lineId = cartLineId(product._id, variants);
  const combination = findSelectedCombination(product, selection);
  const combinationPrice = combination?.price;
  const unitPrice = combinationPrice ?? product.price;
  const maxQty = combination?.availableQuantity ?? product.availableQuantity ?? null;
  return {
    lineId,
    productId: product._id,
    name: product.name,
    price: unitPrice,
    mrp: Math.max(product.mrp || 0, unitPrice),
    quantity,
    maxQuantity: maxQty > 0 ? maxQty : null,
    image: product.images?.[0]?.url || product.image,
    unit: product.unit,
    variants,
  };
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('cart'));
      if (!parsed || !Array.isArray(parsed.items) || isDemoItem(parsed.shopId)) return EMPTY_CART;
      return { ...parsed, items: withLineIds(parsed.items) };
    } catch {
      return EMPTY_CART;
    }
  });

  // Pending cart replacement request when switching shops or replacing a list order
  const [pendingSwitch, setPendingSwitch] = useState(null);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = useCallback((product, shopId, shopName = null, quantity = 1, selection = {}) => {
    if (isDemoItem(product) || isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }

    const missing = missingOptionLabels(product, selection);
    if (missing.length) {
      toast.error(`Please choose ${missing.join(', ')} first`);
      return false;
    }

    const resolvedShopName = shopName || product.shop?.name || product.shopDetails?.name || product.shopName || 'another shop';

    // Replace-cart prompt instead of dead-end toast when switching shops
    if (cart.shopId && cart.shopId !== shopId) {
      setPendingSwitch({
        reason: 'shop',
        existingShopName: cart.shopName || 'your current shop',
        newShopName: resolvedShopName,
        product,
        shopId,
        quantity,
        selection,
      });
      return false;
    }

    if (cart.orderType === ORDER_TYPE.LIST) {
      setPendingSwitch({
        reason: 'list',
        existingShopName: cart.shopName || 'your list order',
        newShopName: resolvedShopName,
        product,
        shopId,
        quantity,
        selection,
      });
      return false;
    }

    const newItem = buildCartItem(product, quantity, selection);
    const existingItem = cart.items.find((item) => item.lineId === newItem.lineId);

    setCart((prev) => {
      const existing = prev.items.find((item) => item.lineId === newItem.lineId);
      if (existing) {
        const nextQty = newItem.maxQuantity
          ? Math.min(existing.quantity + quantity, newItem.maxQuantity)
          : existing.quantity + quantity;
        const updatedItems = prev.items.map((item) =>
          item.lineId === newItem.lineId
            ? { ...item, quantity: nextQty, maxQuantity: newItem.maxQuantity ?? item.maxQuantity }
            : item
        );
        return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
      }
      const newItems = [...prev.items, newItem];
      return {
        items: newItems,
        shopId,
        shopName: resolvedShopName || prev.shopName,
        orderType: ORDER_TYPE.SINGLE,
        total: calculateTotal(newItems),
      };
    });

    toast.success(existingItem ? 'Cart updated!' : 'Added to cart!');
    return true;
  }, [cart]);

  const confirmShopSwitch = useCallback(() => {
    if (!pendingSwitch) return;
    const { product, shopId, newShopName, quantity, selection } = pendingSwitch;
    const newItem = buildCartItem(product, quantity, selection);
    setCart({
      items: [newItem],
      shopId,
      shopName: newShopName,
      orderType: ORDER_TYPE.SINGLE,
      total: calculateTotal([newItem]),
    });
    setPendingSwitch(null);
    toast.success(`Cart updated with item from ${newShopName}`);
  }, [pendingSwitch]);

  const cancelShopSwitch = useCallback(() => setPendingSwitch(null), []);

  const addListToCart = (shopId, shopName, selectedItems) => {
    if (isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }

    if (!selectedItems || selectedItems.length === 0) {
      toast.error('Please select at least one item');
      return false;
    }

    const needingOptions = selectedItems.filter(({ product }) => hasProductOptions(product));
    if (needingOptions.length) {
      toast.error(`${needingOptions.map(({ product }) => product.name).join(', ')} need options chosen — add from the product page`);
      return false;
    }

    const items = selectedItems.map(({ product, quantity }) => ({
      lineId: cartLineId(product._id),
      productId: product._id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      quantity,
      maxQuantity: product.availableQuantity > 0 ? product.availableQuantity : null,
      image: product.images?.[0]?.url,
      unit: product.unit,
      variants: [],
    }));

    const total = calculateTotal(items);

    setCart({
      items,
      shopId,
      shopName,
      orderType: ORDER_TYPE.LIST,
      total,
    });

    toast.success(`List order created with ${items.length} item${items.length > 1 ? 's' : ''}!`);
    return true;
  };

  const removeFromCart = (lineId) => {
    setCart((prev) => {
      const newItems = prev.items.filter((item) => item.lineId !== lineId);
      if (newItems.length === 0) {
        return EMPTY_CART;
      }
      return { ...prev, items: newItems, total: calculateTotal(newItems) };
    });
    toast.success('Item removed from cart');
  };

  const updateQuantity = (lineId, quantity) => {
    if (quantity < 1) { removeFromCart(lineId); return; }
    setCart((prev) => {
      const target = prev.items.find((i) => i.lineId === lineId);
      if (target?.maxQuantity && quantity > target.maxQuantity) {
        toast.error(`Only ${target.maxQuantity} available in stock`);
        return prev;
      }
      const updatedItems = prev.items.map((item) =>
        item.lineId === lineId ? { ...item, quantity } : item
      );
      return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
    });
  };

  const clearCart = ({ silent = false } = {}) => {
    setCart(EMPTY_CART);
    if (!silent) toast.success('Cart cleared');
  };

  const getCartCount = () =>
    (cart?.items || []).reduce((count, item) => count + item.quantity, 0);

  // Quick lookup for non-variant product cards showing live "- qty +" steppers
  const getProductCartLine = useCallback(
    (productId) => {
      if (!productId || cart.orderType === ORDER_TYPE.LIST) return null;
      return cart.items.find((item) => item.productId === productId && (!item.variants || item.variants.length === 0)) || null;
    },
    [cart.items, cart.orderType]
  );

  const getCartSavings = () =>
    (cart?.items || []).reduce(
      (sum, item) => sum + (item.mrp > item.price ? (item.mrp - item.price) * item.quantity : 0),
      0
    );

  const value = {
    cart,
    addToCart,
    addListToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartCount,
    getProductCartLine,
    getCartSavings,
  };

  return (
    <CartContext.Provider value={value}>
      {children}

      {/* Replace Cart confirmation modal when switching shops or leaving a list order */}
      <Dialog open={Boolean(pendingSwitch)} onClose={cancelShopSwitch} className="relative z-[70]">
        <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-secondary-100">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <ExclamationTriangleIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-extrabold text-secondary-900">
                  Replace cart item{cart.items.length > 1 ? 's' : ''}?
                </DialogTitle>
                <p className="mt-1.5 text-sm text-secondary-600 leading-relaxed">
                  {pendingSwitch?.reason === 'list' ? (
                    <>
                      Your cart currently holds a list order from{' '}
                      <span className="font-semibold text-secondary-900">{pendingSwitch.existingShopName}</span>.
                      Do you want to clear it and add{' '}
                      <span className="font-semibold text-secondary-900">{pendingSwitch.product?.name}</span>?
                    </>
                  ) : (
                    <>
                      Your cart contains items from{' '}
                      <span className="font-semibold text-secondary-900">{pendingSwitch?.existingShopName}</span>.
                      Start a fresh cart with{' '}
                      <span className="font-semibold text-secondary-900">{pendingSwitch?.newShopName}</span>?
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={cancelShopSwitch}
                className="flex-1 rounded-xl border border-secondary-200 bg-white px-4 py-2.5 text-sm font-bold text-secondary-700 hover:bg-secondary-50 transition-colors"
              >
                Keep Current
              </button>
              <button
                type="button"
                onClick={confirmShopSwitch}
                className="flex-1 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-700 transition-colors shadow-sm"
              >
                Replace Cart
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </CartContext.Provider>
  );
};
