import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCartIcon,
  HeartIcon,
  ScaleIcon,
  MinusIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import Rating from '../ui/Rating';
import PriceDisplay from '../ui/PriceDisplay';
import DemoBadge from '../demo/DemoBadge';
import SmartImage from '../ui/SmartImage';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../hooks/useWishlist';
import { useCompare } from '../../context/CompareContext';
import { hasProductOptions } from '../../utils/productOptions';
import { PLACEHOLDERS, getProductImage, resolveImageUrl, sizedImageUrl } from '../../utils/imageUrl';

// Absorbs differing product shapes coming from AllProducts / SearchResults / Home / ShopDetails
const normalizeProduct = (product) => {
  const rawImg = product.images?.[0]?.url || product.image;
  const image = sizedImageUrl(resolveImageUrl(rawImg, PLACEHOLDERS.product), 240);
  const shopName = product.shop?.name || product.shopDetails?.name || product.shopName || null;
  const mrp = Number(product.mrp) || 0;
  const price = Number(product.price) || 0;
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const availableQuantity = typeof product.availableQuantity === 'number' ? product.availableQuantity : null;
  const lowThreshold = product.lowStockThreshold || 5;
  const isInStock = product.isInStock !== false;
  const isLowStock = isInStock && availableQuantity !== null && availableQuantity > 0 && availableQuantity <= lowThreshold;

  return {
    id: product._id || product.id,
    name: product.name,
    image,
    price,
    mrp,
    discount,
    isInStock,
    isLowStock,
    availableQuantity,
    shopName,
    distance: product.distance ?? null,
    rating: product.rating ?? null,
    reviewCount: product.reviewCount ?? product.totalRatings ?? null,
  };
};

const ProductCard = ({
  product,
  badge,
  deliveryText,
  onAddToCart,
  size = 'default',
  showActions = true,
}) => {
  const p = normalizeProduct(product);
  const compact = size === 'compact';
  const hasOptions = hasProductOptions(product);

  const { getProductCartLine, updateQuantity } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isSelected, toggle } = useCompare();

  const cartLine = onAddToCart && !hasOptions ? getProductCartLine(p.id) : null;
  const saved = isWishlisted(p.id);
  const comparing = isSelected('products', p.id);

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({ ...product, id: p.id, image: getProductImage(product) });
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggle('products', { id: p.id, name: p.name, image: getProductImage(product) });
  };

  const handleStepper = (e, delta) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cartLine) return;
    updateQuantity(cartLine.lineId, cartLine.quantity + delta);
  };

  return (
    <Link
      to={`/products/${p.id}`}
      className={`bg-white rounded-2xl border border-secondary-200/80 shadow-xs hover:shadow-lg hover:border-primary-200 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden group flex flex-col h-full select-none ${
        compact ? 'w-44 sm:w-52 flex-shrink-0' : ''
      }`}
    >
      {/* Image zone */}
      <SmartImage
        src={p.image}
        alt={p.name}
        fallback={PLACEHOLDERS.product}
        className="aspect-square bg-white"
        background="bg-white"
        coverTolerance={1.5}
        imgClassName="group-hover:scale-105"
      >
        {/* Top-left badges */}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 z-10">
          {p.discount > 0 && (
            <span className="bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs price-tabular">
              {p.discount}% OFF
            </span>
          )}
          {badge && (
            <span className="bg-primary-50 text-primary-800 border border-primary-200 text-[10px] font-bold px-2 py-0.5 rounded-md">
              {badge}
            </span>
          )}
        </div>

        {/* Top-right wishlist & compare controls */}
        {showActions && (
          <div className="absolute top-2 right-2 flex flex-col gap-1.5 z-10">
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
              className={`w-7 h-7 rounded-full flex items-center justify-center shadow-sm border transition-all ${
                saved
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-white/95 border-secondary-200 text-secondary-500 hover:text-rose-500 hover:border-rose-200'
              }`}
            >
              {saved ? <HeartSolid className="h-3.5 w-3.5" /> : <HeartIcon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleCompare}
              aria-label={comparing ? `Remove ${p.name} from compare` : `Compare ${p.name}`}
              title={comparing ? 'In compare tray' : 'Add to compare'}
              className={`w-7 h-7 rounded-full hidden sm:flex items-center justify-center shadow-sm border transition-all ${
                comparing
                  ? 'bg-primary-600 border-primary-600 text-white opacity-100'
                  : 'bg-white/95 border-secondary-200 text-secondary-500 hover:text-primary-600 opacity-0 group-hover:opacity-100'
              }`}
            >
              <ScaleIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <DemoBadge item={product} />

        {!p.isInStock && (
          <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
            <span className="bg-secondary-900 text-white text-[11px] font-bold px-3 py-1 rounded-full shadow">
              Out of Stock
            </span>
          </div>
        )}
      </SmartImage>

      {/* Info zone */}
      <div className="p-3 flex flex-col flex-1 gap-1.5 border-t border-secondary-100">
        {p.shopName && (
          <span className="text-[11px] font-semibold text-secondary-500 truncate">
            {p.shopName}
          </span>
        )}

        <h3 className="text-[13px] font-medium text-secondary-900 group-hover:text-primary-700 transition-colors leading-snug line-clamp-2 min-h-[2.3rem]">
          {p.name}
        </h3>

        {p.rating > 0 && (
          <Rating value={p.rating} reviewCount={p.reviewCount} variant="pill" />
        )}

        <PriceDisplay
          price={p.price}
          mrp={p.mrp}
          size="sm"
          showDiscount={p.discount > 0}
        />

        {/* Stock urgency or distance line */}
        <div className="flex items-center justify-between gap-2 text-[11px] min-h-[1rem]">
          {(deliveryText || p.distance != null) ? (
            <span className="text-secondary-500 truncate">
              {deliveryText || `${p.distance} km away`}
            </span>
          ) : (
            <span />
          )}
          {p.isLowStock && (
            <span className="text-amber-700 font-bold shrink-0">
              Only {p.availableQuantity} left
            </span>
          )}
        </div>

        {/* Cart CTA / Live Quantity Stepper */}
        {onAddToCart && (
          <div className="mt-auto pt-1.5">
            {cartLine ? (
              <div
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                className="w-full h-9 rounded-xl bg-primary-600 text-white flex items-center justify-between px-1 shadow-xs"
              >
                <button
                  type="button"
                  onClick={(e) => handleStepper(e, -1)}
                  aria-label="Decrease quantity"
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-primary-700 active:scale-95 transition-all"
                >
                  <MinusIcon className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-extrabold price-tabular px-2">
                  {cartLine.quantity}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleStepper(e, 1)}
                  aria-label="Increase quantity"
                  className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-primary-700 active:scale-95 transition-all"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                disabled={!p.isInStock}
                className={`w-full h-9 flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all ${
                  p.isInStock
                    ? hasOptions
                      ? 'bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100'
                      : 'bg-primary-600 text-white hover:bg-primary-700 shadow-xs'
                    : 'bg-secondary-100 text-secondary-500 cursor-not-allowed'
                }`}
              >
                {p.isInStock ? (
                  hasOptions ? (
                    'Choose Options'
                  ) : (
                    <>
                      <ShoppingCartIcon className="h-3.5 w-3.5" />
                      Add to Cart
                    </>
                  )
                ) : (
                  'Out of Stock'
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </Link>
  );
};

export default ProductCard;
