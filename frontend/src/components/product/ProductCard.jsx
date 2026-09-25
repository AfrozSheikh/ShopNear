import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import Rating from '../ui/Rating';
import DemoBadge from '../demo/DemoBadge';
import { formatCurrency } from '../../utils/helpers';
import { sizedImageUrl } from '../../utils/imageUrl';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';
const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="#f1f5f9"><rect width="400" height="400"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#94a3b8">No Image</text></svg>'
);

const resolveImg = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Absorbs the differing product shapes coming from AllProducts / SearchResults / Home.
const normalizeProduct = (product) => {
  const image = sizedImageUrl(resolveImg(product.images?.[0]?.url || product.image), 240);
  const shopName = product.shop?.name || product.shopDetails?.name || product.shopName || null;
  const discount = product.mrp > product.price
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  return {
    id: product._id || product.id,
    name: product.name,
    image,
    price: product.price,
    mrp: product.mrp,
    discount,
    isInStock: product.isInStock !== false,
    shopName,
    distance: product.distance ?? null,
    rating: product.rating ?? null,
    reviewCount: product.reviewCount ?? product.totalRatings ?? null,
  };
};

const ProductCard = ({ product, badge, deliveryText, onAddToCart, size = 'default' }) => {
  const p = normalizeProduct(product);
  const compact = size === 'compact';

  return (
    <Link
      to={`/products/${p.id}`}
      className={`bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group flex flex-col h-full select-none ${compact ? 'w-40 sm:w-48 flex-shrink-0' : ''}`}
    >
      {/* Image zone */}
      <div className="relative aspect-square sm:aspect-[4/3] bg-secondary-50 overflow-hidden">
        <img
          src={p.image}
          alt={p.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
        />
        {p.discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
            {p.discount}% OFF
          </span>
        )}
        {badge && (
          <span className="absolute top-2 right-2 bg-primary-50 text-primary-700 border border-primary-200 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
        <DemoBadge item={product} />
        {!p.isInStock && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="bg-secondary-900 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
      </div>

      {/* Info zone */}
      <div className="p-3 flex flex-col flex-1 gap-1">
        {p.shopName && (
          <span className="text-[10px] text-secondary-500 truncate">{p.shopName}</span>
        )}

        <span className="text-sm text-secondary-800 group-hover:text-primary-600 transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
          {p.name}
        </span>

        {p.rating != null && <Rating value={p.rating} reviewCount={p.reviewCount} />}

        <div className="flex items-baseline gap-1.5 mt-0.5 flex-wrap">
          <span className="text-secondary-900 font-extrabold text-lg">{formatCurrency(p.price)}</span>
          {p.discount > 0 && (
            <>
              <span className="text-secondary-500 text-xs line-through">{formatCurrency(p.mrp)}</span>
              <span className="text-red-600 font-bold text-xs">{p.discount}% off</span>
            </>
          )}
        </div>

        {(deliveryText || p.distance != null) && (
          <p className="text-[11px] text-secondary-500 mt-0.5 truncate">
            {deliveryText || `Delivery • ${p.distance} km away`}
          </p>
        )}

        {onAddToCart && (
          <button
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAddToCart(product); }}
            disabled={!p.isInStock}
            className={`w-full mt-2 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
              p.isInStock
                ? 'bg-primary-700 text-white hover:bg-primary-800 shadow-sm shadow-primary-700/20'
                : 'bg-secondary-100 text-secondary-500 cursor-not-allowed'
            }`}
          >
            <ShoppingCartIcon className="h-4 w-4" />
            {p.isInStock ? 'Add to Cart' : 'Out of Stock'}
          </button>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
