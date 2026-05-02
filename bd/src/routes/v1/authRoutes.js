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

// Public routes
router.post('/register', validate(registerValidation), register);
router.post('/login', validate(loginValidation), login);
router.post('/verify-email', validate(verifyOTPValidation), verifyEmail);
router.post('/resend-otp', resendOTP);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', validate(forgotPasswordValidation), forgotPassword);
router.post('/verify-password-reset-otp', validate(verifyPasswordResetOTPValidation), verifyPasswordResetOTP);
router.post('/reset-password', validate(resetPasswordValidation), resetPassword);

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
