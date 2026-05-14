import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import SearchService from '../services/searchService.js';

export const searchShops = catchAsync(async (req, res, next) => {
  const { lat, lng } = req.query;
  const q = req.query.q || ''; // Text search if query provided

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await SearchService.searchShops(
    q,
    parseFloat(lat),
    parseFloat(lng),
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const searchProducts = catchAsync(async (req, res, next) => {
  const q = req.query.q || '';
  const { lat, lng } = req.query;

  // q is optional for discovery near a location

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await SearchService.searchProducts(
    q,
    parseFloat(lat),
    parseFloat(lng),
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const combinedSearch = catchAsync(async (req, res, next) => {
  const q = req.query.q || '';
  const { lat, lng } = req.query;

  // q is optional for discovery near a location

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const result = await SearchService.combinedSearch(
    q,
    parseFloat(lat),
    parseFloat(lng),
    req.query
  );

  res.status(200).json({
    status: 'success',
    data: result,
  });
});

export const getSuggestions = catchAsync(async (req, res, next) => {
  const q = req.query.q || '';
  const { lat, lng } = req.query;

  // q is optional for suggestions near a location

  if (!lat || !lng) {
    return next(new AppError('Please provide latitude and longitude', 400));
  }

  const suggestions = await SearchService.getSuggestions(
    q,
    parseFloat(lat),
    parseFloat(lng),
    req.query.limit ? parseInt(req.query.limit) : 5,
    req.query.radius ? parseFloat(req.query.radius) : 10
  );

  res.status(200).json({
    status: 'success',
    data: { suggestions },
  });
});

export const getPopularSearches = catchAsync(async (req, res, next) => {
  const popular = await SearchService.getPopularSearches(
    req.query.limit ? parseInt(req.query.limit) : 10
  );

  res.status(200).json({
    status: 'success',
    data: { popular },
  });
});