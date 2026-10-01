import React from 'react';
import { CheckCircleIcon, ClockIcon } from '@heroicons/react/24/outline';
import { FULFILLMENT_TYPE, ORDER_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import { getExpectedDeliveryText, hasOpenDelivery } from '../../utils/orderProgress';

/**
 * "Expected Delivery: Today, 6:30 PM" for an open order, or a note that the
 * time comes once the shop accepts. A completed order shows when it arrived;
 * rejected and cancelled orders show nothing.
 */
const DeliveryEstimate = ({ order, className = '' }) => {
  const isPickup = order?.fulfillmentType === FULFILLMENT_TYPE.PICKUP;

  if (order?.status === ORDER_STATUS.COMPLETED) {
    const completedAt = order.deliveryDetails?.deliveredAt || order.completedAt;
    if (!completedAt) return null;
    const doneAt = formatDate(completedAt, 'dd MMM yyyy, hh:mm a');
    return (
      <div className={`flex items-start gap-3 rounded-2xl border border-green-100 bg-green-50 px-4 py-4 ${className}`}>
        <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary-500">
            {isPickup ? 'Picked up on' : 'Delivered on'}
          </p>
          <p className="mt-1 text-lg font-black text-secondary-900">{doneAt}</p>
        </div>
      </div>
    );
  }

  if (!hasOpenDelivery(order)) return null;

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
