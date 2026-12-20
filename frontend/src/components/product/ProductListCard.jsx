import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCartIcon,
  HeartIcon,
  ScaleIcon,
  MinusIcon,
  PlusIcon,
  TruckIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import SmartImage from '../ui/SmartImage';
import Rating from '../ui/Rating';
import PriceDisplay from '../ui/PriceDisplay';
import DemoBadge from '../demo/DemoBadge';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../hooks/useWishlist';
import { useCompare } from '../../context/CompareContext';
import { hasProductOptions } from '../../utils/productOptions';
import { getProductImage, PLACEHOLDERS, resolveImageUrl, sizedImageUrl } from '../../utils/imageUrl';

/**
 * Amazon/Flipkart horizontal List View product card for spec-heavy searches.
 */
const ProductListCard = ({ product, deliveryText, onAddToCart }) => {
  const id = product._id || product.id;
  const img = sizedImageUrl(resolveImageUrl(product.images?.[0]?.url || product.image, PLACEHOLDERS.product), 200);
  const shopName = product.shop?.name || product.shopDetails?.name || product.shopName || null;
  const isInStock = product.isInStock !== false;
  const hasOptions = hasProductOptions(product);
  const mrp = Number(product.mrp) || 0;
  const price = Number(product.price) || 0;

  const { getProductCartLine, updateQuantity } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isSelected, toggle } = useCompare();

  const cartLine = onAddToCart && !hasOptions ? getProductCartLine(id) : null;
  const saved = isWishlisted(id);
  const comparing = isSelected('products', id);

  return (
    <Link
      to={`/products/${id}`}
      className="flex flex-col sm:flex-row gap-3 sm:gap-5 bg-white rounded-2xl border border-secondary-200/80 shadow-xs hover:shadow-md hover:border-primary-200 transition-all p-3 sm:p-4 group"
    >
      {/* Thumbnail */}
      <div className="relative w-full sm:w-40 md:w-44 h-44 sm:h-40 shrink-0 rounded-xl overflow-hidden bg-white border border-secondary-100">
        <SmartImage
          src={img}
          alt={product.name}
          fallback={PLACEHOLDERS.product}
          background="bg-white"
          className="h-full w-full"
          imgClassName="group-hover:scale-105"
        />
        {mrp > price && (
          <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md price-tabular">
            {Math.round(((mrp - price) / mrp) * 100)}% OFF
          </span>
        )}
        <DemoBadge item={product} />
      </div>

      {/* Info Center */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-secondary-900 group-hover:text-primary-700 transition-colors line-clamp-2 leading-snug">
            {product.name}
          </h3>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWishlist({ ...product, id, image: getProductImage(product) }); }}
              aria-label="Toggle wishlist"
              className={`p-1.5 rounded-lg border transition-colors ${saved ? 'bg-rose-50 border-rose-200 text-rose-600' : 'border-secondary-200 text-secondary-400 hover:text-rose-500'}`}
            >
              {saved ? <HeartSolid className="h-4 w-4" /> : <HeartIcon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle('products', { id, name: product.name, image: getProductImage(product) }); }}
              aria-label="Toggle compare"
              className={`p-1.5 rounded-lg border transition-colors ${comparing ? 'bg-primary-600 border-primary-600 text-white' : 'border-secondary-200 text-secondary-400 hover:text-primary-600'}`}
            >
              <ScaleIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {product.rating > 0 && (
          <Rating value={product.rating} reviewCount={product.reviewCount ?? product.totalRatings} variant="pill" className="mt-1.5" />
        )}

        {product.description && (
          <p className="text-xs text-secondary-500 line-clamp-2 mt-2 leading-relaxed hidden sm:block">
            {product.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-auto pt-3 text-xs text-secondary-600">
          {shopName && (
            <span className="inline-flex items-center gap-1 font-semibold text-secondary-700">
              <BuildingStorefrontIcon className="h-3.5 w-3.5 text-primary-600" />
              {shopName}
            </span>
          )}
          {(deliveryText || product.distance != null) && (
            <span className="inline-flex items-center gap-1">
              <TruckIcon className="h-3.5 w-3.5 text-emerald-600" />
              {deliveryText || `${product.distance} km away`}
            </span>
          )}
          <span className={`font-bold ${isInStock ? 'text-emerald-700' : 'text-red-600'}`}>
            {isInStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </div>

      {/* Price & CTA Right Column */}
      <div className="sm:w-44 shrink-0 sm:border-l sm:border-secondary-100 sm:pl-4 flex sm:flex-col items-center sm:items-stretch justify-between gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-secondary-100">
        <PriceDisplay price={price} mrp={mrp} showSavings size="md" />
        {onAddToCart && (
          cartLine ? (
            <div
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
              className="h-9 sm:w-full min-w-[110px] rounded-xl bg-primary-600 text-white flex items-center justify-between px-1"
            >
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); updateQuantity(cartLine.lineId, cartLine.quantity - 1); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-primary-700">
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs font-extrabold price-tabular">{cartLine.quantity}</span>
              <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); updateQuantity(cartLine.lineId, cartLine.quantity + 1); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-primary-700">
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!isInStock}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onAddToCart(product); }}
              className={`h-9 sm:w-full px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                isInStock
                  ? hasOptions
                    ? 'bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                  : 'bg-secondary-100 text-secondary-500 cursor-not-allowed'
              }`}
            >
              {isInStock ? (hasOptions ? 'Choose Options' : <><ShoppingCartIcon className="h-3.5 w-3.5" /> Add to Cart</>) : 'Out of Stock'}
            </button>
          )
        )}
      </div>
    </Link>
  );
};

export default ProductListCard;
