import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';
import { ORDER_TYPE } from '../utils/constants';
import { isDemoItem, showDemoNotice } from '../demo/demoNotice';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    const empty = { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };
    const savedCart = localStorage.getItem('cart');
    if (!savedCart) return empty;
    const parsed = JSON.parse(savedCart);
    // Sample listings can't be ordered; drop any saved before that was enforced.
    return isDemoItem(parsed?.shopId) ? empty : parsed;
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  // Returns false when the item can't be added (currently: sample listings),
  // so callers can skip their success message or redirect.
  const addToCart = (product, shopId, shopName = null, quantity = 1) => {
    if (isDemoItem(product) || isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }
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

      const newItem = {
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
    return true;
  };

  /**
   * addListToCart – replaces cart with a complete list-order selection.
   * selectedItems = [{ product, quantity }]
   */
  const addListToCart = (shopId, shopName, selectedItems) => {
    if (isDemoItem(shopId)) {
      showDemoNotice();
      return false;
    }
    if (!selectedItems || selectedItems.length === 0) {
      toast.error('Please select at least one item');
      return false;
    }

    const items = selectedItems.map(({ product, quantity }) => ({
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

  const removeFromCart = (productId) => {
    setCart(prev => {
      const newItems = prev.items.filter(item => item.productId !== productId);
      if (newItems.length === 0) {
        return { items: [], shopId: null, shopName: null, orderType: ORDER_TYPE.SINGLE, total: 0 };
      }
      return { ...prev, items: newItems, total: calculateTotal(newItems) };
    });
    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity < 1) { removeFromCart(productId); return; }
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

  const calculateTotal = (items) =>
    items.reduce((sum, item) => sum + item.price * item.quantity, 0);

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