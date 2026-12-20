import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { getProductImage } from '../utils/imageUrl';

const STORAGE_KEY = 'buyntra:wishlist-products';
const EVENT_NAME = 'buyntra:wishlist-updated';
const MAX_ITEMS = 60;

const readWishlist = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

const writeWishlist = (items) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // storage quota or private mode
  }
};

/**
 * Local product wishlist hook (synced across components via custom events).
 * Provides real save/remove behavior until Phase 6 adds server-synced favoriteProducts.
 */
export const useWishlist = () => {
  const [items, setItems] = useState(readWishlist);

  useEffect(() => {
    const sync = () => setItems(readWishlist());
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isWishlisted = useCallback(
    (productId) => Boolean(productId) && items.some((i) => i.id === productId),
    [items]
  );

  const toggleWishlist = useCallback((product, { silent = false } = {}) => {
    const id = product?._id || product?.id;
    if (!id) return false;
    const current = readWishlist();
    const exists = current.some((i) => i.id === id);
    if (exists) {
      writeWishlist(current.filter((i) => i.id !== id));
      if (!silent) toast.success('Removed from saved items');
      return false;
    }
    const entry = {
      id,
      name: product.name || '',
      price: product.price,
      mrp: product.mrp,
      image: product.image || getProductImage(product),
      shopName: product.shop?.name || product.shopDetails?.name || product.shopName || '',
      savedAt: Date.now(),
    };
    writeWishlist([entry, ...current]);
    if (!silent) toast.success('Saved to wishlist');
    return true;
  }, []);

  const clearWishlist = useCallback(() => {
    writeWishlist([]);
  }, []);

  return { items, isWishlisted, toggleWishlist, clearWishlist, count: items.length };
};
