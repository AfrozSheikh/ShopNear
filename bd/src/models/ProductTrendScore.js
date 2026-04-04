import mongoose from 'mongoose';

/**
 * ProductTrendScore — pre-computed trending scores.
 *
 * Designed for scale:
 *   • Scores are computed by a background job (every 15 min) via aggregation.
 *   • API reads hit indexed fields only — no on-the-fly joins.
 *   • All frequently-read product/shop fields are denormalised here so the
 *     hot read path never touches the Product or Shop collections.
 *   • 2dsphere index on shopLocation enables geo-filtered area trending.
 */
const productTrendScoreSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shop',
      required: true,
    },

    // ── Denormalised product fields (zero joins on hot read path) ──────────────
    productName:     { type: String, required: true },
    productImages:   [{ url: String, isPrimary: Boolean }],
    productPrice:    { type: Number, default: 0 },
    productMrp:      { type: Number, default: 0 },
    productCategory: String,

    // ── Denormalised shop fields ───────────────────────────────────────────────
    shopName:    { type: String, required: true },
    shopRating:  { type: Number, default: 0 },
    shopCity:    String,
    shopPincode: String,
    shopLocation: {
      type:        { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], index: false },
    },

    // ── Inventory snapshot (refreshed each compute cycle) ─────────────────────
    isInStock:    { type: Boolean, default: false },
    availableQty: { type: Number,  default: 0 },

    // ── Raw signal counters ───────────────────────────────────────────────────
    signals: {
      ordersLast1h:  { type: Number, default: 0 },
      ordersLast24h: { type: Number, default: 0 },
      ordersLast7d:  { type: Number, default: 0 },
      ordersLast30d: { type: Number, default: 0 },
      revenue7d:     { type: Number, default: 0 },
      orderVelocity: { type: Number, default: 0 }, // orders / hour (last 24 h)
      lastOrderAt:   Date,
    },

    // ── Composite, time-decayed trending score (higher = trending more) ───────
    globalScore: { type: Number, default: 0 },

    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// ── Indexes ───────────────────────────────────────────────────────────────────
// Unique per product-shop pair
productTrendScoreSchema.index({ product: 1, shop: 1 }, { unique: true });
// Geo queries (area trending)
productTrendScoreSchema.index({ shopLocation: '2dsphere' });
// Platform-wide trending reads
productTrendScoreSchema.index({ globalScore: -1 });
productTrendScoreSchema.index({ globalScore: -1, isInStock: 1 });
// City / pincode filtered trending (future use)
productTrendScoreSchema.index({ shopCity: 1, globalScore: -1 });
productTrendScoreSchema.index({ shopPincode: 1, globalScore: -1 });
// Staleness detection
productTrendScoreSchema.index({ computedAt: -1 });

const ProductTrendScore = mongoose.model('ProductTrendScore', productTrendScoreSchema);

export default ProductTrendScore;
