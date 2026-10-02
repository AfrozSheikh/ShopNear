/**
 * Rewrites stored shop and service addresses into their canonical form:
 * tidied city/state names with official names applied
 * (canonicalPlace in src/utils/locationNames.js, aliases in
 * src/config/locationAliases.js). New and edited addresses are normalised on
 * save; this script fixes records saved before that, or after an alias is added.
 *
 *   npm run normalize-locations              # dry run: list what would change
 *   npm run normalize-locations -- --apply   # write the changes
 *
 * Only address.city and address.state change (plus the shop's derived
 * fullAddress). Customer addresses are not touched.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { canonicalPlace } from '../src/utils/locationNames.js';

dotenv.config();

const APPLY = process.argv.includes('--apply');
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';

// Same rule as Shop's pre('save') hook, so fullAddress matches what a save writes.
const fullAddress = ({ street, city, state, pincode, country }) => {
  const locality = [city, state].filter(Boolean).join(', ');
  return [street, pincode ? `${locality} - ${pincode}` : locality, country].filter(Boolean).join(', ');
};

const plan = (docs) =>
  docs
    .map((doc) => {
      const address = doc.address || {};
      if (!address.city && !address.state) return null;
      const next = canonicalPlace(address.state, address.city);
      const set = {};
      if (address.state != null && address.state !== next.state) set['address.state'] = next.state;
      if (address.city != null && address.city !== next.city) set['address.city'] = next.city;
      if (!Object.keys(set).length) return null;
      return { doc, set, from: `${address.city} / ${address.state}`, to: `${next.city} / ${next.state}` };
    })
    .filter(Boolean);

async function run() {
  await mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 5000 });
  const db = mongoose.connection.db;
  const shops = db.collection('shops');
  const services = db.collection('services');

  const shopChanges = plan(await shops.find({}, { projection: { name: 1, address: 1 } }).toArray());
  const serviceChanges = plan(await services.find({ 'address.city': { $exists: true } }, { projection: { name: 1, address: 1 } }).toArray());

  console.log(`${APPLY ? 'Applying' : 'Dry run —'} ${shopChanges.length} shop and ${serviceChanges.length} service address(es) to normalise.\n`);
  for (const { doc, from, to } of shopChanges) console.log(`  shop    ${doc._id}  ${doc.name}: "${from}" → "${to}"`);
  for (const { doc, from, to } of serviceChanges) console.log(`  service ${doc._id}  ${doc.name}: "${from}" → "${to}"`);

  if (APPLY) {
    for (const { doc, set } of shopChanges) {
      const merged = { ...doc.address, ...(set['address.city'] && { city: set['address.city'] }), ...(set['address.state'] && { state: set['address.state'] }) };
      await shops.updateOne({ _id: doc._id }, { $set: { ...set, 'address.fullAddress': fullAddress(merged), updatedAt: new Date() } });
    }
    for (const { doc, set } of serviceChanges) {
      await services.updateOne({ _id: doc._id }, { $set: { ...set, updatedAt: new Date() } });
    }
    // This script writes to the database directly, which bypasses the app's
    // change hooks, so a running server only notices when its cache expires.
    console.log('\nDone. A running server shows this within 10 minutes; restart it to see it straight away.');
  } else if (shopChanges.length || serviceChanges.length) {
    console.log('\nNothing written. Re-run with --apply to save these changes.');
  }

  await mongoose.connection.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
