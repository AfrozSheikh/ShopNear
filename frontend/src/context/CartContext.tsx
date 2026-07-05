'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import toast from 'react-hot-toast';
import { ORDER_TYPE } from '../utils/constants';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  unit?: string;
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
  addToCart: (product: any, shopId: string, shopName?: string | null, quantity?: number) => void;
  addListToCart: (shopId: string, shopName: string, selectedItems: Array<{ product: any; quantity: number }>) => boolean;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<Cart>(() => {
    if (typeof window !== 'undefined') {
      const savedCart = localStorage.getItem('cart');
      return savedCart
        ? JSON.parse(savedCart)
        : { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };
    }
    return { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('cart', JSON.stringify(cart));
    }
  }, [cart]);

  const calculateTotal = (items: CartItem[]) =>
    items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const addToCart = (product: any, shopId: string, shopName: string | null = null, quantity = 1) => {
    setCart(prev => {
      // Prevent mixing shops or mixing list/single orders
      if (prev.shopId && prev.shopId !== shopId) {
        toast.error('Cannot add items from different shops. Clear cart first.');
        return prev;
      }
      if (prev.orderType === ORDER_TYPE.LIST) {
        toast.error('Your cart has a list order. Clear it first to add individual items.');
        return prev;
      }

      const existingItem = prev.items.find(item => item.productId === product._id);
      if (existingItem) {
        const updatedItems = prev.items.map(item =>
          item.productId === product._id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
        toast.success('Cart updated!');
        return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
      }

      const newItem: CartItem = {
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity,
        image: product.images?.[0]?.url,
        unit: product.unit,
      };
      const newItems = [...prev.items, newItem];
      toast.success('Added to cart!');
      return {
        items: newItems,
        shopId,
        shopName: shopName || prev.shopName,
        orderType: ORDER_TYPE.SINGLE,
        total: calculateTotal(newItems),
      };
    });
  };

  const addListToCart = (shopId: string, shopName: string, selectedItems: Array<{ product: any; quantity: number }>) => {
    if (!selectedItems || selectedItems.length === 0) {
      toast.error('Please select at least one item');
      return false;
    }

    const items: CartItem[] = selectedItems.map(({ product, quantity }) => ({
      productId: product._id,
      name: product.name,
      price: product.price,
      quantity,
      image: product.images?.[0]?.url,
      unit: product.unit,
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

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const newItems = prev.items.filter(item => item.productId !== productId);
      if (newItems.length === 0) {
        return { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };
      }
      return { ...prev, items: newItems, total: calculateTotal(newItems) };
    });
    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => {
      const updatedItems = prev.items.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      );
      return { ...prev, items: updatedItems, total: calculateTotal(updatedItems) };
    });
  };

  const clearCart = () => {
    setCart({ items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 });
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

