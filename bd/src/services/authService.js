import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import User, { sanitizeUser } from '../models/User.js';
import AppError from '../utils/AppError.js';
import EmailService from './emailService.js';
import logger from '../utils/logger.js';
import { OTP_EXPIRY, REFRESH_TOKEN_EXPIRY, USER_ROLES } from '../config/constants.js';

class AuthService {
  constructor() {
    this.emailService = EmailService;
  }

  async purgeExpiredUnverifiedUser(user) {
    if (!user || user.isEmailVerified || typeof user.isVerificationWindowExpired !== 'function') {
      return false;
    }

    if (!user.isVerificationWindowExpired()) {
      return false;
    }

    await User.deleteOne({ _id: user._id, isEmailVerified: false });
    return true;
  }

  /**
   * Generate JWT access and refresh tokens
   * @param {string} userId - User ID
   * @returns {Object} Access and refresh tokens
   */
  generateTokens(userId) {
    if (!userId) {
      throw new AppError('User ID is required for token generation', 500);
    }

    const accessToken = jwt.sign(
      { 
        id: userId,
        type: 'access' 
      }, 
      process.env.JWT_SECRET, 
      { 
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
        algorithm: 'HS256'
      }
    );

    const refreshToken = jwt.sign(
      { 
        id: userId,
        type: 'refresh' 
      }, 
      process.env.JWT_REFRESH_SECRET, 
      { 
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
        algorithm: 'HS256'
      }
    );

    return { accessToken, refreshToken };
  }

  /**
   * Save refresh token to user document
   * @param {string} userId - User ID
   * @param {string} refreshToken - Refresh token
   */
  // Store only a hash of the refresh token, so a database read cannot yield a
  // usable session token.
  hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  async saveRefreshToken(userId, refreshToken) {
    try {
      const expiresAt = new Date(Date.now() + REFRESH_TOKEN_EXPIRY);

      await User.findByIdAndUpdate(userId, {
        refreshToken: {
          token: this.hashToken(refreshToken),
          expiresAt,
        },
      });
    } catch (error) {
      console.error('Error saving refresh token:', error);
      throw new AppError('Failed to save refresh token', 500);
    }
  }

  /**
   * Register new user
   * @param {Object} userData - User registration data
   * @returns {Object} User data and tokens
   */
  async register(userData) {
    try {
      const { email, password, fullName, phone, role = USER_ROLES.CUSTOMER } = userData;

      // Validate required fields
      if (!email || !password || !fullName || !phone) {
        throw new AppError('All fields are required', 400);
      }

      // Check if user exists
      const existingUser = await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
      if (await this.purgeExpiredUnverifiedUser(existingUser)) {
        return this.register(userData);
      }

      if (existingUser) {
        throw new AppError('User already exists with this email', 400);
      }

      // Create user
      const user = await User.create({
        email: email.toLowerCase(),
        password,
        fullName: fullName.trim(),
        phone,
        role,
        isEmailVerified: false,
        isActive: true,
        loginAttempts: 0,
      });

      // Generate and send OTP
      const otp = user.generateEmailOTP();
      await user.save({ validateBeforeSave: false });
      
      // Send OTP email (don't await to not block response). Log both outcomes
      // through winston: a silent failure here leaves the user stranded on the
      // verify screen with no way to tell why the code never arrived.
      this.emailService
        .sendOTPEmail(user.email, otp)
        .then(() => {
          logger.info(`[Auth] OTP email accepted by mail server for ${user.email}`);
        })
        .catch((error) => {
          logger.error(
            `[Auth] OTP email FAILED for ${user.email}: ${error.message}. ` +
            'Run: node scripts/testEmail.js <address> to diagnose.'
          );
        });

      // Generate tokens
      const { accessToken, refreshToken } = this.generateTokens(user._id);
      await this.saveRefreshToken(user._id, refreshToken);

      const userResponse = sanitizeUser(user);

      return {
        user: userResponse,
        accessToken,
        refreshToken,
        expiresIn: 15 * 60, // 15 minutes in seconds
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Registration error:', error);
      throw new AppError('Registration failed. Please try again.', 500);
    }
  }

  /**
   * Login user
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Object} User data and tokens
   */
  async login(email, password) {
    try {
      if (!email || !password) {
        throw new AppError('Please provide email and password', 400);
      }

      // Check if user exists
      const user = await User.findOne({ email: email.toLowerCase() })
        .select('+password +loginAttempts +lockUntil +refreshToken');

      if (await this.purgeExpiredUnverifiedUser(user)) {
        throw new AppError('Your signup expired because the email was not verified within 10 minutes. Please register again.', 401);
      }

      // Generic message for unknown-email and wrong-password so an attacker
      // cannot tell whether an email is registered (account enumeration).
      if (!user) {
        throw new AppError('Invalid email or password', 401);
      }

      // Check if user is active
      if (!user.isActive) {
        throw new AppError('Your account has been deactivated. Please contact support.', 401);
      }

      // Check if email is verified
      if (!user.isEmailVerified) {
        throw new AppError('Please verify your email before logging in', 401);
      }

      // Check if account is locked
      if (user.isLocked()) {
        const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 60000);
        throw new AppError(`Account temporarily locked. Try again in ${lockTimeRemaining} minutes`, 401);
      }

      // Check password
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        await user.incrementLoginAttempts();
        
        // Check if account just got locked
        const updatedUser = await User.findById(user._id).select('+lockUntil');
        if (updatedUser.isLocked()) {
          throw new AppError('Too many failed attempts. Account locked for 1 hour.', 401);
        }
        
        throw new AppError('Invalid email or password', 401);
      }

      // Reset login attempts on successful login
      user.loginAttempts = 0;
      user.lockUntil = undefined;
      user.lastLoginAt = new Date();
      await user.save({ validateBeforeSave: false });

      // Generate tokens
      const { accessToken, refreshToken } = this.generateTokens(user._id);
      await this.saveRefreshToken(user._id, refreshToken);

      const userResponse = sanitizeUser(user);

      return {
        user: userResponse,
        accessToken,
        refreshToken,
        expiresIn: 15 * 60, // 15 minutes in seconds
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Login error:', error);
      throw new AppError('Login failed. Please try again.', 500);
    }
  }

  /**
   * Verify email OTP
   * @param {string} email - User email
   * @param {string} otp - OTP code
   * @returns {Object} Verified user
   */
  async verifyEmail(email, otp) {
    try {
      if (!email || !otp) {
        throw new AppError('Email and OTP are required', 400);
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (await this.purgeExpiredUnverifiedUser(user)) {
        throw new AppError('Your signup expired because the email was not verified within 10 minutes. Please register again.', 400);
      }

      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (user.isEmailVerified) {
        throw new AppError('Email already verified', 400);
      }

      const isValid = user.verifyEmailOTP(otp);
      if (!isValid) {
        throw new AppError('Invalid or expired OTP', 400);
      }

      await user.save({ validateBeforeSave: false });

      // Send welcome email
      this.emailService.sendWelcomeEmail(user.email, user.fullName).catch(error => {
        logger.error(`[Auth] Failed to send welcome email to ${user.email}: ${error.message}`);
      });

      return sanitizeUser(user);
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Email verification error:', error);
      throw new AppError('Email verification failed', 500);
    }
  }

  /**
   * Resend OTP
   * @param {string} email - User email
   */
  async resendOTP(email) {
    try {
      if (!email) {
        throw new AppError('Email is required', 400);
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (await this.purgeExpiredUnverifiedUser(user)) {
        throw new AppError('Your signup expired because the email was not verified within 10 minutes. Please register again.', 400);
      }

      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (user.isEmailVerified) {
        throw new AppError('Email already verified', 400);
      }

      // Check if previous OTP is still valid (rate limiting)
      if (user.emailOTP?.expiresAt > new Date()) {
        const timeRemaining = Math.ceil((user.emailOTP.expiresAt - Date.now()) / 60000);
        throw new AppError(`Please wait ${timeRemaining} minutes before requesting new OTP`, 429);
      }

      const otp = user.generateEmailOTP();
      await user.save({ validateBeforeSave: false });

      await this.emailService.sendOTPEmail(user.email, otp);

      return true;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Resend OTP error:', error);
      throw new AppError('Failed to resend OTP', 500);
    }
  }

  /**
   * Refresh access token
   * @param {string} refreshToken - Refresh token
   * @returns {Object} New tokens
   */
  async refreshAccessToken(refreshToken) {
    try {
      if (!refreshToken) {
        throw new AppError('Refresh token is required', 400);
      }

      // Verify refresh token (pin algorithm, require the refresh type)
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
      if (decoded.type && decoded.type !== 'refresh') {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      // Find user with this refresh token (compared against the stored hash)
      const user = await User.findOne({
        _id: decoded.id,
        'refreshToken.token': this.hashToken(refreshToken),
        'refreshToken.expiresAt': { $gt: new Date() },
        isActive: true,
      });

      if (!user) {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      // Generate new tokens
      const tokens = this.generateTokens(user._id);
      
      // Save new refresh token
      await this.saveRefreshToken(user._id, tokens.refreshToken);

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: 15 * 60, // 15 minutes in seconds
      };
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        throw new AppError('Invalid or expired refresh token', 401);
      }
      if (error instanceof AppError) throw error;
      console.error('Token refresh error:', error);
      throw new AppError('Failed to refresh token', 500);
    }
  }

  /**
   * Logout user
   * @param {string} userId - User ID
   */
  async logout(userId) {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      await User.findByIdAndUpdate(userId, {
        $unset: { refreshToken: 1 },
      });

      return true;
    } catch (error) {
      console.error('Logout error:', error);
      throw new AppError('Logout failed', 500);
    }
  }

  /**
   * Forgot password - generate reset token
   * @param {string} email - User email
   * @returns {string} Reset token
   */
  async forgotPassword(email) {
    try {
      if (!email) {
        throw new AppError('Email is required', 400);
      }

      const user = await User.findOne({ email: email.toLowerCase() });
      if (await this.purgeExpiredUnverifiedUser(user)) {
        return null;
      }

      if (!user || !user.isActive || !user.isEmailVerified) {
        return null;
      }

      const otp = user.generateEmailOTP();
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;

      await user.save({ validateBeforeSave: false });

      await this.emailService.sendPasswordResetOTPEmail(user.email, otp);

      return true;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Forgot password error:', error);
      throw new AppError('Failed to process password reset request', 500);
    }
  }

  /**
   * Verify password reset OTP and issue a short-lived reset token
   * @param {string} email - User email
   * @param {string} otp - Password reset OTP
   * @returns {string} Reset token
   */
  async verifyPasswordResetOTP(email, otp) {
    try {
      if (!email || !otp) {
        throw new AppError('Email and OTP are required', 400);
      }

      const user = await User.findOne({
        email: email.toLowerCase(),
        isActive: true,
        isEmailVerified: true,
      });

      // Constant-time, attempt-limited check. A wrong guess increments the
      // attempt counter (persisted below) and burns the code after 5 tries.
      const isValidOTP = user ? user.checkEmailOTP(otp) : false;

      if (!isValidOTP) {
        if (user) await user.save({ validateBeforeSave: false });
        throw new AppError('Invalid or expired OTP', 400);
      }

      const resetToken = crypto.randomBytes(32).toString('hex');

      user.emailOTP = undefined;
      user.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');
      user.passwordResetExpires = Date.now() + OTP_EXPIRY;

      await user.save({ validateBeforeSave: false });

      return resetToken;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Verify password reset OTP error:', error);
      throw new AppError('Failed to verify password reset OTP', 500);
    }
  }

  /**
   * Reset password
   * @param {string} token - Reset token
   * @param {string} newPassword - New password
   */
  async resetPassword(token, newPassword) {
    try {
      if (!token || !newPassword) {
        throw new AppError('Token and new password are required', 400);
      }

      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() },
      });

      if (!user) {
        throw new AppError('Invalid or expired reset token', 400);
      }

      // Update password
      user.password = newPassword;
      user.emailOTP = undefined;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      user.passwordChangedAt = new Date();

      await user.save();

      // Invalidate all refresh tokens
      user.refreshToken = undefined;
      await user.save({ validateBeforeSave: false });

      // Send confirmation email
      await this.emailService.sendPasswordChangeConfirmation(user.email);

      return true;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Reset password error:', error);
      throw new AppError('Failed to reset password', 500);
    }
  }

  /**
   * Change password (authenticated user)
   * @param {string} userId - User ID
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      if (!currentPassword || !newPassword) {
        throw new AppError('Current password and new password are required', 400);
      }

      const user = await User.findById(userId).select('+password');
      if (!user) {
        throw new AppError('User not found', 404);
      }

      const isPasswordValid = await user.comparePassword(currentPassword);
      if (!isPasswordValid) {
        throw new AppError('Current password is incorrect', 401);
      }

      // Check if new password is same as old
      if (currentPassword === newPassword) {
        throw new AppError('New password must be different from current password', 400);
      }

      user.password = newPassword;
      user.passwordChangedAt = new Date();
      await user.save();

      // Invalidate all refresh tokens (force re-login)
      user.refreshToken = undefined;
      await user.save({ validateBeforeSave: false });

      // Send confirmation email
      await this.emailService.sendPasswordChangeConfirmation(user.email);

      return true;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Change password error:', error);
      throw new AppError('Failed to change password', 500);
    }
  }

  /**
   * Validate token
   * @param {string} token - JWT token
   * @returns {Object} Decoded token payload
   */
  validateToken(token) {
    try {
      if (!token) {
        throw new AppError('Token is required', 400);
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded;
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        throw new AppError('Invalid token', 401);
      }
      if (error.name === 'TokenExpiredError') {
        throw new AppError('Token expired', 401);
      }
      throw new AppError('Token validation failed', 401);
    }
  }

  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Object} User profile
   */
  async getProfile(userId) {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const user = await User.findById(userId)
        .select('-password -refreshToken -emailOTP -loginAttempts -lockUntil')
        .lean();

      if (!user) {
        throw new AppError('User not found', 404);
      }

      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Get profile error:', error);
      throw new AppError('Failed to get user profile', 500);
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Profile update data
   * @returns {Object} Updated user
   */
  async updateProfile(userId, updateData) {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const { fullName, phone } = updateData;

      const user = await User.findByIdAndUpdate(
        userId,
        { 
          fullName: fullName?.trim(), 
          phone 
        },
        { new: true, runValidators: true }
      ).select('-password -refreshToken -emailOTP -loginAttempts -lockUntil');

      if (!user) {
        throw new AppError('User not found', 404);
      }

      return user;
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Update profile error:', error);
      throw new AppError('Failed to update profile', 500);
    }
  }
}

export default new AuthService();
