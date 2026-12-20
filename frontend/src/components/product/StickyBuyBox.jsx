import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCartIcon,
  BoltIcon,
  MapPinIcon,
  TruckIcon,
  BuildingStorefrontIcon,
  MinusIcon,
  PlusIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import PriceDisplay from '../ui/PriceDisplay';
import TrustBadges from '../ui/TrustBadges';
import ShopOrderingBanner from '../shop/ShopOrderingBanner';
import CompareButton from '../compare/CompareButton';
import { customerDeliveryLabel } from '../../utils/deliveryCharge';
import { formatCurrency } from '../../utils/helpers';
import { getOpenStatus } from '../../utils/shopHours';

/**
 * Amazon-style desktop right-hand sticky Buy Box.
 * Keeps price, fulfillment options, live stock, quantity, Add to Cart, Buy Now,
 * seller summary, and trust badges cleanly isolated from product specs.
 */
const StickyBuyBox = ({
  product,
  shop,
  unitPrice,
  unitMrp,
  showFrom,
  quantity,
  setQuantity,
  maxQuantity,
  canBuy,
  canOrder,
  ordersBlocked,
  combinationSoldOut,
  isLowStock,
  stockQty,
  distance,
  userLocation,
  onOpenLocation,
  onAddToCart,
  onBuyNow,
  compareItem,
}) => {
  const openStatus = getOpenStatus(shop?.businessHours);
  const outOfRange =
    distance != null &&
    (Number(distance) > Number(shop?.deliveryRadius || 25) || Number(distance) > 25);

  return (
    <div className="bg-white rounded-2xl border border-secondary-200 shadow-sm p-5 space-y-4">
      {/* Price cluster */}
      <div>
        <PriceDisplay
          price={unitPrice}
          mrp={unitMrp}
          showFrom={showFrom}
          showSavings
          size="lg"
        />
        <p className="text-[11px] text-secondary-500 mt-1">Inclusive of all taxes</p>
      </div>

      {/* Stock Status */}
      <div className={`text-sm font-bold flex items-center gap-2 ${canBuy ? 'text-emerald-700' : 'text-red-600'}`}>
        <span className={`w-2 h-2 rounded-full shrink-0 ${canBuy ? 'bg-emerald-500' : 'bg-red-500'}`} />
        <span>
          {combinationSoldOut
            ? 'Selected option out of stock'
            : product.isInStock
              ? isLowStock && stockQty
                ? `Only ${stockQty} left — order soon!`
                : `In Stock${stockQty ? ` (${stockQty} available)` : ''}`
              : 'Currently Out of Stock'}
        </span>
      </div>

      {/* Delivery & Pickup Info */}
      <div className="space-y-2.5 pt-3 border-t border-secondary-100 text-xs">
        <button
          type="button"
          onClick={onOpenLocation}
          className="w-full flex items-start gap-2 text-left text-secondary-700 hover:text-primary-700 transition-colors"
        >
          <MapPinIcon className="h-4 w-4 text-primary-600 shrink-0 mt-0.5" />
          <span className="min-w-0">
            <span className="block font-semibold truncate">
              {userLocation?.address
                ? `Deliver to ${userLocation.address.split(',')[0]}`
                : 'Select delivery location'}
            </span>
            {distance != null && (
              <span className="text-[11px] text-secondary-500">{distance} km from store</span>
            )}
          </span>
        </button>

        {shop?.isDeliveryAvailable ? (
          outOfRange ? (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">
              <TruckIcon className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Outside delivery radius ({shop.deliveryRadius || 25} km). <strong>Store pickup available.</strong>
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-emerald-800">
              <TruckIcon className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong className="font-bold">Local delivery available</strong>
                <span className="block text-[11px] text-secondary-600">
                  {customerDeliveryLabel(shop, distance)}
                  {shop.minOrderAmount > 0 ? ` · Min order ${formatCurrency(shop.minOrderAmount)}` : ''}
                </span>
              </span>
            </div>
          )
        ) : null}

        <div className="flex items-start gap-2 text-secondary-700">
          <BuildingStorefrontIcon className="h-4 w-4 text-primary-600 shrink-0 mt-0.5" />
          <span>
            <strong className="font-bold">Store Pickup — Free</strong>
            <span className="block text-[11px] text-secondary-500">Collect directly from {shop?.name}</span>
          </span>
        </div>
      </div>

      <ShopOrderingBanner orderingStatus={shop?.orderingStatus} />

      {/* Quantity */}
      {product.isInStock && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary-500">Quantity</span>
          <div className="flex items-center rounded-xl border border-secondary-300 bg-secondary-50 overflow-hidden">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="w-9 h-9 flex items-center justify-center hover:bg-secondary-200/70 disabled:opacity-40 transition-colors"
            >
              <MinusIcon className="h-4 w-4 text-secondary-700" />
            </button>
            <span className="min-w-10 text-center text-sm font-extrabold text-secondary-900 price-tabular bg-white h-9 flex items-center justify-center border-x border-secondary-200">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
              disabled={quantity >= maxQuantity}
              aria-label="Increase quantity"
              className="w-9 h-9 flex items-center justify-center hover:bg-secondary-200/70 disabled:opacity-40 transition-colors"
            >
              <PlusIcon className="h-4 w-4 text-secondary-700" />
            </button>
          </div>
        </div>
      )}

      {/* Dual Primary CTAs: Add to Cart + Buy Now */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={!canOrder}
          className="w-full h-11 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingCartIcon className="h-4.5 w-4.5" />
          {canOrder
            ? quantity > 1 ? `Add ${quantity} to Cart` : 'Add to Cart'
            : ordersBlocked && canBuy ? 'Shop Closed Right Now' : 'Out of Stock'}
        </button>

        <button
          type="button"
          onClick={onBuyNow}
          disabled={!canOrder}
          className="w-full h-11 rounded-xl bg-secondary-900 hover:bg-secondary-800 active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <BoltIcon className="h-4.5 w-4.5 text-amber-400" />
          Buy Now
        </button>
      </div>

      {/* Sold by Seller Card */}
      {shop && (
        <Link
          to={`/shops/${shop._id}`}
          className="block pt-3 border-t border-secondary-100 group"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-secondary-400">Sold by</p>
              <p className="text-sm font-bold text-primary-700 group-hover:underline truncate flex items-center gap-1">
                <span className="truncate">{shop.name}</span>
                {shop.status === 'approved' && (
                  <CheckBadgeIcon className="h-4 w-4 text-emerald-600 shrink-0" />
                )}
              </p>
            </div>
            <div className="flex flex-col items-end gap-0.5 shrink-0">
              {shop.rating > 0 && (
                <span className="inline-flex items-center gap-0.5 bg-emerald-700 text-white px-1.5 py-0.5 rounded text-[10px] font-bold price-tabular">
                  {shop.rating.toFixed(1)}
                  <StarSolid className="h-2.5 w-2.5" />
                </span>
              )}
              {openStatus !== null && (
                <span className={`text-[10px] font-bold ${openStatus ? 'text-emerald-700' : 'text-secondary-500'}`}>
                  {openStatus ? 'Open now' : 'Closed'}
                </span>
              )}
            </div>
          </div>
        </Link>
      )}

      {/* Trust Badges */}
      <div className="pt-3 border-t border-secondary-100">
        <TrustBadges compact />
      </div>

      {compareItem && (
        <div className="pt-1">
          <CompareButton type="products" item={compareItem} className="w-full justify-center" />
        </div>
      )}
    </div>
  );
};

export default StickyBuyBox;
