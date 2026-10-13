import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  FaAppleWhole, FaBaby, FaBagShopping, FaBookOpen, FaBottleWater, FaBowlFood,
  FaCarrot, FaCouch, FaCow, FaDog, FaDrumstickBite, FaGift, FaHammer,
  FaHeartPulse, FaLaptop, FaMobileScreen, FaPills, FaPumpSoap, FaShirt,
  FaShoePrints, FaSprayCanSparkles, FaStore, FaTv, FaWheatAwn, FaBreadSlice,
  FaCookieBite, FaGem, FaFutbol, FaPenRuler, FaKitchenSet, FaLightbulb,
} from 'react-icons/fa6';
import { shopCatalogApi } from '../../api/shopCatalog';
import { resolveImageUrl } from '../../utils/imageUrl';

// Catalog categories carry no icon key, so pick one from words in the name.
const ICON_RULES = [
  [/fruit/i, FaAppleWhole],
  [/vegetable|veggie/i, FaCarrot],
  [/dairy|milk|egg/i, FaCow],
  [/meat|chicken|fish|seafood/i, FaDrumstickBite],
  [/bakery|bread/i, FaBreadSlice],
  [/snack|biscuit|chocolate|sweet/i, FaCookieBite],
  [/beverage|drink|juice|water/i, FaBottleWater],
  [/grain|rice|atta|flour|dal|pulse|staple/i, FaWheatAwn],
  [/grocery|food|kirana|masala|spice/i, FaBowlFood],
  [/mobile|phone/i, FaMobileScreen],
  [/laptop|computer/i, FaLaptop],
  [/electronic|appliance|tv/i, FaTv],
  [/electric|light|bulb/i, FaLightbulb],
  [/fashion|cloth|apparel|wear|garment/i, FaShirt],
  [/shoe|footwear/i, FaShoePrints],
  [/jewel|accessor/i, FaGem],
  [/medicine|pharma|drug/i, FaPills],
  [/health|wellness|fitness/i, FaHeartPulse],
  [/beauty|cosmetic|personal care|makeup/i, FaSprayCanSparkles],
  [/clean|household|detergent|soap/i, FaPumpSoap],
  [/baby|kid|toy/i, FaBaby],
  [/pet/i, FaDog],
  [/book|magazine/i, FaBookOpen],
  [/stationery|office/i, FaPenRuler],
  [/kitchen|utensil|cookware/i, FaKitchenSet],
  [/furniture|home|decor/i, FaCouch],
  [/hardware|tool|paint|sanitary/i, FaHammer],
  [/sport|game/i, FaFutbol],
  [/gift/i, FaGift],
  [/bag|luggage/i, FaBagShopping],
];

const iconFor = (name = '') => ICON_RULES.find(([pattern]) => pattern.test(name))?.[1] || FaStore;

const COLORS = [
  'text-emerald-600 bg-emerald-50 border-emerald-100',
  'text-blue-600 bg-blue-50 border-blue-100',
  'text-purple-600 bg-purple-50 border-purple-100',
  'text-rose-600 bg-rose-50 border-rose-100',
  'text-orange-600 bg-orange-50 border-orange-100',
  'text-indigo-600 bg-indigo-50 border-indigo-100',
  'text-pink-600 bg-pink-50 border-pink-100',
  'text-lime-700 bg-lime-50 border-lime-100',
];

/**
 * Tappable category icons above the inventory, styled like the storefront's
 * home-page category row. Shares CategorySelect's query, so it costs no extra
 * request.
 */
const InventoryCategoryChips = ({ shopId, value, onChange }) => {
  const { data } = useQuery({
    queryKey: ['catalog-categories', shopId],
    queryFn: () => shopCatalogApi.getCategories(shopId),
    enabled: Boolean(shopId),
  });
  const categories = data?.data?.categories || [];
  if (categories.length === 0) return null;

  const chips = [{ _id: '', name: 'All' }, ...categories];

  return (
    <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-hide" role="tablist" aria-label="Filter by category">
      {chips.map((category, index) => {
        const active = (value || '') === category._id;
        const Icon = category._id ? iconFor(category.name) : FaStore;
        const imageUrl = category.image?.url ? resolveImageUrl(category.image.url) : null;
        return (
          <button
            key={category._id || 'all'}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(active && category._id ? '' : category._id)}
            className="group flex w-16 shrink-0 flex-col items-center select-none"
          >
            <span
              className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center overflow-hidden rounded-2xl border transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md ${
                active
                  ? 'border-primary-500 bg-primary-600 text-white ring-2 ring-primary-200'
                  : COLORS[index % COLORS.length]
              }`}
            >
              {imageUrl && !active ? (
                <img src={imageUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <Icon size={22} />
              )}
            </span>
            <span
              className={`mt-1.5 w-full truncate text-center text-[10px] font-black tracking-tight ${
                active ? 'text-primary-700' : 'text-secondary-700'
              }`}
            >
              {category.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default InventoryCategoryChips;
