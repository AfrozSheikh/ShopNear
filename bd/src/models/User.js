import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { OTP_EXPIRY, USER_ROLES } from '../config/constants.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\+?[0-9]{10,15}$/, 'Please provide a valid phone number (10-15 digits, optional +)'],
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      default: USER_ROLES.CUSTOMER,
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailOTP: {
      code: String,
      expiresAt: Date,
    },
    refreshToken: {
      token: String,
      expiresAt: Date,
    },
    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLoginAt: Date,
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: Date,
    addresses: [
      {
        label: {
          type: String,
          enum: ['Home', 'Work', 'Other'],
          default: 'Home',
        },
        street: {
          type: String,
          required: true,
          trim: true,
        },
        city: {
          type: String,
          required: true,
          trim: true,
        },
        state: {
          type: String,
          required: true,
          trim: true,
        },
        pincode: {
          type: String,
          required: true,
          trim: true,
          match: [/^[0-9]{6}$/, 'Please provide a valid 6-digit pincode'],
        },
        isDefault: {
          type: Boolean,
          default: false,
        },
      },
    ],
    favoriteShops: [
      {
        shop: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Shop',
          required: true,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
userSchema.index({ email: 1, isActive: 1 });
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ 'favoriteShops.shop': 1 });
userSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: Math.floor(OTP_EXPIRY / 1000),
    partialFilterExpression: { isEmailVerified: false },
  }
);

// Virtual for shops (if user is shop owner)
userSchema.virtual('shops', {
  ref: 'Shop',
  localField: '_id',
  foreignField: 'owner',
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    
    if (this.isNew) {
      this.passwordChangedAt = null;
    } else {
      this.passwordChangedAt = new Date();
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate email OTP
userSchema.methods.generateEmailOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailOTP = {
    code: otp,
    expiresAt: new Date(Date.now() + OTP_EXPIRY),
  };
  return otp;
};

userSchema.methods.isVerificationWindowExpired = function () {
  return !this.isEmailVerified && this.createdAt && (Date.now() - this.createdAt.getTime()) >= OTP_EXPIRY;
};

// Verify email OTP
userSchema.methods.verifyEmailOTP = function (otp) {
  if (
    this.emailOTP &&
    this.emailOTP.code === otp &&
    this.emailOTP.expiresAt > new Date()
  ) {
    this.isEmailVerified = true;
    this.emailOTP = undefined;
    return true;
  }
  return false;
};

// Check if user is locked out
userSchema.methods.isLocked = function () {
  return !!(this.lockUntil && this.lockUntil > new Date());
};

// Increment login attempts
userSchema.methods.incrementLoginAttempts = function () {
  if (this.lockUntil && this.lockUntil < new Date()) {
    // Reset if lock has expired
    return this.updateOne({
      $set: { loginAttempts: 1 },
      $unset: { lockUntil: 1 },
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = { lockUntil: new Date(Date.now() + 60 * 60 * 1000) }; // Lock for 1 hour
  }
  return this.updateOne(updates);
};

const User = mongoose.model('User', userSchema);

export default User;
