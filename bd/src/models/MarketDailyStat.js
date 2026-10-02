import mongoose from 'mongoose';

/**
 * One day's summary of the prices shops list, per catalogue subcategory and
 * city: the only way to research price changes, since a product listing keeps
 * just its current price. Written once a day by services/research/marketStatsJob.js;
 * aggregates only (counts and price quantiles), never individual listings.
 */
const marketDailyStatSchema = new mongoose.Schema(
  {
    day: { type: String, required: true }, // YYYY-MM-DD, app timezone
    catalogSubcategoryId: { type: String, required: true },
    catalogSubcategoryName: String,
    catalogCategoryId: String,
    catalogCategoryName: String,
    citySlug: { type: String, required: true }, // canonical location slug, "state/city"
    listings: { type: Number, required: true },
    shops: { type: Number, required: true },
    inStock: { type: Number, required: true },
    priceMin: Number,
    priceP25: Number,
    priceMedian: Number,
    priceP75: Number,
    priceMax: Number,
  },
  { versionKey: false }
);

marketDailyStatSchema.index({ day: 1, catalogSubcategoryId: 1, citySlug: 1 }, { unique: true });
marketDailyStatSchema.index({ catalogSubcategoryId: 1, day: 1 });

export default mongoose.model('MarketDailyStat', marketDailyStatSchema);
