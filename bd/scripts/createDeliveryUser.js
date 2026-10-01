/**
 * Creates (or repairs) the delivery operations account that signs in to
 * /delivery-dashboard.
 *
 * Usage:
 *   node scripts/createDeliveryUser.js
 *   node scripts/createDeliveryUser.js --reset-password
 *
 * Safe to re-run. Without --reset-password an existing account keeps whatever
 * password it has now, so running this on a server does not silently revert a
 * password that was changed on purpose.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import { USER_ROLES } from '../src/config/constants.js';

dotenv.config();

const EMAIL = process.env.DELIVERY_USER_EMAIL || 'delivery@buyntra.in';
const PASSWORD = process.env.DELIVERY_USER_PASSWORD || 'Delivery@Buyntra2026';
const FULL_NAME = 'Buyntra Delivery';
const PHONE = process.env.DELIVERY_USER_PHONE || '9000000001';

const resetPassword = process.argv.includes('--reset-password');

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);

  const existing = await User.findOne({ email: EMAIL }).collation({
    locale: 'en',
    strength: 2,
  });

  if (existing) {
    const changes = [];

    if (existing.role !== USER_ROLES.DELIVERY) {
      existing.role = USER_ROLES.DELIVERY;
      changes.push(`role -> ${USER_ROLES.DELIVERY}`);
    }
    // An unverified account is refused at login, and this one never receives
    // an OTP because nobody reads its inbox.
    if (!existing.isEmailVerified) {
      existing.isEmailVerified = true;
      changes.push('email verified');
    }
    if (!existing.isActive) {
      existing.isActive = true;
      changes.push('reactivated');
    }
    if (resetPassword) {
      existing.password = PASSWORD;
      changes.push('password reset');
    }

    if (changes.length) {
      await existing.save();
      console.log(`Updated ${EMAIL}: ${changes.join(', ')}`);
    } else {
      console.log(`${EMAIL} already exists and is correctly configured — nothing to do.`);
      console.log('Pass --reset-password to force the password back to the default.');
    }
  } else {
    await User.create({
      fullName: FULL_NAME,
      email: EMAIL,
      password: PASSWORD,
      phone: PHONE,
      role: USER_ROLES.DELIVERY,
      isEmailVerified: true,
      isActive: true,
    });
    console.log(`Created delivery account ${EMAIL}`);
  }

  console.log('\nSign in at  /delivery-dashboard');
  console.log(`  email     ${EMAIL}`);
  if (resetPassword || !existing) {
    console.log(`  password  ${PASSWORD}`);
  }

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
