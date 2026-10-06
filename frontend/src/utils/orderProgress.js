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

// The lifecycle steps this order will actually pass through: delivery orders
// go out for delivery, pickup orders become ready.
export const getOrderSteps = (isPickup) => [
  { status: ORDER_STATUS.REQUESTED, label: 'Order Placed' },
  { status: ORDER_STATUS.ACCEPTED, label: 'Order Accepted' },
  { status: ORDER_STATUS.PREPARING, label: 'Preparing' },
  isPickup
    ? { status: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for Pickup' }
    : { status: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for Delivery' },
  { status: ORDER_STATUS.COMPLETED, label: isPickup ? 'Picked Up' : 'Delivered' },
];

// What the customer can expect next, in one line.
export const getNextStepMessage = (order) => {
  const isPickup = order?.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  switch (order?.status) {
    case ORDER_STATUS.REQUESTED:
      return 'The shop has been notified. You will see it here as soon as they accept.';
    case ORDER_STATUS.ACCEPTED:
      return 'The shop will start preparing your items shortly.';
    case ORDER_STATUS.PREPARING:
      return isPickup
        ? 'We will let you know here when it is ready to collect.'
        : 'It will be sent out for delivery once packed.';
    case ORDER_STATUS.READY_FOR_PICKUP:
      return 'Visit the shop and show your order number to collect it.';
    case ORDER_STATUS.OUT_FOR_DELIVERY:
      return 'Keep your phone handy — the shop may call when they arrive.';
    case ORDER_STATUS.COMPLETED:
      return 'Thanks for shopping local! You can reorder any time.';
    case ORDER_STATUS.REJECTED:
      return 'Any payment made will be refunded. You can order from another nearby shop.';
    case ORDER_STATUS.CANCELLED:
      return 'Any payment made will be refunded as per the shop policy.';
    default:
      return '';
  }
};
