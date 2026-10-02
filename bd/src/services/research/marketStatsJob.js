/**
 * Records once a day, per catalogue product type and city (and for all cities
 * together), how many listings and shops there are, how many are in stock and
 * the quartiles of their listed prices (models/MarketDailyStat.js). This is the
 * only price history ShopNear has: a listing keeps just its current price.
 *
 * Idempotent per day (an upsert per group), so restarts and several server
 * instances do no harm. Thresholds are applied when research is calculated,
 * not here.
 */
import MarketDailyStat from '../../models/MarketDailyStat.js';
import logger from '../../utils/logger.js';
import { todayInAppTz } from '../../utils/appTime.js';
import { summarizePrices } from '../../utils/researchStats.js';
import Shop from '../../models/Shop.js';
import { SHOP_STATUS } from '../../config/constants.js';
import { canonicalPlace, locationSlug } from '../../utils/locationNames.js';
import { loadListings } from './datasets.js';

const CHECK_EVERY_MS = 60 * 60 * 1000; // looks hourly; records once per day

let timer = null;
let lastRecordedDay = null;

export const recordMarketStats = async () => {
  const day = todayInAppTz();
  if (lastRecordedDay === day) return 0;
  if (await MarketDailyStat.exists({ day })) {
    lastRecordedDay = day;
    return 0;
  }

  const shops = (await Shop.find({ status: SHOP_STATUS.APPROVED, isActive: true }, { 'address.city': 1, 'address.state': 1 }).lean())
    .map((s) => {
      const place = canonicalPlace(s.address?.state, s.address?.city);
      return { _id: s._id, stateSlug: locationSlug(place.state), citySlug: locationSlug(place.city) };
    });
  const listings = (await loadListings(shops)).filter((l) => l.subcategoryId && l.price > 0);

  const groups = new Map();
  const add = (cityKey, l) => {
    const key = `${l.subcategoryId}|${cityKey}`;
    if (!groups.has(key)) groups.set(key, { cityKey, first: l, items: [] });
    groups.get(key).items.push(l);
  };
  for (const l of listings) {
    if (!l.cityKey.includes('undefined')) add(l.cityKey, l);
    add('all', l);
  }

  const ops = [...groups.values()].map(({ cityKey, first, items }) => {
    const p = summarizePrices(items.map((i) => i.price));
    return {
      updateOne: {
        filter: { day, catalogSubcategoryId: first.subcategoryId, citySlug: cityKey },
        update: {
          $set: {
            catalogSubcategoryName: first.subcategoryName,
            catalogCategoryId: first.categoryId,
            catalogCategoryName: first.categoryName,
            listings: items.length,
            shops: new Set(items.map((i) => i.shop)).size,
            inStock: items.filter((i) => i.inStock).length,
            priceMin: p.min,
            priceP25: p.p25,
            priceMedian: p.median,
            priceP75: p.p75,
            priceMax: p.max,
          },
        },
        upsert: true,
      },
    };
  });
  if (ops.length) await MarketDailyStat.bulkWrite(ops, { ordered: false });
  lastRecordedDay = day;
  logger.info(`[Research] Recorded ${ops.length} daily market summaries for ${day}.`);
  return ops.length;
};

export const startMarketStatsJob = () => {
  if (timer) return;
  const run = () => recordMarketStats().catch((error) => logger.error(`[Research] Daily market summary failed: ${error.message}`));
  setTimeout(run, 30_000);
  timer = setInterval(run, CHECK_EVERY_MS);
};
