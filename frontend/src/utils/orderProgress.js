import { FULFILLMENT_TYPE, ORDER_STATUS } from './constants';
import { formatExpectedDelivery } from './productOptions';

const OPEN_STATUSES = [
  ORDER_STATUS.REQUESTED,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];

// Still on its way to the customer, so a delivery time is relevant.
export const hasOpenDelivery = (order) => OPEN_STATUSES.includes(order?.status);

// Only ever the time the shop actually quoted — never a made-up default.
export const getExpectedDeliveryText = (order) => {
  const expected = formatExpectedDelivery(order?.deliveryDetails?.estimatedTime);
  if (expected) return expected;
  const noun = order?.fulfillmentType === FULFILLMENT_TYPE.PICKUP ? 'Pickup' : 'Delivery';
  return order?.status === ORDER_STATUS.REQUESTED
    ? `${noun} time will be updated after the shop accepts the order.`
    : `The shop will share the ${noun.toLowerCase()} time shortly.`;
};

// One line telling the customer what is happening right now.
export const getStatusMessage = (order) => {
  const isPickup = order?.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  switch (order?.status) {
    case ORDER_STATUS.REQUESTED: return 'Waiting for the shop to accept your order';
    case ORDER_STATUS.ACCEPTED: return 'Order accepted';
    case ORDER_STATUS.PREPARING: return 'Your order is being prepared';
    case ORDER_STATUS.READY_FOR_PICKUP: return 'Your order is ready for pickup';
    case ORDER_STATUS.OUT_FOR_DELIVERY: return 'Your order is out for delivery';
    case ORDER_STATUS.COMPLETED: return isPickup ? 'Order picked up' : 'Order delivered';
    case ORDER_STATUS.REJECTED: return 'The shop could not accept this order';
    case ORDER_STATUS.CANCELLED: return 'This order was cancelled';
    default: return '';
  }
};
