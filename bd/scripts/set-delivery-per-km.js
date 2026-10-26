/**
 * Give shops a per-km delivery rate.
 *
 * Delivery is priced by src/utils/deliveryCharge.js: the shop's deliveryCharge
 * covers the first deliveryBaseDistance km (2 by default), then every started
 * km beyond adds deliveryChargePerKm. A shop without a rate pays just its base
 * charge, so nothing needs migrating; this only sets a starting rate for shops
 * whose owner hasn't chosen one. A rate an owner already set is never
 * overwritten.
 *
 * Usage:
 *   npm run set-delivery-per-km -- --per-km=5                # dry run, reports only
 *   npm run set-delivery-per-km -- --per-km=5 --apply        # write it
 *   npm run set-delivery-per-km -- --per-km=5 --all-shops    # include shops that don't deliver yet
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { computeDeliveryCharge } from '../src/utils/deliveryCharge.js';

dotenv.config();

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const allShops = args.includes('--all-shops');
const perKmArg = args.find((arg) => arg.startsWith('--per-km='));
const perKm = perKmArg ? Number(perKmArg.split('=')[1]) : NaN;

if (!Number.isFinite(perKm) || perKm <= 0 || perKm > 1000) {
  console.error('Pass the rate as --per-km=<rupees per km>, between 0 and 1000.');
  process.exit(1);
}

const run = async () => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shopnear';
  await mongoose.connect(mongoURI);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  const shops = mongoose.connection.db.collection('shops');
  const filter = {
    $or: [{ deliveryChargePerKm: { $exists: false } }, { deliveryChargePerKm: null }, { deliveryChargePerKm: 0 }],
    ...(allShops ? {} : { isDeliveryAvailable: true }),
  };

  const targets = await shops
    .find(filter, {
      projection: {
        name: 1, isDeliveryAvailable: 1, deliveryRadius: 1,
        deliveryCharge: 1, deliveryBaseDistance: 1, deliveryChargePerKm: 1, maxDeliveryCharge: 1,
      },
    })
    .sort({ name: 1 })
    .toArray();

  console.log(`\n${apply ? 'APPLY' : 'DRY RUN'}: ₹${perKm}/km for ${targets.length} shop(s) without a rate${allShops ? '' : ' that deliver'}\n`);
  if (targets.length) {
    console.table(targets.map((shop) => ({
      shop: shop.name,
      delivers: Boolean(shop.isDeliveryAvailable),
      'base ₹': shop.deliveryCharge ?? 0,
      'base covers km': shop.deliveryBaseDistance ?? 2,
      'per km before': shop.deliveryChargePerKm ?? '(unset)',
      'radius km': shop.deliveryRadius,
      'charge at 5 km': `₹${computeDeliveryCharge({ ...shop, deliveryChargePerKm: perKm }, { distanceKm: 5 }).charge}`,
    })));
  }

  if (apply && targets.length) {
    const result = await shops.updateMany(
      { _id: { $in: targets.map((shop) => shop._id) }, ...filter },
      { $set: { deliveryChargePerKm: perKm } }
    );
    console.log(`\nUpdated ${result.modifiedCount} shop(s).`);
  } else if (targets.length) {
    console.log('\nNothing written. Re-run with --apply.');
  }

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
