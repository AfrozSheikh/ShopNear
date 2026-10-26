import Service from '../models/Service.js';
import { SERVICE_STATUS } from '../config/constants.js';
import { buildOrderingStatus, isStrictHoursShop } from '../utils/shopHours.js';

// Owners can add services to any shop (shops are created as retail_store), so
// a shop with live services is a service shop whatever its type says. The
// lookup only runs when the category and type don't already decide it.
const shopHasLiveServices = async (shop) => {
  if (isStrictHoursShop(shop)) return false;
  const found = await Service.exists({
    shop: shop._id,
    isActive: true,
    status: SERVICE_STATUS.APPROVED,
  });
  return Boolean(found);
};

export const getOrderingStatus = async (shop, now = new Date()) =>
  buildOrderingStatus(shop, { hasServices: await shopHasLiveServices(shop), now });

export default { getOrderingStatus };
