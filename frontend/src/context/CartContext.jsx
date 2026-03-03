import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';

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
    const savedCart = localStorage.getItem('cart');
    return savedCart ? JSON.parse(savedCart) : { items: [], shopId: null, total: 0 };
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product, shopId, quantity = 1) => {
    setCart(prev => {
      // Check if cart has items from different shop
      if (prev.shopId && prev.shopId !== shopId) {
        toast.error('Cannot add items from different shops. Clear cart first.');
        return prev;
      }

      const existingItem = prev.items.find(item => item.productId === product._id);

      if (existingItem) {
        // Update quantity
        const updatedItems = prev.items.map(item =>
          item.productId === product._id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
        
        const newTotal = calculateTotal(updatedItems);
        
        toast.success('Cart updated!');
        return {
          ...prev,
          items: updatedItems,
          total: newTotal,
        };
      } else {
        // Add new item
        const newItem = {
          productId: product._id,
          name: product.name,
          price: product.price,
          quantity,
          image: product.images?.[0]?.url,
          unit: product.unit,
        };

        const newItems = [...prev.items, newItem];
        const newTotal = calculateTotal(newItems);

        toast.success('Added to cart!');
        return {
          items: newItems,
          shopId,
          total: newTotal,
        };
      }
    });
  };

  const removeFromCart = (productId) => {
    setCart(prev => {
      const newItems = prev.items.filter(item => item.productId !== productId);
      const newTotal = calculateTotal(newItems);

      // If cart becomes empty, reset shopId
      if (newItems.length === 0) {
        return { items: [], shopId: null, total: 0 };
      }

      return {
        ...prev,
        items: newItems,
        total: newTotal,
      };
    });

    toast.success('Item removed from cart');
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }

    setCart(prev => {
      const updatedItems = prev.items.map(item =>
        item.productId === productId ? { ...item, quantity } : item
      );
      
      const newTotal = calculateTotal(updatedItems);

      return {
        ...prev,
        items: updatedItems,
        total: newTotal,
      };
    });
  };

  const clearCart = () => {
    setCart({ items: [], shopId: null, total: 0 });
    toast.success('Cart cleared');
  };

  const calculateTotal = (items) => {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const getCartCount = () => {
    return (cart?.items || []).reduce((count, item) => count + item.quantity, 0);
  };

  const value = {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};