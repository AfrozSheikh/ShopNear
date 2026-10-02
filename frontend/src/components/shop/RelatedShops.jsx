import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { shopsApi } from '../../api/shops';
import { isDemoItem } from '../../demo/demoNotice';
import ShopCard from './ShopCard';

const RADIUS_KM = 10;
const MAX_SHOPS = 4;

/**
 * Other approved shops in the same business category near this one — a real
 * relationship (same category, within RADIUS_KM) rather than a random pick.
 * Renders nothing when there are none.
 */
const RelatedShops = ({ shop, categoryLabel }) => {
  const [lng, lat] = shop?.location?.coordinates || [];
  const category = shop?.businessCategory;
  const enabled = Boolean(shop?._id && category && lat != null && lng != null && !isDemoItem(shop));

  const { data: shops = [] } = useQuery({
    queryKey: ['related-shops', shop?._id, category],
    queryFn: () => shopsApi.searchNearbyShops({ lat, lng, radius: RADIUS_KM, category, limit: MAX_SHOPS + 1 }),
    select: (res) => (res?.data?.shops || [])
      .filter((s) => s._id !== shop._id && s.businessCategory === category && !isDemoItem(s))
      .slice(0, MAX_SHOPS),
    enabled,
    staleTime: 5 * 60 * 1000,
  });

  if (!enabled || !shops.length) return null;
  const label = categoryLabel || 'similar';

  return (
    <section aria-labelledby="related-shops-heading" className="container-custom py-8">
      <h2 id="related-shops-heading" className="text-xl font-extrabold text-secondary-900 mb-4">
        More {label} shops nearby
      </h2>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {shops.map((s) => (
          <li key={s._id}>
            <ShopCard shop={s} />
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RelatedShops;
