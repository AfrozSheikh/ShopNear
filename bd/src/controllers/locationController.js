import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import locationService from '../services/locationService.js';

// Location data is cached server-side and dropped whenever a listing changes;
// browsers may reuse a response for a minute.
const cachePublic = (res) => res.set('Cache-Control', 'public, max-age=60');

const pageOf = (req) => (req.query.page ? Number(req.query.page) : 1);

/** GET /api/v1/locations — every state and city that has public listings. */
export const getLocations = catchAsync(async (req, res) => {
  const data = await locationService.getOverview();
  cachePublic(res);
  res.status(200).json({ status: 'success', data });
});

/** GET /api/v1/locations/:state */
export const getStateLocation = catchAsync(async (req, res, next) => {
  const data = await locationService.getStatePage(req.params.state, pageOf(req));
  if (!data) return next(new AppError('Location not found', 404));
  cachePublic(res);
  res.status(200).json({ status: 'success', data });
});

/** GET /api/v1/locations/:state/:city */
export const getCityLocation = catchAsync(async (req, res, next) => {
  const data = await locationService.getCityPage(req.params.state, req.params.city, pageOf(req));
  if (!data) return next(new AppError('Location not found', 404));
  cachePublic(res);
  res.status(200).json({ status: 'success', data });
});

/** GET /api/v1/locations/:state/:city/:category (shop business category) */
export const getCityCategoryLocation = catchAsync(async (req, res, next) => {
  const data = await locationService.getCategoryPage(
    req.params.state, req.params.city, req.params.category, pageOf(req)
  );
  if (!data) return next(new AppError('Location not found', 404));
  cachePublic(res);
  res.status(200).json({ status: 'success', data });
});
