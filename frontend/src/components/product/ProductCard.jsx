import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCartIcon } from '@heroicons/react/24/outline';
import Rating from '../ui/Rating';
import DemoBadge from '../demo/DemoBadge';
import { formatCurrency } from '../../utils/helpers';
import { sizedImageUrl } from '../../utils/imageUrl';
import SmartImage from '../ui/SmartImage';
import CompareToggle from '../compare/CompareToggle';
import { isDemoItem } from '../../demo/demoNotice';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")?.replace('/api/v1', '') || 'http://localhost:3000';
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
  // Products are compared as catalog products, so only catalog-linked
  // listings can be added (two shops selling the same item count once).
  const masterProductId = product.meta?.masterProductId;
  const compareItem = masterProductId && !isDemoItem(product)
    ? { key: String(masterProductId), name: p.name, image: p.image }
    : null;

  return (
    <Link
      to={`/products/${p.id}`}
      className={`bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group flex flex-col h-full select-none ${compact ? 'w-40 sm:w-48 flex-shrink-0' : ''}`}
    >
      {/* Image zone */}
      <SmartImage
        src={p.image}
        alt={p.name}
        fallback={PLACEHOLDER}
        className="aspect-square"
        coverTolerance={1.5}
        imgClassName="group-hover:scale-105"
      >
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
        {compareItem && (
          <CompareToggle type="products" item={compareItem} className="absolute bottom-2 right-2 z-10" />
        )}
        {!p.isInStock && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="bg-secondary-900 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">Out of Stock</span>
          </div>
        )}
      </SmartImage>

      {/* Info zone */}
      <div className="p-3 flex flex-col flex-1 gap-1">
        {p.shopName && (
          <span className="text-[10px] text-secondary-500 truncate">{p.shopName}</span>
        )}

        <span className="text-sm text-secondary-800 group-hover:text-primary-600 transition-colors leading-snug line-clamp-2 min-h-[2.5rem]">
          {p.name}
        </span>

        {p.rating != null && <Rating value={p.rating} reviewCount={p.reviewCount} />}

        {/* One line only: a wrapped price made that card taller and stretched
            every card in the row. The discount % is already on the image badge. */}
        <div className="flex items-baseline gap-1.5 mt-0.5 min-w-0">
          <span className="text-secondary-900 font-extrabold text-lg whitespace-nowrap">{formatCurrency(p.price)}</span>
          {p.discount > 0 && (
            <span className="text-secondary-500 text-xs line-through truncate">{formatCurrency(p.mrp)}</span>
          )}
        </div>

        {(deliveryText || p.distance != null) && (
          <p className="text-[11px] text-secondary-500 mt-0.5 truncate">
            {deliveryText || `Delivery • ${p.distance} km away`}
          </p>
        )}

        {/* mt-auto pins the button to the card bottom so buttons line up across
            a row even when one card has a taller name or a rating. */}
        {onAddToCart && (
          <div className="mt-auto pt-2">
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAddToCart(product); }}
              disabled={!p.isInStock}
              className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                p.isInStock
                  ? 'bg-primary-700 text-white hover:bg-primary-800 shadow-sm shadow-primary-700/20'
                  : 'bg-secondary-100 text-secondary-500 cursor-not-allowed'
              }`}
            >
              <ShoppingCartIcon className="h-4 w-4" />
              {p.isInStock ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
