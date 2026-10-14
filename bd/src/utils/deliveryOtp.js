import { FULFILLMENT_TYPE } from '../config/constants.js';

// A delivery order created since OTP verification shipped carries a delivery
// token; until its OTP is entered, completing it means no one proved the
// customer got it. Older orders have no token and keep the plain flow. Works
// on lean objects as well as documents.
export const requiresDeliveryOtp = (order) =>
  (order.fulfillmentType || FULFILLMENT_TYPE.DELIVERY) === FULFILLMENT_TYPE.DELIVERY &&
  Boolean(order.deliveryToken) &&
  !order.deliveryVerification?.verified;
