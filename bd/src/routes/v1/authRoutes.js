import express from 'express';
import {
  register,
  login,
  verifyEmail,
  resendOTP,
  refreshToken,
  logout,
  forgotPassword,
  verifyPasswordResetOTP,
  resetPassword,
  changePassword,
  getMe,
  updateProfile,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  getFavoriteShops,
  addFavoriteShop,
  removeFavoriteShop,
} from '../../controllers/authController.js';
import { protect } from '../../middleware/auth.js';
import rateLimiters from '../../middleware/rateLimiter.js';
import {
  registerValidation,
  loginValidation,
  verifyOTPValidation,
  forgotPasswordValidation,
  verifyPasswordResetOTPValidation,
  resetPasswordValidation,
  validate,
  shopIdValidation,
} from '../../middleware/validation.js';

const router = express.Router();

// Public routes — brute-force sensitive endpoints are rate limited per IP+email.
router.post('/register', rateLimiters.auth, validate(registerValidation), register);
router.post('/login', rateLimiters.auth, validate(loginValidation), login);
router.post('/verify-email', rateLimiters.otp, validate(verifyOTPValidation), verifyEmail);
router.post('/resend-otp', rateLimiters.otp, resendOTP);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', rateLimiters.auth, validate(forgotPasswordValidation), forgotPassword);
router.post('/verify-password-reset-otp', rateLimiters.otp, validate(verifyPasswordResetOTPValidation), verifyPasswordResetOTP);
router.post('/reset-password', rateLimiters.otp, validate(resetPasswordValidation), resetPassword);

// Protected routes
router.use(protect);
router.post('/logout', logout);
router.post('/change-password', changePassword);
router.get('/me', getMe);
router.patch('/profile', updateProfile);

// Address management routes
router.get('/addresses', getAddresses);
router.post('/addresses', addAddress);
router.patch('/addresses/:addressId', updateAddress);
router.delete('/addresses/:addressId', deleteAddress);

// Favorite shops routes
router.get('/favorites', getFavoriteShops);
router.post('/favorites/:shopId', validate(shopIdValidation), addFavoriteShop);
router.delete('/favorites/:shopId', validate(shopIdValidation), removeFavoriteShop);

export default router;
