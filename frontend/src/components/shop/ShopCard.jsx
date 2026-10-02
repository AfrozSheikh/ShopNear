import React from 'react';
import { Link } from 'react-router-dom';
import { StarIcon } from '@heroicons/react/24/solid';
import { MapPinIcon } from '@heroicons/react/24/outline';
import { getShopImage, sizedImageUrl, PLACEHOLDERS } from '../../utils/imageUrl';
import SmartImage from '../ui/SmartImage';
import { cleanPlaceName } from '../../utils/locationUrls';
import CompareToggle from '../compare/CompareToggle';
import { isDemoItem } from '../../demo/demoNotice';

/**
 * Compact shop card (image, name, city, rating) linking to the shop's page.
 * Used by "More shops nearby" and the location pages. Shows only what the
 * shop's public page already shows.
 */
const ShopCard = ({ shop, subtitle }) => (
  <Link
    to={`/shops/${shop._id}`}
    className="group block h-full bg-white rounded-2xl overflow-hidden border border-secondary-100 shadow-sm hover:shadow-lg transition-all"
  >
    <SmartImage
      src={sizedImageUrl(getShopImage(shop), 480)}
      alt={shop.name}
      fallback={PLACEHOLDERS.shop}
      className="h-28 sm:h-32 w-full"
      imgClassName="group-hover:scale-105"
    >
      {!isDemoItem(shop) && (
        <CompareToggle
          type="shops"
          item={{ key: String(shop._id), name: shop.name, image: getShopImage(shop) }}
          className="absolute bottom-2 right-2 z-10"
        />
      )}
    </SmartImage>
    <div className="p-3">
      <h3 className="font-bold text-sm text-secondary-900 truncate group-hover:text-primary-600 transition-colors">
        {shop.name}
      </h3>
      {subtitle && <p className="text-xs text-secondary-500 truncate mt-0.5">{subtitle}</p>}
      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-secondary-500">
        {shop.address?.city && (
          <span className="flex items-center gap-1 truncate">
            <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
            {cleanPlaceName(shop.address.city)}
          </span>
        )}
        {shop.rating > 0 && (
          <span className="flex items-center gap-0.5 shrink-0 font-semibold text-secondary-700">
            <StarIcon className="h-3.5 w-3.5 text-amber-400" />
            {Number(shop.rating).toFixed(1)}
          </span>
        )}
      </div>
    </div>
  </Link>
);

export default ShopCard;
