/**
 * Dedicated importer connection. Deliberately does NOT use src/config/database.js,
 * which prints MONGODB_URI and runs a Shop migration on every connect.
 */
import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { BD_ROOT } from './config.js';

const COLLECTION_WRITE_METHODS = [
  'insertOne', 'insertMany', 'updateOne', 'updateMany', 'replaceOne',
  'deleteOne', 'deleteMany', 'findOneAndUpdate', 'findOneAndReplace',
  'findOneAndDelete', 'bulkWrite', 'createIndex', 'createIndexes',
  'dropIndex', 'dropIndexes', 'drop', 'rename',
];
const DB_WRITE_METHODS = ['createCollection', 'dropCollection', 'dropDatabase', 'renameCollection'];

let writeGuardInstalled = false;

/**
 * Makes every write at the MongoDB driver level throw. Installed for --dry-run so a
 * bug in the importer (or in a reused service) cannot modify the database.
 */
export const installDryRunWriteGuard = () => {
  if (writeGuardInstalled) return;
  const { Collection, Db } = mongoose.mongo;

  const block = (proto, owner, methods) => {
    for (const method of methods) {
      if (typeof proto[method] !== 'function') continue;
      proto[method] = function blockedWrite() {
        throw new Error(`DRY RUN: blocked MongoDB write ${owner}.${method}()`);
      };
    }
  };

  block(Collection.prototype, 'Collection', COLLECTION_WRITE_METHODS);
  block(Db.prototype, 'Db', DB_WRITE_METHODS);
  writeGuardInstalled = true;
};

const describeTarget = (uri) => {
  // Report only the database name and whether it is local — never the host,
  // user or password.
  try {
    const parsed = new URL(uri.replace(/^mongodb\+srv:/, 'https:').replace(/^mongodb:/, 'http:'));
    const dbName = parsed.pathname.replace(/^\//, '') || '(default)';
    const local = ['localhost', '127.0.0.1', '::1'].includes(parsed.hostname);
    return { dbName, location: local ? 'local' : 'remote' };
  } catch {
    return { dbName: '(unparsed)', location: 'unknown' };
  }
};

export const loadEnv = () => {
  // Existing environment variables win, so MONGODB_URI can be overridden for a
  // local test run without editing bd/.env.
  dotenv.config({ path: path.join(BD_ROOT, '.env') });
};

export const connectImporterDb = async ({ dryRun }) => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set (expected in bd/.env)');
  }

  mongoose.set('autoIndex', false);
  mongoose.set('autoCreate', false);
  mongoose.set('strictQuery', true);
  if (dryRun) {
    installDryRunWriteGuard();
  }

  try {
    await mongoose.connect(uri, {
      autoIndex: false,
      autoCreate: false,
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
    });
  } catch (error) {
    // Driver errors can echo the connection string; report the class of failure only.
    throw new Error(`MongoDB connection failed (${error.name})`);
  }

  await mongoose.connection.db.admin().ping();
  return describeTarget(uri);
};

export const closeImporterDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
