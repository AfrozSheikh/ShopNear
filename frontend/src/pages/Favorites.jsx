import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  HeartIcon,
  MapPinIcon,
  TruckIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_CATEGORIES } from '../utils/constants';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#94a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const Favorites = () => {
  const { toggleFavoriteShop } = useAuth();
  const [favoriteShops, setFavoriteShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyShopId, setBusyShopId] = useState(null);

  useEffect(() => {
    const fetchFavoriteShops = async () => {
      try {
        setLoading(true);
        const response = await authApi.getFavoriteShops();
        setFavoriteShops(response.data.favoriteShops || []);
      } finally {
        setLoading(false);
      }
    };

    fetchFavoriteShops();
  }, []);

  const handleRemove = async (shopId) => {
    try {
      setBusyShopId(shopId);
      await toggleFavoriteShop(shopId);
      setFavoriteShops((current) => current.filter((favorite) => favorite.shop?._id !== shopId));
    } finally {
      setBusyShopId(null);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/shops" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Shops →
            </Link>
          </div>
        </div>
      </div>

      <div className="hero-gradient">
        <div className="container-custom py-8 sm:py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white/80 backdrop-blur-md">
            <HeartSolid className="h-4 w-4 text-rose-300" />
            <span>Your saved shops</span>
          </div>
          <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold text-white md:text-4xl">Favorite Shops</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/65 md:text-base">
            Keep your go-to stores in one place so you can return quickly when you want to browse or order again.
          </p>
        </div>
        <div className="h-6 bg-gradient-to-t from-secondary-50 to-transparent" />
      </div>

      <div className="container-custom py-8">
        {loading ? (
          <div className="grid gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm">
                <div className="h-52 animate-pulse bg-secondary-200" />
                <div className="space-y-3 p-3.5 sm:p-5">
                  <div className="h-6 w-2/3 animate-pulse rounded-full bg-secondary-200" />
                  <div className="h-4 w-1/2 animate-pulse rounded-full bg-secondary-200" />
                  <div className="h-10 animate-pulse rounded-2xl bg-secondary-200" />
                </div>
              </div>
            ))}
          </div>
        ) : favoriteShops.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-secondary-200 bg-white px-6 py-10 sm:py-16 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-50">
              <HeartIcon className="h-10 w-10 text-rose-400" />
            </div>
            <h2 className="mt-5 text-2xl font-bold text-secondary-900">No favorite shops yet</h2>
            <p className="mx-auto mt-2 max-w-lg text-secondary-500">
              Save shops from their details page or directly from the shop listing to build your shortlist.
            </p>
            <Link
              to="/search?type=shops"
              className="mt-6 inline-flex items-center justify-center rounded-2xl bg-primary-600 px-6 py-3 font-semibold text-white shadow-lg shadow-primary-500/20 transition-colors hover:bg-primary-700"
            >
              Explore Shops
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
            {favoriteShops.map((favorite, index) => {
              const shop = favorite.shop;
              if (!shop) return null;

              return (
                <motion.div
                  key={shop._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={getImgUrl(shop.images?.[0]?.url)}
                      alt={shop.name}
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        event.target.onerror = null;
                        event.target.src = PLACEHOLDER;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-secondary-950/70 via-secondary-950/10 to-transparent" />
                    <button
                      type="button"
                      onClick={() => handleRemove(shop._id)}
                      disabled={busyShopId === shop._id}
                      className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-rose-500 shadow-lg backdrop-blur-sm transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <HeartSolid className="h-5 w-5" />
                    </button>
                    {shop.isDeliveryAvailable && (
                      <div className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white">
                        <TruckIcon className="h-3.5 w-3.5" />
                        Delivery
                      </div>
                    )}
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-white/65">Saved on</p>
                        <p className="text-sm font-semibold">
                          {new Date(favorite.addedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      {shop.rating > 0 && (
                        <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold backdrop-blur-sm">
                          <StarSolid className="h-4 w-4 text-amber-300" />
                          <span>{shop.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-secondary-900">{shop.name}</h2>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-secondary-500">
                          <MapPinIcon className="h-4 w-4 flex-shrink-0" />
                          <span>
                            {shop.address?.city}
                            {shop.address?.state ? `, ${shop.address.state}` : ''}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-2xl bg-primary-50 p-3 text-primary-600">
                        <BuildingStorefrontIcon className="h-6 w-6" />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">
                        {BUSINESS_CATEGORIES.find((category) => category.value === shop.businessCategory)?.label || shop.businessCategory}
                      </span>
                      {shop.totalRatings > 0 && (
                        <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-600">
                          {shop.totalRatings} ratings
                        </span>
                      )}
                    </div>

                    {shop.description && (
                      <p className="mt-4 line-clamp-2 text-sm text-secondary-500">{shop.description}</p>
                    )}

                    <div className="mt-5 flex gap-3">
                      <Link
                        to={`/shops/${shop._id}`}
                        className="flex-1 rounded-2xl bg-primary-600 px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                      >
                        View Shop
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(shop._id)}
                        disabled={busyShopId === shop._id}
                        className="rounded-2xl border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;
