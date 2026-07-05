import { ORDER_STATUS, PAYMENT_METHODS, PAYMENT_STATUS } from './constants';

export const getOrderStatusLabel = (status) => {
  const labels = {
    [ORDER_STATUS.REQUESTED]: 'Requested',
    [ORDER_STATUS.ACCEPTED]: 'Accepted',
    [ORDER_STATUS.PREPARING]: 'Preparing',
    [ORDER_STATUS.READY_FOR_PICKUP]: 'Ready for Pickup',
    [ORDER_STATUS.OUT_FOR_DELIVERY]: 'Out for Delivery',
    [ORDER_STATUS.COMPLETED]: 'Completed',
    [ORDER_STATUS.CANCELLED]: 'Cancelled',
    [ORDER_STATUS.REJECTED]: 'Rejected',
  };

  return labels[status] || status;
};

export const getPaymentStatusLabel = (status) => {
  const labels = {
    [PAYMENT_STATUS.PENDING]: 'Pending',
    [PAYMENT_STATUS.PARTIAL]: 'Partially Paid',
    [PAYMENT_STATUS.SUCCESS]: 'Paid',
    [PAYMENT_STATUS.FAILED]: 'Failed',
    [PAYMENT_STATUS.REFUNDED]: 'Refunded',
  };

  return labels[status] || status;
};

export const getPaymentMethodLabel = (method) => {
  const labels = {
    [PAYMENT_METHODS.RAZORPAY]: 'Razorpay',
    [PAYMENT_METHODS.CASH]: 'Cash',
    [PAYMENT_METHODS.PAY_LATER]: 'Pay Later',
    [PAYMENT_METHODS.UPI]: 'UPI',
    [PAYMENT_METHODS.CARD]: 'Card',
    [PAYMENT_METHODS.BANK_TRANSFER]: 'Bank Transfer',
  };

  return labels[method] || method;
};

export const getOutstandingTone = (amountDue) => {
  if (amountDue > 0) {
    return 'text-amber-700';
  }

  return 'text-emerald-700';
};

