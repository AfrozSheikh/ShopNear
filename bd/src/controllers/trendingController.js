import catchAsync from '../utils/catchAsync.js';
import trendingService from '../services/trendingService.js';

/**
 * GET /api/v1/trending
 * Query params:
 *   lat, lng     – user coordinates (required for area trending)
 *   radius       – km (default 25)
 *   limit        – items per bucket, max 20 (default 4 → 4 area + 4 platform = 8 total)
 */
export const getTrending = catchAsync(async (req, res) => {
  const { lat, lng, radius = 25, limit = 4 } = req.query;
  const parsedLimit  = Math.min(Math.max(parseInt(limit) || 4, 1), 20);
  const parsedRadius = Math.min(parseFloat(radius) || 25, 25);

  const hasLocation = lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng));

  // Both buckets run in parallel for performance
  const [area, platform] = await Promise.all([
    hasLocation
      ? trendingService.getAreaTrending(parseFloat(lat), parseFloat(lng), parsedRadius, parsedLimit)
      : Promise.resolve([]),
    trendingService.getPlatformTrending(parsedLimit),
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      area,
      platform,
      meta: {
        hasLocation,
        radius: parsedRadius,
        computedAt: new Date().toISOString(),
      },
    },
  });
});

/**
 * POST /api/v1/trending/compute  (admin only)
 * Manually trigger a score recomputation cycle (useful for seeding/testing).
 */
export const triggerCompute = catchAsync(async (req, res) => {
  // Fire-and-forget — don't wait for completion; respond immediately
  trendingService.computeAndStoreTrendScores().catch(() => {});
  res.status(202).json({
    status: 'success',
    message: 'Trend score computation triggered.',
  });
});
