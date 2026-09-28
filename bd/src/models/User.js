import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OTP_EXPIRY, USER_ROLES } from '../config/constants.js';

// OTPs are stored only as a SHA-256 hash, and compared in constant time.
const hashOTP = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');
const OTP_MAX_ATTEMPTS = 5;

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
      code: String, // SHA-256 hash of the OTP, never the plain code
      expiresAt: Date,
      attempts: { type: Number, default: 0 },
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
        // Locality / neighbourhood, e.g. "CIDCO". Optional.
        area: {
          type: String,
          trim: true,
          maxlength: 200,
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
        // Map pin for this address. Optional; used to check a shop's delivery radius.
        location: {
          lat: { type: Number, min: -90, max: 90 },
          lng: { type: Number, min: -180, max: 180 },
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
    toJSON: {
      virtuals: true,
      // Never serialize security-sensitive fields, even if a controller returns
      // a User document directly (e.g. GET /auth/me returns req.user).
      transform(doc, ret) {
        delete ret.password;
        delete ret.emailOTP;
        delete ret.refreshToken;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.passwordChangedAt;
        delete ret.loginAttempts;
        delete ret.lockUntil;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

// Shared sanitizer for response bodies built from user.toObject() (which does not
// run the toJSON transform). Keeps a single source of truth for what is private.
const SENSITIVE_USER_FIELDS = [
  'password',
  'emailOTP',
  'refreshToken',
  'passwordResetToken',
  'passwordResetExpires',
  'passwordChangedAt',
  'loginAttempts',
  'lockUntil',
];
export const sanitizeUser = (user) => {
  if (!user) return user;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  for (const field of SENSITIVE_USER_FIELDS) delete obj[field];
  return obj;
};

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

// Generate email OTP. Returns the plain code (to email) but stores only its hash.
userSchema.methods.generateEmailOTP = function () {
  const otp = crypto.randomInt(100000, 1000000).toString();
  this.emailOTP = {
    code: hashOTP(otp),
    expiresAt: new Date(Date.now() + OTP_EXPIRY),
    attempts: 0,
  };
  return otp;
};

// Constant-time OTP check with an attempt limit; the code is burned after too
// many wrong guesses. Returns true only on an exact, unexpired match.
userSchema.methods.checkEmailOTP = function (otp) {
  const stored = this.emailOTP;
  if (!stored || !stored.code || !stored.expiresAt) return false;
  if (stored.expiresAt <= new Date()) return false;
  if ((stored.attempts || 0) >= OTP_MAX_ATTEMPTS) return false;

  const expected = Buffer.from(stored.code);
  const actual = Buffer.from(hashOTP(otp));
  const match = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  if (!match) {
    this.emailOTP.attempts = (stored.attempts || 0) + 1;
    return false;
  }
  return true;
};

userSchema.methods.isVerificationWindowExpired = function () {
  return !this.isEmailVerified && this.createdAt && (Date.now() - this.createdAt.getTime()) >= OTP_EXPIRY;
};

// Verify email OTP (email-verification flow). Uses the hardened check above.
userSchema.methods.verifyEmailOTP = function (otp) {
  if (this.checkEmailOTP(otp)) {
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
