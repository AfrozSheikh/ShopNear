// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  BuildingStorefrontIcon,
  ChevronLeftIcon,
  CreditCardIcon,
  MapPinIcon,
  PhoneIcon,
  ShareIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { useAuth } from '../../context/AuthContext';
import { downloadBlob, formatCurrency, formatDate, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { FULFILLMENT_TYPE, ORDER_STATUS, ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
import { getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orderLedger';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getOrderById(id);
      setOrder(response.data.order);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load order');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    const reason = window.prompt('Why do you want to cancel this order?');
    if (!reason) return;

    try {
      setCancelling(true);
      await ordersApi.cancelOrder(id, reason);
      toast.success('Order cancelled');
      fetchOrder();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    try {
      await ordersApi.createOrder({
        shopId: order.shop._id,
        items: order.items.map((item) => ({
          productId: typeof item.product === 'object' ? item.product._id : item.product,
          quantity: item.quantity,
        })),
        paymentMethod: order.paymentMethod,
        fulfillmentType: order.fulfillmentType,
        orderType: order.orderType,
        deliveryDetails: order.deliveryDetails,
        deliveryCharge: order.deliveryCharge,
      });

      toast.success('Order placed successfully');
      navigate('/orders');
    } catch (error) {
      toast.error(parseError(error) || 'Failed to reorder');
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      setDownloadingInvoice(true);
      const response = await paymentsApi.downloadInvoice(id);
      const filename =
        getFilenameFromDisposition(response.headers['content-disposition']) ||
        `invoice-${order.orderNumber}.pdf`;

      downloadBlob(response.data, filename);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to download invoice');
    } finally {
      setDownloadingInvoice(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: `Order #${order.orderNumber}`,
        text: `Order details from ${order.shop.name}`,
        url: window.location.href,
      });
    } catch (error) {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom max-w-5xl">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-40 rounded bg-secondary-200" />
            <div className="h-44 rounded-3xl bg-secondary-200" />
            <div className="grid gap-6 lg:grid-cols-[1.3fr,0.9fr]">
              <div className="h-96 rounded-3xl bg-secondary-200" />
              <div className="h-96 rounded-3xl bg-secondary-200" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const isCustomer = order.customer?._id === user?._id;
  const canCancel = isCustomer && [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING].includes(order.status);
  const canDownloadInvoice = order.paymentStatus === 'success' || Boolean(order.invoice?.url);
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom max-w-6xl space-y-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-secondary-600 transition-colors hover:text-primary-600"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back
        </button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-3xl border border-secondary-200 bg-white shadow-sm"
        >
          <div className="bg-primary-700 px-6 py-6 text-white">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-sm font-medium text-primary-100">Order Record</p>
                <h1 className="mt-1 text-3xl font-black">#{order.orderNumber}</h1>
                <p className="mt-2 text-sm text-primary-100">
                  Created {formatDate(order.createdAt, 'dd MMM yyyy, hh:mm a')}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS_COLORS[order.status] || 'bg-white/20 text-white'}`}>
                  {getOrderStatusLabel(order.status)}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS_COLORS[order.paymentStatus] || 'bg-white/20 text-white'}`}>
                  {getPaymentStatusLabel(order.paymentStatus)}
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                  {isPickup ? 'Store Pickup' : 'Delivery'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-b border-secondary-100 px-6 py-5 md:grid-cols-4">
            <div className="rounded-2xl bg-secondary-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Order Total</p>
              <p className="mt-2 text-2xl font-black text-secondary-900">{formatCurrency(order.totalAmount)}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Paid</p>
              <p className="mt-2 text-2xl font-black text-emerald-700">{formatCurrency(order.amountPaid || 0)}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Remaining</p>
              <p className="mt-2 text-2xl font-black text-amber-700">{formatCurrency(order.amountDue || 0)}</p>
            </div>
            <div className="rounded-2xl bg-primary-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Transactions</p>
              <p className="mt-2 text-2xl font-black text-primary-700">{order.paymentSummary?.totalTransactions || 0}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 px-6 py-5">
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
            {isCustomer && order.status === ORDER_STATUS.COMPLETED && (
              <button
                type="button"
                onClick={handleReorder}
                className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700"
              >
                Reorder
              </button>
            )}
            {canDownloadInvoice && (
              <button
                type="button"
                onClick={handleDownloadInvoice}
                disabled={downloadingInvoice}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-50"
              >
                <ArrowDownTrayIcon className="h-4 w-4" />
                {downloadingInvoice ? 'Downloading...' : 'Download Invoice'}
              </button>
            )}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700"
            >
              <ShareIcon className="h-4 w-4" />
              Share
            </button>
          </div>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-[1.35fr,0.95fr]">
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-xl font-bold text-secondary-900">Items Purchased</h2>
              <div className="mt-5 space-y-4">
                {order.items.map((item) => {
                  const productId = typeof item.product === 'object' ? item.product._id : item.product;
                  const productImage = typeof item.product === 'object' ? item.product.images?.[0]?.url : null;

                  return (
                    <div key={`${order._id}-${productId}`} className="flex items-center justify-between gap-4 rounded-2xl border border-secondary-100 px-4 py-4">
                      <div className="flex items-center gap-4">
                        <img
                          src={getImageUrl(productImage)}
                          alt={item.name}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                        <div>
                          <Link to={`/products/${productId}`} className="font-semibold text-secondary-900 hover:text-primary-600">
                            {item.name}
                          </Link>
                          <p className="text-sm text-secondary-500">
                            {item.quantity} x {formatCurrency(item.price)}{item.unit ? ` / ${item.unit}` : ''}
                          </p>
                        </div>
                      </div>
                      <p className="text-base font-bold text-secondary-900">{formatCurrency(item.totalPrice)}</p>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="text-xl font-bold text-secondary-900">Payment Record</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-secondary-500">Checkout Method</p>
                  <p className="mt-2 text-lg font-black text-secondary-900">{getPaymentMethodLabel(order.paymentMethod)}</p>
                </div>
                <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-secondary-500">Last Payment</p>
                  <p className="mt-2 text-lg font-black text-secondary-900">
                    {order.paymentSummary?.lastPaymentAt ? formatDate(order.paymentSummary.lastPaymentAt, 'dd MMM yyyy, hh:mm a') : 'Not recorded'}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {order.payments?.length ? (
                  order.payments.map((payment) => (
                    <div key={payment._id} className="rounded-2xl border border-secondary-100 px-4 py-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS_COLORS[payment.status] || 'bg-secondary-100 text-secondary-700'}`}>
                              {getPaymentStatusLabel(payment.status)}
                            </span>
                            <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                              {getPaymentMethodLabel(payment.method)}
                            </span>
                          </div>
                          <p className="mt-3 text-sm text-secondary-500">
                            Recorded {formatDate(payment.paymentDate || payment.createdAt, 'dd MMM yyyy, hh:mm a')}
                          </p>
                          {payment.recordedBy?.fullName && (
                            <p className="mt-1 text-sm text-secondary-500">Recorded by {payment.recordedBy.fullName}</p>
                          )}
                          {payment.referenceNumber && (
                            <p className="mt-1 text-sm text-secondary-500">Reference: {payment.referenceNumber}</p>
                          )}
                          {payment.notes && (
                            <p className="mt-2 rounded-xl bg-secondary-50 px-3 py-2 text-sm text-secondary-600">{payment.notes}</p>
                          )}
                        </div>
                        <p className="text-xl font-black text-secondary-900">{formatCurrency(payment.amount)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-secondary-200 px-4 py-8 text-center text-sm text-secondary-500">
                    No payment entries recorded yet.
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                Shop Summary
              </h2>

              <div className="mt-5 flex items-start gap-4">
                <img
                  src={getImageUrl(order.shop.images?.[0]?.url)}
                  alt={order.shop.name}
                  className="h-16 w-16 rounded-2xl object-cover"
                />
                <div>
                  <Link to={`/shops/${order.shop._id}`} className="text-lg font-bold text-secondary-900 hover:text-primary-600">
                    {order.shop.name}
                  </Link>
                  <p className="mt-1 text-sm text-secondary-500">{order.shop.address?.fullAddress}</p>
                  <p className="mt-1 text-sm text-secondary-500">
                    <PhoneIcon className="mr-1 inline h-4 w-4" />
                    {order.shop.contactNumber}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-secondary-500">Total Bought From This Shop</p>
                  <p className="mt-2 text-xl font-black text-secondary-900">{formatCurrency(order.customerShopSummary?.totalAmount || 0)}</p>
                </div>
                <div className="rounded-2xl bg-emerald-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Paid Till Now</p>
                  <p className="mt-2 text-xl font-black text-emerald-700">{formatCurrency(order.customerShopSummary?.totalPaid || 0)}</p>
                </div>
                <div className="rounded-2xl bg-amber-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">Outstanding</p>
                  <p className="mt-2 text-xl font-black text-amber-700">{formatCurrency(order.customerShopSummary?.totalDue || 0)}</p>
                </div>
                <div className="rounded-2xl bg-primary-50 px-4 py-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Orders With This Shop</p>
                  <p className="mt-2 text-xl font-black text-primary-700">{order.customerShopSummary?.totalOrders || 0}</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                {isPickup ? (
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                ) : (
                  <MapPinIcon className="h-5 w-5 text-primary-600" />
                )}
                {isPickup ? 'Pickup Details' : 'Delivery Details'}
              </h2>

              {isPickup ? (
                <div className="mt-5 rounded-2xl bg-primary-50 px-4 py-4 text-sm text-primary-800">
                  <p className="font-semibold">Pickup from the shop</p>
                  <p className="mt-2">{order.shop.address?.fullAddress}</p>
                </div>
              ) : (
                <div className="mt-5 space-y-4 text-sm text-secondary-600">
                  <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                    <p className="font-semibold text-secondary-900">Address</p>
                    <p className="mt-2">{order.deliveryDetails?.address?.fullAddress || order.deliveryDetails?.address?.street || 'Not provided'}</p>
                  </div>
                  <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                    <p className="font-semibold text-secondary-900">Contact</p>
                    <p className="mt-2">{order.deliveryDetails?.contactNumber || 'Not provided'}</p>
                  </div>
                  {order.deliveryDetails?.instructions && (
                    <div className="rounded-2xl bg-secondary-50 px-4 py-4">
                      <p className="font-semibold text-secondary-900">Instructions</p>
                      <p className="mt-2">{order.deliveryDetails.instructions}</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                <TruckIcon className="h-5 w-5 text-primary-600" />
                Order Timeline
              </h2>

              <div className="mt-5 space-y-4">
                {order.statusHistory?.map((entry, index) => (
                  <div key={`${entry.status}-${index}`} className="flex gap-3">
                    <div className="mt-1 h-3 w-3 rounded-full bg-primary-600" />
                    <div>
                      <p className="font-semibold text-secondary-900">{getOrderStatusLabel(entry.status)}</p>
                      <p className="text-sm text-secondary-500">{formatDate(entry.updatedAt, 'dd MMM yyyy, hh:mm a')}</p>
                      {entry.reason && <p className="mt-1 text-sm text-secondary-600">{entry.reason}</p>}
                    </div>
                  </div>
                ))}

                {(!order.statusHistory || order.statusHistory.length === 0) && (
                  <div className="rounded-2xl border border-dashed border-secondary-200 px-4 py-8 text-center text-sm text-secondary-500">
                    Timeline updates will appear here.
                  </div>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-3xl border border-secondary-200 bg-white p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                <CreditCardIcon className="h-5 w-5 text-primary-600" />
                Bill Summary
              </h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary-600">Subtotal</span>
                  <span className="font-semibold text-secondary-900">{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Tax</span>
                  <span className="font-semibold text-secondary-900">{formatCurrency(order.taxTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Delivery Charge</span>
                  <span className="font-semibold text-secondary-900">
                    {order.deliveryCharge > 0 ? formatCurrency(order.deliveryCharge) : 'Free'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-secondary-100 pt-3 text-base">
                  <span className="font-bold text-secondary-900">Grand Total</span>
                  <span className="font-black text-primary-700">{formatCurrency(order.totalAmount)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;

