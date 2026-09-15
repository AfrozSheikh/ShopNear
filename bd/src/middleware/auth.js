import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import { USER_ROLES } from '../config/constants.js';

export const protect = catchAsync(async (req, res, next) => {
  let token;

  // Get token from header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('Please log in to access this resource', 401));
  }

  try {
    // Verify token — pin the algorithm and reject a refresh token used as an
    // access token (they are signed with different secrets, but the type claim
    // is a cheap extra guard).
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (decoded.type && decoded.type !== 'access') {
      return next(new AppError('Invalid token. Please log in again', 401));
    }

    // Check if user still exists
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new AppError('User no longer exists', 401));
    }

    // Check if user is active
    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated', 401));
    }

    // Check if password was changed after token was issued
    if (user.passwordChangedAt) {
      const changedTimestamp = parseInt(
        user.passwordChangedAt.getTime() / 1000,
        10
      );
      if (decoded.iat < changedTimestamp) {
        return next(
          new AppError('Password recently changed. Please log in again', 401)
        );
      }
    }

    // Grant access
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token. Please log in again', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired. Please log in again', 401));
    }
    return next(new AppError('Authentication failed', 401));
  }
});

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403)
      );
    }
    next();
  };
};

export const restrictToShopOwner = catchAsync(async (req, res, next) => {
  if (req.user.role !== USER_ROLES.SHOP_OWNER && req.user.role !== USER_ROLES.ADMIN) {
    return next(new AppError('Only shop owners can access this resource', 403));
  }
  next();
});

export const optionalAuth = catchAsync(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (user && user.isActive) {
        req.user = user;
      }
    } catch (error) {
      // Silent fail - just continue without user
    }
  }
  next();
});

// Middleware to check shop ownership
export const checkShopOwnership = catchAsync(async (req, res, next) => {
  const shopId = req.params.shopId || req.params.id;
  
  if (!shopId) {
    return next();
  }

  // Admin can access all shops
  if (req.user.role === USER_ROLES.ADMIN) {
    return next();
  }

  const Shop = (await import('../models/Shop.js')).default;
  const shop = await Shop.findById(shopId);

  if (!shop) {
    return next(new AppError('Shop not found', 404));
  }

  if (shop.owner.toString() !== req.user.id) {
    return next(new AppError('You do not own this shop', 403));
  }

  req.shop = shop;
  next();
});
