import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartIcon,
  MapPinIcon,
  TruckIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../hooks/useWishlist';
import { BUSINESS_CATEGORIES } from '../utils/constants';
import { PLACEHOLDERS, resolveImageUrl } from '../utils/imageUrl';
import PriceDisplay from '../components/ui/PriceDisplay';
import Breadcrumbs from '../components/seo/Breadcrumbs';
import SmartImage from '../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, SkeletonText } from '../components/ui/Skeleton';

const Favorites = () => {
  const { isAuthenticated, toggleFavoriteShop } = useAuth();
  const { items: savedProducts, toggleWishlist, clearWishlist } = useWishlist();
  const [tab, setTab] = useState(savedProducts.length > 0 && !isAuthenticated ? 'products' : 'shops');
  const [favoriteShops, setFavoriteShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyShopId, setBusyShopId] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    const fetchFavoriteShops = async () => {
      try {
        setLoading(true);
        const response = await authApi.getFavoriteShops();
        setFavoriteShops(response.data.favoriteShops || []);
      } catch {
        setFavoriteShops([]);
      } finally {
        setLoading(false);
      }
    };
    fetchFavoriteShops();
  }, [isAuthenticated]);

  const handleRemoveShop = async (shopId) => {
    try {
      setBusyShopId(shopId);
      await toggleFavoriteShop(shopId);
      setFavoriteShops((current) => current.filter((favorite) => favorite.shop?._id !== shopId));
    } finally {
      setBusyShopId(null);
    }
  };

  return (
    <div className="min-h-screen pb-12">
      <div className="bg-white border-b border-secondary-200/80">
        <div className="container-custom py-4 space-y-3">
          <Breadcrumbs items={[{ name: 'Home', to: '/' }, { name: 'Saved & Favorites' }]} />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-extrabold text-secondary-900">Saved & Favorites</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('shops')}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  tab === 'shops'
                    ? 'bg-secondary-900 text-white border-secondary-900'
                    : 'bg-white text-secondary-700 border-secondary-200 hover:border-secondary-300'
                }`}
              >
                Favorite Shops ({favoriteShops.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('products')}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors ${
                  tab === 'products'
                    ? 'bg-secondary-900 text-white border-secondary-900'
                    : 'bg-white text-secondary-700 border-secondary-200 hover:border-secondary-300'
                }`}
              >
                Saved Products ({savedProducts.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container-custom pt-6">
        {tab === 'products' ? (
          savedProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-secondary-300 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
                <ShoppingBagIcon className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-lg font-extrabold text-secondary-900">No saved products yet</h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-secondary-500">
                Tap the heart icon on any product card or product page to save items here for quick access.
              </p>
              <Link
                to="/products"
                className="mt-5 inline-flex items-center justify-center rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-700"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-secondary-500">Saved on this device for quick return</p>
                <button
                  type="button"
                  onClick={clearWishlist}
                  className="text-xs font-bold text-red-600 hover:underline inline-flex items-center gap-1"
                >
                  <TrashIcon className="h-3.5 w-3.5" /> Clear all
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {savedProducts.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs overflow-hidden flex flex-col"
                  >
                    <Link to={`/products/${item.id}`} className="relative aspect-square bg-white block">
                      <SmartImage
                        src={resolveImageUrl(item.image, PLACEHOLDERS.product)}
                        alt={item.name}
                        fallback={PLACEHOLDERS.product}
                        background="bg-white"
                        className="h-full w-full"
                      />
                    </Link>
                    <div className="p-3 flex flex-col flex-1 gap-1.5 border-t border-secondary-100">
                      {item.shopName && (
                        <span className="text-[11px] font-semibold text-secondary-500 truncate">{item.shopName}</span>
                      )}
                      <Link
                        to={`/products/${item.id}`}
                        className="text-sm font-semibold text-secondary-900 hover:text-primary-700 line-clamp-2 leading-snug"
                      >
                        {item.name}
                      </Link>
                      {item.price != null && (
                        <PriceDisplay price={item.price} mrp={item.mrp} size="sm" />
                      )}
                      <div className="mt-auto pt-2 flex items-center gap-2">
                        <Link
                          to={`/products/${item.id}`}
                          className="flex-1 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-center text-xs font-bold"
                        >
                          View Item
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(item)}
                          aria-label="Remove saved product"
                          className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : loading ? (
          <SkeletonScreen label="Loading favorite shops" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} aria-hidden="true" className="overflow-hidden rounded-2xl border border-secondary-200 bg-white">
                <Skeleton rounded="rounded-none" className="h-48 w-full" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <SkeletonText lines={2} />
                </div>
              </div>
            ))}
          </SkeletonScreen>
        ) : !isAuthenticated ? (
          <div className="rounded-2xl border border-dashed border-secondary-300 bg-white px-6 py-16 text-center">
            <BuildingStorefrontIcon className="h-12 w-12 text-secondary-300 mx-auto" />
            <h2 className="mt-4 text-lg font-extrabold text-secondary-900">Sign in to view favorite shops</h2>
            <p className="mt-1.5 text-sm text-secondary-500">Your favorite shops sync with your Buyntra account.</p>
            <Link to="/login" className="mt-5 inline-flex px-6 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-bold hover:bg-primary-700">
              Sign In
            </Link>
          </div>
        ) : favoriteShops.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-secondary-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <HeartIcon className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-secondary-900">No favorite shops yet</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-secondary-500">
              Save shops from their store page to keep your trusted neighborhood stores close.
            </p>
            <Link
              to="/shops"
              className="mt-5 inline-flex items-center justify-center rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-primary-700"
            >
              Explore Shops
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {favoriteShops.map((favorite) => {
              const shop = favorite.shop;
              if (!shop) return null;
              return (
                <div
                  key={shop._id}
                  className="overflow-hidden rounded-2xl border border-secondary-200/80 bg-white shadow-xs hover:shadow-lg transition-all"
                >
                  <div className="relative h-48 overflow-hidden bg-secondary-100">
                    <SmartImage
                      src={resolveImageUrl(shop.images?.[0]?.url, PLACEHOLDERS.shop)}
                      alt={shop.name}
                      fallback={PLACEHOLDERS.shop}
                      fit="cover"
                      className="absolute inset-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-secondary-950/65 via-secondary-950/10 to-transparent" />
                    <button
                      type="button"
                      onClick={() => handleRemoveShop(shop._id)}
                      disabled={busyShopId === shop._id}
                      aria-label={`Remove ${shop.name} from favorites`}
                      className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-rose-600 shadow hover:scale-105 disabled:opacity-60"
                    >
                      <HeartSolid className="h-5 w-5" />
                    </button>
                    {shop.isDeliveryAvailable && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <TruckIcon className="h-3.5 w-3.5" />
                        Delivery
                      </span>
                    )}
                    {shop.rating > 0 && (
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-0.5 text-xs font-bold text-white price-tabular">
                        <StarSolid className="h-3 w-3" />
                        {shop.rating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  <div className="p-4">
                    <h2 className="text-base font-extrabold text-secondary-900 truncate">{shop.name}</h2>
                    <p className="mt-1 flex items-center gap-1 text-xs text-secondary-500">
                      <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {shop.address?.city}
                        {shop.address?.state ? `, ${shop.address.state}` : ''}
                      </span>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">
                        {BUSINESS_CATEGORIES.find((c) => c.value === shop.businessCategory)?.label || shop.businessCategory}
                      </span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Link
                        to={`/shops/${shop._id}`}
                        className="flex-1 rounded-xl bg-primary-600 py-2.5 text-center text-xs font-bold text-white hover:bg-primary-700"
                      >
                        View Shop
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveShop(shop._id)}
                        disabled={busyShopId === shop._id}
                        className="rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Favorites;
