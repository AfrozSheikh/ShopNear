import React from 'react';
import { ClockIcon } from '@heroicons/react/24/outline';
import { FULFILLMENT_TYPE } from '../../utils/constants';
import { getExpectedDeliveryText, hasOpenDelivery } from '../../utils/orderProgress';

/**
 * "Expected Delivery: Today, 6:30 PM" for an open order, or a note that the
 * time comes once the shop accepts. Hidden once the order is finished.
 */
const DeliveryEstimate = ({ order, className = '' }) => {
  if (!hasOpenDelivery(order)) return null;

  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const quoted = Boolean(order.deliveryDetails?.estimatedTime);

  return (
    <div className={`flex items-start gap-3 rounded-2xl border px-4 py-4 ${quoted ? 'border-primary-100 bg-primary-50' : 'border-secondary-200 bg-white'} ${className}`}>
      <ClockIcon className={`mt-0.5 h-5 w-5 shrink-0 ${quoted ? 'text-primary-600' : 'text-secondary-400'}`} />
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary-500">
          {isPickup ? 'Ready for pickup by' : 'Expected Delivery'}
        </p>
        <p className={quoted ? 'mt-1 text-lg font-black text-secondary-900' : 'mt-1 text-sm text-secondary-600'}>
          {getExpectedDeliveryText(order)}
        </p>
      </div>
    </div>
  );
};

export default DeliveryEstimate;
