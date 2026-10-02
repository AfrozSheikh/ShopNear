import catchAsync from '../utils/catchAsync.js';
import comparisonService from '../services/comparisonService.js';

// Comparisons change only when listings do; a minute of shared caching keeps
// repeat views (and the Next.js server render) off the database.
const PUBLIC_CACHE = 'public, max-age=60, stale-while-revalidate=300';

/** GET /api/v1/compare/:type/:segment — e.g. /compare/products/a-vs-b */
export const getComparison = catchAsync(async (req, res) => {
  const comparison = await comparisonService.compare(req.params.type, req.params.segment);
  res.set('Cache-Control', PUBLIC_CACHE);
  res.status(200).json({ status: 'success', data: comparison });
});

/** GET /api/v1/compare/popular?productId=…|subcategoryId=…&limit=… */
export const getPopularComparisons = catchAsync(async (req, res) => {
  const comparisons = await comparisonService.popular({
    productId: req.query.productId,
    subcategoryId: req.query.subcategoryId,
    limit: req.query.limit,
  });
  res.set('Cache-Control', PUBLIC_CACHE);
  res.status(200).json({ status: 'success', data: { comparisons } });
});
