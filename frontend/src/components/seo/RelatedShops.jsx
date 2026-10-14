import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon, ArrowRightIcon } from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { getShopImage, PLACEHOLDERS } from '../../utils/imageUrl';
import { shopCategoryLink } from '../../seo/links';
import SmartImage from '../ui/SmartImage';

const RADIUS_KM = 10;
const LIMIT = 4;

/**
 * "More <category> shops near <city>" — other approved shops of the same
 * business category close to this one. Gives shop pages links to their
 * neighbours instead of being reachable only from listings. Renders nothing
 * until it has at least one shop to show.
 */
const RelatedShops = ({ shop }) => {
  const [shops, setShops] = useState([]);
  const coords = shop?.location?.coordinates;
  const lng = Number(coords?.[0]);
  const lat = Number(coords?.[1]);
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);

  useEffect(() => {
    if (!hasCoords || !shop?.businessCategory) return undefined;
    let cancelled = false;
    shopsApi
      .searchNearbyShops({ lat, lng, radius: RADIUS_KM, category: shop.businessCategory, limit: LIMIT + 1 })
      .then((res) => {
        if (cancelled) return;
        const list = (res?.data?.shops || []).filter((s) => s._id && s._id !== shop._id);
        setShops(list.slice(0, LIMIT));
      })
      .catch(() => { if (!cancelled) setShops([]); });
    return () => { cancelled = true; };
  }, [shop?._id, shop?.businessCategory, lat, lng, hasCoords]);

  if (shops.length === 0) return null;

  const categoryLabel = BUSINESS_CATEGORIES.find((c) => c.value === shop.businessCategory)?.label || 'local';
  const city = shop.address?.city;
  const groupLink = shopCategoryLink(shop);

  return (
    <section aria-labelledby="related-shops-heading" className="bg-white rounded-2xl shadow-sm border border-secondary-100 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 id="related-shops-heading" className="text-lg font-extrabold text-secondary-900">
          More {categoryLabel} shops{city ? ` near ${city}` : ' nearby'}
        </h2>
        {groupLink && (
          <Link
            to={groupLink.to}
            className="shrink-0 inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
          >
            Browse {groupLink.name} <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shops.map((s) => (
          <li key={s._id}>
            <Link
              to={`/shops/${s._id}`}
              className="flex items-center gap-3 p-2.5 rounded-xl border border-secondary-100 hover:border-primary-200 hover:bg-primary-50/40 transition-colors"
            >
              <SmartImage
                src={getShopImage(s)}
                alt=""
                fallback={PLACEHOLDERS.shop}
                backdrop={false}
                className="w-12 h-12 rounded-lg shrink-0"
              />
              <span className="min-w-0">
                <span className="block font-semibold text-sm text-secondary-900 truncate">{s.name}</span>
                {(s.address?.city || s.distance != null) && (
                  <span className="flex items-center gap-1 text-xs text-secondary-500 truncate">
                    <MapPinIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {/* Distance is measured from the shop being viewed, not the visitor. */}
                    {s.distance != null ? `${Number(s.distance).toFixed(1)} km from this shop` : s.address.city}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedShops;
