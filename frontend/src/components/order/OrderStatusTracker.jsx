import React from 'react';
import { CheckIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { FULFILLMENT_TYPE, ORDER_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import { getStatusMessage } from '../../utils/orderProgress';

// The existing order lifecycle, drawn as the steps this order will actually
// pass through: delivery orders go out for delivery, pickup orders become ready.
const buildSteps = (isPickup) => [
  { status: ORDER_STATUS.REQUESTED, label: 'Order Placed' },
  { status: ORDER_STATUS.ACCEPTED, label: 'Order Accepted' },
  { status: ORDER_STATUS.PREPARING, label: 'Preparing' },
  isPickup
    ? { status: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for Pickup' }
    : { status: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for Delivery' },
  { status: ORDER_STATUS.COMPLETED, label: isPickup ? 'Picked Up' : 'Delivered' },
];

const lastTimeFor = (history, status) => {
  const entries = (history || []).filter((entry) => entry.status === status);
  const entry = entries[entries.length - 1];
  return entry ? formatDate(entry.updatedAt, 'dd MMM, hh:mm a') : null;
};

/**
 * ✓ done · ● current · ○ upcoming. A rejected or cancelled order stops at the
 * last step it reached and is marked in red.
 */
const OrderStatusTracker = ({ order, compact = false }) => {
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const steps = buildSteps(isPickup);
  const isClosed = [ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED].includes(order.status);

  // For a closed order, the furthest step it reached before being stopped.
  const reachedIndex = isClosed
    ? steps.reduce((furthest, step, index) =>
      (order.statusHistory || []).some((entry) => entry.status === step.status) ? index : furthest, 0)
    : steps.findIndex((step) => step.status === order.status);

  const rows = steps.map((step, index) => {
    // "Placed" and "Delivered" are events that have simply happened; the steps
    // in between are work in progress while the order sits on them.
    const reachedIsEvent = [ORDER_STATUS.REQUESTED, ORDER_STATUS.COMPLETED].includes(order.status);
    let state = 'upcoming';
    if (index < reachedIndex) {
      state = 'done';
    } else if (index === reachedIndex) {
      state = isClosed || reachedIsEvent ? 'done' : 'current';
    }
    return { ...step, state, time: lastTimeFor(order.statusHistory, step.status) };
  });

  if (isClosed) {
    rows.splice(reachedIndex + 1, rows.length, {
      status: order.status,
      label: order.status === ORDER_STATUS.REJECTED ? 'Rejected by Shop' : 'Cancelled',
      state: 'stopped',
      time: lastTimeFor(order.statusHistory, order.status),
      reason: order.rejectionReason || order.cancellationReason,
    });
  }

  return (
    <div>
      <p className={`font-semibold ${compact ? 'text-sm' : 'text-base'} ${isClosed ? 'text-red-700' : 'text-primary-700'}`}>
        {getStatusMessage(order)}
      </p>
      <ol className={compact ? 'mt-4 space-y-4' : 'mt-5 space-y-5'}>
        {rows.map((row, index) => {
          const isLast = index === rows.length - 1;
          return (
            <li key={row.status} className="relative flex gap-3">
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-2.75 top-7 w-0.5 ${compact ? '-bottom-4' : '-bottom-5'} ${row.state === 'done' ? 'bg-emerald-500' : 'bg-secondary-200'}`}
                />
              )}
              <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center">
                {row.state === 'done' && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500">
                    <CheckIcon className="h-3.5 w-3.5 text-white" />
                  </span>
                )}
                {row.state === 'current' && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-500 ring-4 ring-primary-100">
                    <span className="h-2 w-2 rounded-full bg-white" />
                  </span>
                )}
                {row.state === 'upcoming' && <span className="h-6 w-6 rounded-full border-2 border-secondary-200 bg-white" />}
                {row.state === 'stopped' && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500">
                    <XMarkIcon className="h-3.5 w-3.5 text-white" />
                  </span>
                )}
              </span>
              <div className="-mt-0.5 min-w-0">
                <p className={`text-sm font-bold ${row.state === 'upcoming' ? 'text-secondary-400' : row.state === 'stopped' ? 'text-red-700' : 'text-secondary-900'}`}>
                  {row.label}
                </p>
                {row.time && <p className="mt-0.5 text-xs text-secondary-500">{row.time}</p>}
                {!row.time && row.state === 'current' && (
                  <p className="mt-0.5 text-xs font-semibold text-primary-500">In progress</p>
                )}
                {row.reason && <p className="mt-1 text-xs text-secondary-600">{row.reason}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default OrderStatusTracker;
