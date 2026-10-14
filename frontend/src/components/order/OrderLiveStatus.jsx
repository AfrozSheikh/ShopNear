import React from 'react';
import { CheckCircleIcon, PhoneIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { FULFILLMENT_TYPE, ORDER_STATUS } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/helpers';
import { getNextStepMessage, getOrderSteps, getStatusMessage, hasOpenDelivery } from '../../utils/orderProgress';

/**
 * The customer's "where is my order" card: what is happening now, how far along
 * it is, what comes next and when it last changed. `justPlaced` adds the
 * confirmation banner shown right after checkout.
 */
const OrderLiveStatus = ({ order, justPlaced = false, className = '' }) => {
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const isClosed = [ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED].includes(order.status);
  const isOpen = hasOpenDelivery(order);
  const steps = getOrderSteps(isPickup);
  const stepIndex = steps.findIndex((step) => step.status === order.status);
  const history = order.statusHistory || [];
  const lastChange = history[history.length - 1]?.updatedAt || order.updatedAt;
  const isPaid = order.paymentStatus === 'success';

  return (
    <div className={`space-y-3 ${className}`}>
      {justPlaced && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5">
          <CheckCircleIcon className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
          <div className="min-w-0">
            <p className="font-bold text-emerald-900">
              {isPaid ? 'Payment confirmed and order placed' : 'Order placed successfully'}
            </p>
            <p className="mt-0.5 text-sm text-emerald-800">
              Order #{order.orderNumber} has been sent to {order.shop?.name || 'the shop'}. Track it live on this page.
            </p>
          </div>
        </div>
      )}

      <div className={`rounded-2xl border bg-white p-4 sm:p-5 shadow-sm ${isClosed ? 'border-red-200' : 'border-primary-100'}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-secondary-500">
              {isOpen ? 'Live order status' : 'Order status'}
            </p>
            <p className={`mt-1 flex items-center gap-2 text-lg sm:text-xl font-black ${isClosed ? 'text-red-700' : 'text-secondary-900'}`}>
              {isClosed && <XCircleIcon className="h-6 w-6 shrink-0" />}
              {getStatusMessage(order)}
            </p>
          </div>
          {isOpen && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live
            </span>
          )}
        </div>

        {!isClosed && stepIndex >= 0 && (
          <div className="mt-4">
            <div className="flex gap-1.5" aria-hidden="true">
              {steps.map((step, index) => (
                <span
                  key={step.status}
                  className={`h-1.5 flex-1 rounded-full ${index <= stepIndex ? 'bg-emerald-500' : 'bg-secondary-200'}`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs font-semibold text-secondary-500">
              Step {stepIndex + 1} of {steps.length} · {steps[stepIndex].label}
            </p>
          </div>
        )}

        {(order.rejectionReason || order.cancellationReason) && isClosed && (
          <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
            Reason: {order.rejectionReason || order.cancellationReason}
          </p>
        )}

        <p className="mt-3 text-sm text-secondary-700">
          <span className="font-semibold">Next: </span>
          {getNextStepMessage(order)}
        </p>

        {/* Customer Delivery OTP card */}
        {order.fulfillmentType === FULFILLMENT_TYPE.DELIVERY && order.deliveryOtp && !order.deliveryVerification?.verified && (
          <div className="mt-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-purple-50 border-2 border-indigo-200 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">Delivery Verification Code (OTP)</p>
                <p className="text-xs text-secondary-600 mt-0.5">Share this 6-digit code with the delivery partner upon arrival</p>
              </div>
              <div className="inline-flex self-start sm:self-auto bg-white px-3.5 py-1.5 rounded-xl border-2 border-indigo-300 shadow-xs font-mono text-xl font-black tracking-widest text-indigo-900">
                {order.deliveryOtp}
              </div>
            </div>
          </div>
        )}

        {order.fulfillmentType === FULFILLMENT_TYPE.DELIVERY && order.deliveryVerification?.verified && (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-emerald-800 text-xs font-semibold">
            <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Delivery verified with OTP and successfully completed</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-secondary-100 pt-3">
          <p className="text-xs text-secondary-500">
            {lastChange ? `Updated ${formatRelativeTime(lastChange)}` : ''}
            {isOpen ? ' · refreshes automatically' : ''}
          </p>
          {order.shop?.contactNumber && (isOpen || isClosed) && (
            <a
              href={`tel:${order.shop.contactNumber}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-700"
            >
              <PhoneIcon className="h-4 w-4" />
              Call shop
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderLiveStatus;
