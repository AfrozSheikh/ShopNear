'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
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

export interface CartItem {
  lineId: string;
  productId: string;
  name: string;
  price: number;
  mrp?: number;
  quantity: number;
  image?: string;
  unit?: string;
  variants?: any[];
}

export interface Cart {
  items: CartItem[];
  shopId: string | null;
  shopName: string | null;
  orderType: string;
  total: number;
}

interface CartContextType {
  cart: Cart;
  addToCart: (product: any, shopId: string, shopName?: string | null, quantity?: number, selection?: Record<string, string>) => boolean;
  addListToCart: (shopId: string, shopName: string, selectedItems: Array<{ product: any; quantity: number }>) => boolean;
  removeFromCart: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

const EMPTY_CART: Cart = { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

// Carts saved before options existed have no lineId; one per product was the rule then.
const withLineIds = (items: any[] = []): CartItem[] =>
  items.map((item) => (item.lineId ? item : { ...item, lineId: cartLineId(item.productId, item.variants) }));

const calculateTotal = (items: CartItem[]) =>
  items.reduce((sum, item) => sum + item.price * item.quantity, 0);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<Cart>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('cart') as string);
      // Sample listings can't be ordered; drop any saved before that was enforced.
      if (!parsed || !Array.isArray(parsed.items) || isDemoItem(parsed.shopId)) return EMPTY_CART;
      return { ...parsed, items: withLineIds(parsed.items) };
    } catch {
      return EMPTY_CART;
    }
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('cart', JSON.stringify(cart));
    }
  }, [cart]);

  // Returns false when the item can't be added (sample listing, or options not
  // yet chosen), so callers can skip their success message or redirect.
  // `selection` is the customer's picks: { size: 'XL', color: 'White' }.
  const addToCart = (product: any, shopId: string, shopName: string | null = null, quantity = 1, selection: Record<string, string> = {}) => {
    if (isDemoItem(product) || isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }

    const missing = missingOptionLabels(product, selection);
    if (missing.length) {
      toast.error(`Please choose ${missing.join(', ')} first`);
      return false;
    }

    if (cart.shopId && cart.shopId !== shopId) {
      toast.error('Cannot add items from different shops. Clear cart first.');
      return false;
    }
    if (cart.orderType === ORDER_TYPE.LIST) {
      toast.error('Your cart has a list order. Clear it first to add individual items.');
      return false;
    }

    const variants = selectionToVariants(product, selection);
    const lineId = cartLineId(product._id, variants);
    const combinationPrice = findSelectedCombination(product, selection)?.price;
    const existingItem = cart.items.find((item) => item.lineId === lineId);

    setCart((prev) => {
      if (existingItem) {
        const updatedItems = prev.items.map((item) =>
          item.lineId === lineId ? { ...item, quantity: item.quantity + quantity } : item
        );
        return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
      }

      const newItem: CartItem = {
        lineId,
        productId: product._id,
        name: product.name,
        // A combination with its own price is shown at that price; the server
        // prices the order itself either way.
        price: combinationPrice ?? product.price,
        mrp: Math.max(product.mrp || 0, combinationPrice ?? product.price),
        quantity,
        image: product.images?.[0]?.url,
        unit: product.unit,
        variants,
      };
      const newItems = [...prev.items, newItem];
      return {
        items: newItems,
        shopId,
        shopName: shopName || prev.shopName,
        orderType: ORDER_TYPE.SINGLE,
        total: calculateTotal(newItems),
      };
    });

    toast.success(existingItem ? 'Cart updated!' : 'Added to cart!');
    return true;
  };

  /**
   * addListToCart – replaces cart with a complete list-order selection.
   * selectedItems = [{ product, quantity }]
   */
  const addListToCart = (shopId: string, shopName: string, selectedItems: Array<{ product: any; quantity: number }>) => {
    if (isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }
    if (!selectedItems || selectedItems.length === 0) {
      toast.error('Please select at least one item');
      return false;
    }

    // A list order has nowhere to pick sizes or colours, so those items must be
    // added from their product page instead.
    const needingOptions = selectedItems.filter(({ product }) => hasProductOptions(product));
    if (needingOptions.length) {
      toast.error(`${needingOptions.map(({ product }) => product.name).join(', ')} need options chosen — add from the product page`);
      return false;
    }

    const items: CartItem[] = selectedItems.map(({ product, quantity }) => ({
      lineId: cartLineId(product._id),
      productId: product._id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      quantity,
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

  const removeFromCart = (lineId: string) => {
    setCart((prev) => {
      const newItems = prev.items.filter((item) => item.lineId !== lineId);
      if (newItems.length === 0) {
        return EMPTY_CART;
      }
      return { ...prev, items: newItems, total: calculateTotal(newItems) };
    });
    toast.success('Item removed from cart');
  };

  const updateQuantity = (lineId: string, quantity: number) => {
    if (quantity < 1) { removeFromCart(lineId); return; }
    setCart((prev) => {
      const updatedItems = prev.items.map((item) =>
        item.lineId === lineId ? { ...item, quantity } : item
      );
      return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
    });
  };

  const clearCart = () => {
    setCart(EMPTY_CART);
    toast.success('Cart cleared');
  };

  const getCartCount = () =>
    (cart?.items || []).reduce((count, item) => count + item.quantity, 0);

  const value = {
    cart,
    addToCart,
    addListToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

