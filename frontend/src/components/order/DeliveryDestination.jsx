import React from 'react';
import {
  BuildingStorefrontIcon,
  ChatBubbleBottomCenterTextIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { FULFILLMENT_TYPE } from '../../utils/constants';

// Orders placed before the address was always stored whole may only carry the
// parts, so rebuild the one-line form from them.
const formatAddress = (address) => {
  if (!address) return '';
  if (address.fullAddress) return address.fullAddress;
  const line = [address.street, address.area, address.city, address.state].filter(Boolean).join(', ');
  return address.pincode ? `${line}${line ? ' - ' : ''}${address.pincode}` : line;
};

const telHref = (number) => `tel:${String(number).replace(/[^\d+]/g, '')}`;

/**
 * Where an order goes: the delivery address, who to hand it to and how to reach
 * them — or, for pickup orders, that the customer collects it from the shop.
 * `showCustomer` adds the customer's name (for the shop owner's view).
 */
export default function DeliveryDestination({ order, showCustomer = false, compact = false }) {
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const details = order.deliveryDetails || {};
  const address = formatAddress(details.address);
  const contact = details.contactNumber || order.customer?.phone;
  const mapsUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;
  // Where the customer's device was pinned when they ordered, if they shared it.
  const pin = details.address?.location;
  const pinUrl = pin?.lat != null && pin?.lng != null
    ? `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`
    : null;

  const rowText = compact ? 'text-sm' : 'text-sm sm:text-base';

  return (
    <div className="space-y-2.5">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-secondary-600">
        {isPickup ? <BuildingStorefrontIcon className="h-4 w-4" /> : <MapPinIcon className="h-4 w-4" />}
        {isPickup ? 'Customer pickup' : 'Deliver to'}
      </p>

      {showCustomer && order.customer?.fullName && (
        <p className={`flex items-center gap-2 font-semibold text-secondary-900 ${rowText}`}>
          <UserIcon className="h-4 w-4 shrink-0 text-secondary-500" />
          {order.customer.fullName}
        </p>
      )}

      {isPickup ? (
        <p className={`text-secondary-700 ${rowText}`}>
          {showCustomer
            ? 'The customer will collect this order from the shop.'
            : `Collect this order from ${order.shop?.name || 'the shop'}${order.shop?.address?.fullAddress ? `, ${order.shop.address.fullAddress}` : ''}.`}
        </p>
      ) : address ? (
        <div className="flex items-start gap-2">
          <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-secondary-500" />
          <div className="min-w-0">
            <p className={`whitespace-pre-line break-words text-secondary-900 ${rowText}`}>{address}</p>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-primary-700 hover:text-primary-800 hover:underline"
                >
                  Open in Maps
                </a>
              )}
              {pinUrl && (
                <a
                  href={pinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-primary-700 hover:text-primary-800 hover:underline"
                >
                  Customer&apos;s pinned location
                </a>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className={`font-semibold text-red-700 ${rowText}`}>
          {showCustomer
            ? 'No delivery address on this order — call the customer to confirm where to deliver.'
            : 'No delivery address was provided.'}
        </p>
      )}

      {contact && (
        <a href={telHref(contact)} className={`flex items-center gap-2 font-semibold text-primary-700 hover:text-primary-800 ${rowText}`}>
          <PhoneIcon className="h-4 w-4 shrink-0" />
          {contact}
        </a>
      )}
      {details.alternateNumber && (
        <a href={telHref(details.alternateNumber)} className={`flex items-center gap-2 text-secondary-700 hover:text-primary-700 ${rowText}`}>
          <PhoneIcon className="h-4 w-4 shrink-0 text-secondary-500" />
          {details.alternateNumber} <span className="text-xs text-secondary-500">(alternate)</span>
        </a>
      )}

      {details.instructions && (
        <p className={`flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-amber-900 ${rowText}`}>
          <ChatBubbleBottomCenterTextIcon className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="break-words">{details.instructions}</span>
        </p>
      )}
    </div>
  );
}
