/**
 * Creates (or repairs) a batch of shop-owner accounts from a credentials file.
 *
 * Every account is written as already email-verified and active, so signing in
 * works immediately and lands on /dashboard/my-shops. Nothing is emailed: the
 * script writes straight to the User collection and never touches
 * emailService, so no OTP, no welcome mail and no other notification is sent
 * to these addresses.
 *
 * The credentials live OUTSIDE this repo. Point the script at a JSON file:
 *
 *   [
 *     { "email": "...", "password": "...", "fullName": "...", "phone": "9000000101" }
 *   ]
 *
 * fullName and phone are optional — a name is derived from the email and a
 * placeholder phone is generated when they are missing, because the User
 * schema requires both.
 *
 * Usage:
 *   node scripts/createShopOwners.js --file ./shop-owners.local.json --dry-run
 *   node scripts/createShopOwners.js --file ./shop-owners.local.json
 *   node scripts/createShopOwners.js --file ./x.json --keep-existing-password
 *
 * The file defaults to $SHOP_OWNERS_FILE, then to scripts/shop-owners.local.json
 * (which .gitignore keeps out of the repo).
 *
 * Safe to re-run. By default an account that already exists has its password
 * set to the one in the file — that is the point, these exact credentials have
 * to work. Pass --keep-existing-password to leave an existing account's
 * password alone and only fix its role and verification flags.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User.js';
import { USER_ROLES } from '../src/config/constants.js';

dotenv.config();

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

const argValue = (flag) => {
  const index = process.argv.indexOf(flag);
  return index !== -1 ? process.argv[index + 1] : undefined;
};

const dryRun = process.argv.includes('--dry-run');
const keepExistingPassword = process.argv.includes('--keep-existing-password');
const accountsFile = path.resolve(
  argValue('--file') || process.env.SHOP_OWNERS_FILE || path.join(scriptDir, 'shop-owners.local.json')
);

// "jane.doe42@example.com" -> "Jane Doe". Only a fallback; the file can always
// carry the real name.
const nameFromEmail = (email) => {
  const local = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\d+/g, '').trim();
  const titled = local
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  return titled.length >= 2 ? titled.slice(0, 50) : 'Shop Owner';
};

const loadAccounts = () => {
  if (!fs.existsSync(accountsFile)) {
    throw new Error(
      `Credentials file not found: ${accountsFile}\n` +
        'Create it (see the header of this script for the format) or pass --file <path>.'
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(accountsFile, 'utf8'));
  } catch (error) {
    throw new Error(`${accountsFile} is not valid JSON: ${error.message}`);
  }

  const list = Array.isArray(parsed) ? parsed : parsed.accounts;
  if (!Array.isArray(list) || !list.length) {
    throw new Error(`${accountsFile} must contain a non-empty array of accounts.`);
  }

  return list.map((entry, index) => {
    const email = String(entry.email || '').trim().toLowerCase();
    const password = String(entry.password || '');
    if (!email) throw new Error(`Account #${index + 1} has no email.`);
    if (password.length < 8) {
      throw new Error(`Account ${email}: password must be at least 8 characters.`);
    }
    return {
      email,
      password,
      fullName: (entry.fullName || '').trim() || nameFromEmail(email),
      // The schema requires a phone; generate a distinct placeholder when the
      // real number is unknown.
      phone: (entry.phone || '').trim() || `90000001${String(index + 1).padStart(2, '0')}`,
    };
  });
};

const upsertAccount = async (account) => {
  // Case-insensitive lookup, so a differently-cased duplicate is never created.
  const existing = await User.findOne({ email: account.email }).collation({
    locale: 'en',
    strength: 2,
  });

  if (!existing) {
    if (!dryRun) {
      await User.create({
        fullName: account.fullName,
        email: account.email,
        password: account.password,
        phone: account.phone,
        role: USER_ROLES.SHOP_OWNER,
        isEmailVerified: true,
        isActive: true,
      });
    }
    return { email: account.email, action: 'created', changes: [] };
  }

  const changes = [];

  if (existing.role !== USER_ROLES.SHOP_OWNER) {
    changes.push(`role ${existing.role} -> ${USER_ROLES.SHOP_OWNER}`);
    existing.role = USER_ROLES.SHOP_OWNER;
  }
  // Login refuses an unverified account, and nobody is going to read an OTP
  // out of these inboxes.
  if (!existing.isEmailVerified) {
    changes.push('email verified');
    existing.isEmailVerified = true;
  }
  if (existing.emailOTP) {
    existing.emailOTP = undefined;
  }
  if (!existing.isActive) {
    changes.push('reactivated');
    existing.isActive = true;
  }
  // A lockout left over from failed attempts would block the first sign-in.
  if (existing.lockUntil || existing.loginAttempts) {
    changes.push('lockout cleared');
    existing.lockUntil = undefined;
    existing.loginAttempts = 0;
  }
  if (!keepExistingPassword) {
    changes.push('password set');
    existing.password = account.password;
  }

  if (changes.length && !dryRun) {
    await existing.save();
  }

  return {
    email: account.email,
    action: changes.length ? 'updated' : 'unchanged',
    changes,
    preExisting: true,
  };
};

const run = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is not set in .env');
    process.exit(1);
  }

  const accounts = loadAccounts();

  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected to ${mongoose.connection.name}`);
  console.log(`Reading ${accounts.length} account(s) from ${accountsFile}`);
  if (dryRun) console.log('DRY RUN — nothing will be written.');

  const results = [];
  for (const account of accounts) {
    try {
      results.push(await upsertAccount(account));
    } catch (error) {
      results.push({ email: account.email, action: 'failed', error: error.message });
    }
  }

  console.log('');
  for (const result of results) {
    if (result.action === 'failed') {
      console.log(`  FAILED    ${result.email} — ${result.error}`);
    } else if (result.changes?.length) {
      console.log(`  ${result.action.padEnd(9)} ${result.email} (${result.changes.join(', ')})`);
    } else {
      console.log(`  ${result.action.padEnd(9)} ${result.email}`);
    }
  }

  const touchedExisting = results.filter((r) => r.preExisting && r.changes?.length);
  if (touchedExisting.length) {
    console.log(
      `\nNote: ${touchedExisting.length} of these already existed in the database and were changed in place.`
    );
  }

  console.log('\nSign in at /login — each account lands on /dashboard/my-shops.');
  console.log(`Delete ${accountsFile} once you are done — it holds plaintext passwords.`);

  const failed = results.filter((r) => r.action === 'failed');
  await mongoose.disconnect();
  if (failed.length) process.exit(1);
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
