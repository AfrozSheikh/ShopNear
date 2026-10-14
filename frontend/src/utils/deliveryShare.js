import { FULFILLMENT_TYPE, ORDER_STATUS, PAYMENT_METHODS } from './constants';
import { formatCurrency } from './helpers';
import { formatExpectedDelivery } from './productOptions';

// Orders placed before the address was always stored whole may only carry the
// parts, so rebuild the one-line form from them.
export const formatDeliveryAddress = (address) => {
  if (!address) return '';
  if (address.fullAddress) return address.fullAddress;
  const line = [address.street, address.area, address.city, address.state].filter(Boolean).join(', ');
  return address.pincode ? `${line}${line ? ' - ' : ''}${address.pincode}` : line;
};

// A maps link for the delivery boy: the customer's exact pin when they set one,
// otherwise a search for the typed address.
export const getDeliveryMapsUrl = (order) => {
  const address = order?.deliveryDetails?.address;
  const pin = address?.location;
  if (pin?.lat != null && pin?.lng != null) {
    return `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`;
  }
  const text = formatDeliveryAddress(address);
  return text ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}` : null;
};

// Once the shop has accepted a home-delivery order, until it is delivered.
const SHAREABLE_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];

export const canShareDelivery = (order) =>
  order?.fulfillmentType !== FULFILLMENT_TYPE.PICKUP && SHAREABLE_STATUSES.includes(order?.status);

const collectLine = (order) => {
  if (order.paymentMethod === PAYMENT_METHODS.PAY_LATER) {
    return 'Nothing to collect (customer credit account)';
  }
  if (order.amountDue > 0) {
    return `Collect ${formatCurrency(order.amountDue)} from the customer`;
  }
  return 'Already paid — nothing to collect';
};

export const getPublicDeliveryUrl = (order) => {
  if (!order?.deliveryToken) return null;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/delivery/${order.deliveryToken}`;
};

/** The plain-text job card a delivery boy needs to reach the customer. */
export const buildDeliveryMessage = (order) => {
  const details = order.deliveryDetails || {};
  const address = formatDeliveryAddress(details.address);
  const mapsUrl = getDeliveryMapsUrl(order);
  const deliveryLink = getPublicDeliveryUrl(order);
  const phone = details.contactNumber || order.customer?.phone;
  const deliverBy = formatExpectedDelivery(details.estimatedTime);

  const lines = [
    `*Delivery – Order #${order.orderNumber}*`,
    order.shop?.name ? `From: ${order.shop.name}` : null,
    '',
    `Customer: ${order.customer?.fullName || 'Customer'}`,
    phone ? `Phone: ${phone}` : null,
    details.alternateNumber ? `Alternate: ${details.alternateNumber}` : null,
    '',
    `Address: ${address || 'Not given — call the customer'}`,
    mapsUrl ? `Location: ${mapsUrl}` : null,
    details.instructions ? `Note: ${details.instructions}` : null,
    '',
    'Items:',
    ...(order.items || []).map((item) => `• ${item.name} × ${item.quantity}`),
    '',
    `Payment: ${collectLine(order)}`,
    deliverBy ? `Deliver by: ${deliverBy}` : null,
    '',
    deliveryLink ? `*Delivery Verification Link:*` : null,
    deliveryLink ? deliveryLink : null,
    deliveryLink ? `(Ask customer for OTP upon delivery to complete)` : null,
  ];

  return lines.filter((line) => line !== null).join('\n');
};

// wa.me without a number opens WhatsApp's own contact picker, so the owner
// chooses which delivery boy to send it to.
export const getWhatsAppShareUrl = (order) =>
  `https://wa.me/?text=${encodeURIComponent(buildDeliveryMessage(order))}`;

