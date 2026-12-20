import { useState, useEffect, useCallback } from 'react';
import { getProductImage, getShopImage } from '../utils/imageUrl';

const STORAGE_KEY = 'buyntra:recently-viewed';
const EVENT_NAME = 'buyntra:recently-viewed-updated';
const MAX_ITEMS = 12;

const readList = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export const recordRecentlyViewedProduct = (product) => {
  const id = product?._id || product?.id;
  if (!id || !product?.name) return;
  try {
    const entry = {
      type: 'product',
      id,
      name: product.name,
      price: product.price,
      mrp: product.mrp,
      image: getProductImage(product),
      shopName: product.shop?.name || product.shopName || '',
      viewedAt: Date.now(),
    };
    const next = [entry, ...readList().filter((i) => !(i.type === 'product' && i.id === id))].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore storage errors
  }
};

export const recordRecentlyViewedShop = (shop) => {
  const id = shop?._id || shop?.id;
  if (!id || !shop?.name) return;
  try {
    const entry = {
      type: 'shop',
      id,
      name: shop.name,
      image: getShopImage(shop),
      city: shop.address?.city || '',
      rating: shop.rating || 0,
      viewedAt: Date.now(),
    };
    const next = [entry, ...readList().filter((i) => !(i.type === 'shop' && i.id === id))].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // ignore storage errors
  }
};

export const useRecentlyViewed = () => {
  const [items, setItems] = useState(readList);

  useEffect(() => {
    const sync = () => setItems(readList());
    window.addEventListener(EVENT_NAME, sync);
    return () => window.removeEventListener(EVENT_NAME, sync);
  }, []);

  const clear = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(EVENT_NAME));
    } catch {
      // ignore
    }
  }, []);

  return { items, clear };
};
