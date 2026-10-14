import catchAsync from '../utils/catchAsync.js';
import locationService from '../services/locationService.js';

// Location data changes only when shops change, and the index is cached for
// minutes, so public responses can be cached briefly too.
const cachePublic = (res) => res.set('Cache-Control', 'public, max-age=300');

export const getLocationIndex = catchAsync(async (req, res) => {
  const data = await locationService.getIndexPage();
  cachePublic(res).status(200).json({ status: 'success', data });
});

export const getStateLocation = catchAsync(async (req, res) => {
  const data = await locationService.getStatePage(req.params.state);
  cachePublic(res).status(200).json({ status: 'success', data });
});

export const getCityLocation = catchAsync(async (req, res) => {
  const data = await locationService.getCityPage(req.params.state, req.params.city);
  cachePublic(res).status(200).json({ status: 'success', data });
});

export const getCategoryLocation = catchAsync(async (req, res) => {
  const { state, city, category } = req.params;
  const data = await locationService.getCategoryPage(state, city, category);
  cachePublic(res).status(200).json({ status: 'success', data });
});

// GET /locations/listings?state=&city=&category=&type=shops|products|services&page=&q=
export const getLocationListings = catchAsync(async (req, res) => {
  const { state, city, category, type, page, q } = req.query;
  const data = await locationService.getListings({ state, city, category, type, page, q });
  if (!q) cachePublic(res);
  res.status(200).json({ status: 'success', data });
});
