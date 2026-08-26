/**
 * Creates a test notification for a shop owner.
 *
 * Usage: node scripts/sendTestNotification.js <owner-email>
 *
 * The owner dashboard polls for notifications, so an open dashboard picks this
 * up within ~20 seconds and raises a browser alert if permission was granted.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const [, , email] = process.argv;

if (!email) {
  console.error('Usage: node scripts/sendTestNotification.js <owner-email>');
  process.exit(1);
}

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const { default: User } = await import('../src/models/User.js');
  const { default: Shop } = await import('../src/models/Shop.js');
  const { default: NotificationService } = await import('../src/services/notificationService.js');
  const { NOTIFICATION_TYPES, NOTIFICATION_CATEGORY } = await import('../src/config/constants.js');

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.error(`No user found with email ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const shop = await Shop.findOne({ owner: user._id });

  console.log(`User: ${user.fullName} (${user.email}) role=${user.role}`);
  console.log(`Shop: ${shop ? `${shop.name} (${shop._id})` : 'none found'}`);

  const notification = await NotificationService.create(user._id, {
    type: NOTIFICATION_TYPES.ORDER_PLACED,
    category: NOTIFICATION_CATEGORY.ORDER,
    title: `Test notification${shop ? ` for ${shop.name}` : ''}`,
    message: 'This is a test notification from sendTestNotification.js.',
    link: shop ? `/dashboard/shop/${shop._id}/orders` : '/dashboard/my-shops',
    data: {
      shopId: shop?._id,
      shopName: shop?.name,
      amount: 499,
      customerName: 'Test Customer',
      itemCount: 2,
    },
  });

  console.log(`\nCreated notification ${notification._id}`);
  console.log(`Expires at: ${notification.expiresAt.toISOString()}`);
  console.log('\nAn open owner dashboard will show it within ~20s.');

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
