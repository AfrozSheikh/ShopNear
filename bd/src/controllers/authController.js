import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import AuthService from '../services/authService.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import { SHOP_STATUS } from '../config/constants.js';
import { sanitizeObject } from '../utils/validators.js';
import { parseLatLng } from '../utils/geocoding.js';

const USER_SELECT = '-password -refreshToken -emailOTP';

const getFavoriteShopIds = (favoriteShops = []) =>
  favoriteShops.map((favorite) => favorite.shop?.toString?.() || favorite.shop).filter(Boolean);

export const register = catchAsync(async (req, res, next) => {
  const sanitizedData = sanitizeObject(req.body);
  const result = await AuthService.register(sanitizedData);

  res.status(201).json({
    status: 'success',
    message: 'Registration successful. Please verify your email.',
    data: result,
  });
});

export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  const result = await AuthService.login(email, password);

  res.status(200).json({
    status: 'success',
    message: 'Login successful',
    data: result,
  });
});

export const verifyEmail = catchAsync(async (req, res, next) => {
  const { email, otp } = req.body;

  const user = await AuthService.verifyEmail(email, otp);

  res.status(200).json({
    status: 'success',
    message: 'Email verified successfully',
    data: { user },
  });
});

export const resendOTP = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  await AuthService.resendOTP(email);

  res.status(200).json({
    status: 'success',
    message: 'OTP resent successfully',
  });
});

export const refreshToken = catchAsync(async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return next(new AppError('Please provide refresh token', 400));
  }

  const tokens = await AuthService.refreshAccessToken(refreshToken);

  res.status(200).json({
    status: 'success',
    data: tokens,
  });
});

export const logout = catchAsync(async (req, res, next) => {
  await AuthService.logout(req.user.id);

  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully',
  });
});

export const forgotPassword = catchAsync(async (req, res, next) => {
  const { email } = req.body;

  await AuthService.forgotPassword(email);

  res.status(200).json({
    status: 'success',
    message: 'If an account exists, a password reset OTP has been sent to the email address',
  });
});

export const verifyPasswordResetOTP = catchAsync(async (req, res, next) => {
  const { email, otp } = req.body;

  const resetToken = await AuthService.verifyPasswordResetOTP(email, otp);

  res.status(200).json({
    status: 'success',
    message: 'OTP verified successfully',
    data: { resetToken },
  });
});

export const resetPassword = catchAsync(async (req, res, next) => {
  const { token, password } = req.body;

  await AuthService.resetPassword(token, password);

  res.status(200).json({
    status: 'success',
    message: 'Password reset successful',
  });
});

export const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  await AuthService.changePassword(req.user.id, currentPassword, newPassword);

  res.status(200).json({
    status: 'success',
    message: 'Password changed successfully',
  });
});

export const getMe = catchAsync(async (req, res, next) => {
  res.status(200).json({
    status: 'success',
    data: { user: req.user },
  });
});

export const updateProfile = catchAsync(async (req, res, next) => {
  const { fullName, phone } = sanitizeObject(req.body);

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { fullName, phone },
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    status: 'success',
    data: { user },
  });
});

// ──────────────── Address CRUD ────────────────

export const getAddresses = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('addresses');

  res.status(200).json({
    status: 'success',
    data: { addresses: user.addresses || [] },
  });
});

export const addAddress = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);

  if (user.addresses.length >= 5) {
    return next(new AppError('Maximum 5 addresses allowed. Please delete one first.', 400));
  }

  const { label, street, area, city, state, pincode, isDefault } = sanitizeObject(req.body);
  const location = parseLatLng(req.body.location);

  if (!street || !city || !state || !pincode) {
    return next(new AppError('Street, city, state, and pincode are required', 400));
  }

  // If this is the first address or marked as default, ensure only one default
  const shouldBeDefault = isDefault || user.addresses.length === 0;

  if (shouldBeDefault) {
    user.addresses.forEach((addr) => { addr.isDefault = false; });
  }

  user.addresses.push({
    label: label || 'Home',
    street,
    area: typeof area === 'string' && area ? area : undefined,
    city,
    state,
    pincode,
    location,
    isDefault: shouldBeDefault,
  });

  await user.save({ validateModifiedOnly: true });

  res.status(201).json({
    status: 'success',
    message: 'Address added successfully',
    data: { addresses: user.addresses },
  });
});

export const updateAddress = catchAsync(async (req, res, next) => {
  const { addressId } = req.params;
  const user = await User.findById(req.user.id);

  const address = user.addresses.id(addressId);
  if (!address) {
    return next(new AppError('Address not found', 404));
  }

  const { label, street, area, city, state, pincode, isDefault } = sanitizeObject(req.body);

  if (label) address.label = label;
  if (street) address.street = street;
  if (typeof area === 'string') address.area = area || undefined;
  if (city) address.city = city;
  if (state) address.state = state;
  if (pincode) address.pincode = pincode;
  const location = parseLatLng(req.body.location);
  if (location) address.location = location;

  if (isDefault) {
    user.addresses.forEach((addr) => { addr.isDefault = false; });
    address.isDefault = true;
  }

  await user.save({ validateModifiedOnly: true });

  res.status(200).json({
    status: 'success',
    message: 'Address updated successfully',
    data: { addresses: user.addresses },
  });
});

export const deleteAddress = catchAsync(async (req, res, next) => {
  const { addressId } = req.params;
  const user = await User.findById(req.user.id);

  const address = user.addresses.id(addressId);
  if (!address) {
    return next(new AppError('Address not found', 404));
  }

  const wasDefault = address.isDefault;
  user.addresses.pull(addressId);

  // If deleted address was default and others remain, make the first one default
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save({ validateModifiedOnly: true });

  res.status(200).json({
    status: 'success',
    message: 'Address deleted successfully',
    data: { addresses: user.addresses },
  });
});

export const getFavoriteShops = catchAsync(async (req, res, next) => {
  const limit = Number.parseInt(req.query.limit, 10);
  const user = await User.findById(req.user.id)
    .select('favoriteShops')
    .populate({
      path: 'favoriteShops.shop',
      select: 'name description address location businessCategory rating totalRatings images isDeliveryAvailable isActive status',
    });

  const favoriteShops = (user.favoriteShops || [])
    .filter(
      (favorite) =>
        favorite.shop &&
        favorite.shop.isActive !== false &&
        favorite.shop.status === SHOP_STATUS.APPROVED
    )
    .sort((left, right) => new Date(right.addedAt) - new Date(left.addedAt))
    .map((favorite) => ({
      _id: favorite._id,
      addedAt: favorite.addedAt,
      shop: favorite.shop,
    }));

  const limitedFavoriteShops = Number.isInteger(limit) && limit > 0
    ? favoriteShops.slice(0, limit)
    : favoriteShops;

  res.status(200).json({
    status: 'success',
    data: {
      favoriteShops: limitedFavoriteShops,
      favoriteShopIds: limitedFavoriteShops.map((favorite) => favorite.shop._id.toString()),
    },
  });
});

export const addFavoriteShop = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;

  const shop = await Shop.findOne({
    _id: shopId,
    isActive: true,
    status: SHOP_STATUS.APPROVED,
  }).select('_id name');

  if (!shop) {
    return next(new AppError('Shop not found or unavailable', 404));
  }

  const user = await User.findById(req.user.id);
  const favoriteShopIds = getFavoriteShopIds(user.favoriteShops);

  if (!favoriteShopIds.includes(shopId)) {
    user.favoriteShops.push({
      shop: shopId,
      addedAt: new Date(),
    });
    await user.save({ validateModifiedOnly: true });
  }

  const updatedUser = await User.findById(req.user.id).select(USER_SELECT);

  res.status(200).json({
    status: 'success',
    message: `${shop.name} added to favorites`,
    data: {
      user: updatedUser,
      favoriteShopIds: getFavoriteShopIds(updatedUser.favoriteShops),
    },
  });
});

export const removeFavoriteShop = catchAsync(async (req, res, next) => {
  const { shopId } = req.params;
  const user = await User.findById(req.user.id);

  const originalCount = user.favoriteShops.length;
  user.favoriteShops = user.favoriteShops.filter(
    (favorite) => (favorite.shop?.toString?.() || favorite.shop) !== shopId
  );

  if (user.favoriteShops.length !== originalCount) {
    await user.save({ validateModifiedOnly: true });
  }

  const updatedUser = await User.findById(req.user.id).select(USER_SELECT);

  res.status(200).json({
    status: 'success',
    message: 'Shop removed from favorites',
    data: {
      user: updatedUser,
      favoriteShopIds: getFavoriteShopIds(updatedUser.favoriteShops),
    },
  });
});
