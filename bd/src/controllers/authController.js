import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import AuthService from '../services/authService.js';
import { sanitizeObject } from '../utils/validators.js';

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

  const resetToken = await AuthService.forgotPassword(email);

  // In production, send email with reset token
  // For development, return token
  res.status(200).json({
    status: 'success',
    message: 'Password reset email sent',
    ...(process.env.NODE_ENV === 'development' && { resetToken }),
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