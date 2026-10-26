import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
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
import { getOrderClosureReason, getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orderLedger';
import DeliveryDestination from '../../components/order/DeliveryDestination';
import DeliveryEstimate from '../../components/order/DeliveryEstimate';
import DeliveryEstimateEditor from '../../components/order/DeliveryEstimateEditor';
import ItemVariants from '../../components/order/ItemVariants';
import OrderStatusTracker from '../../components/order/OrderStatusTracker';
import OrderLiveStatus from '../../components/order/OrderLiveStatus';
import ShareDeliveryButton from '../../components/order/ShareDeliveryButton';
import { hasOpenDelivery } from '../../utils/orderProgress';
import { useCustomerOrderUpdates } from '../../hooks/useCustomerOrderUpdates';
import { getOrderItemImage, variantsToSelection } from '../../utils/productOptions';
import OrderItemDetails from '../../components/order/OrderItemDetails';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonCircle, SkeletonScreen, SkeletonText } from '../../components/ui/Skeleton';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#94a3b8">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

// How often an open order re-checks its status while the page is visible.
const ORDER_REFRESH_MS = 30000;

// Statuses in which the shop can still quote or revise the expected time.
const ESTIMATE_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];


const SkeletonCard = ({ children }) => (
  <div className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm">{children}</div>
);

const SkeletonItemRows = ({ rows = 2 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-3">
        <Skeleton rounded="rounded-xl" className="h-14 w-14 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-4 w-14" />
      </div>
    ))}
  </div>
);

/**
 * Mirrors both renders of the loaded page — the mobile tracking view and the
 * desktop record — which look the same for customers and for sellers in ShopLayout.
 */
const OrderDetailsSkeleton = ({ onBack }) => (
  <SkeletonScreen label="Loading order">
    {/* Mobile */}
    <div className="md:hidden bg-secondary-50 min-h-screen pb-6">
      <div className="bg-white sticky top-0 z-30 border-b border-secondary-100">
        <div className="flex items-center px-3 py-3">
          <button type="button" onClick={onBack} aria-label="Back" className="p-1.5 rounded-full hover:bg-secondary-100">
            <ChevronLeftIcon className="h-6 w-6 text-secondary-800" />
          </button>
          <h1 className="flex-1 text-center text-base font-bold text-secondary-900">Order Tracking</h1>
          <span className="p-2">
            <ShareIcon className="h-5 w-5 text-secondary-300" />
          </span>
        </div>
      </div>
      <div className="px-4 pt-4 space-y-1.5">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-32" />
        <div className="flex gap-1.5 pt-1">
          <Skeleton rounded="rounded-full" className="h-5 w-16" />
          <Skeleton rounded="rounded-full" className="h-5 w-14" />
        </div>
      </div>
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4">
        <Skeleton className="mb-3 h-4 w-20" />
        <SkeletonItemRows rows={2} />
      </div>
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4 space-y-2">
        <Skeleton className="h-4 w-28" />
        <SkeletonText lines={2} />
      </div>
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <SkeletonCircle className="h-6 w-6" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-2.5 w-1/4" />
            </div>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-3 flex items-center gap-3">
        <SkeletonCircle className="h-11 w-11" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-2.5 w-1/3" />
        </div>
        <SkeletonCircle className="h-9 w-9" />
      </div>
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-14" />
          </div>
        ))}
      </div>
      <div className="mx-4 mt-4">
        <Skeleton rounded="rounded-xl" className="h-12 w-full" />
      </div>
    </div>

    {/* Desktop */}
    <div className="hidden md:block min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom max-w-6xl space-y-4 sm:space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-secondary-600 transition-colors hover:text-primary-600"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back
        </button>

        <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm">
          <div className="bg-primary-700 px-6 py-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <div className="h-3.5 w-24 rounded-md bg-white/25" />
                <div className="h-8 w-48 rounded-md bg-white/25" />
                <div className="h-3.5 w-40 rounded-md bg-white/25" />
              </div>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-6 w-20 rounded-full bg-white/20" />
                ))}
              </div>
            </div>
          </div>
          <div className="grid gap-4 border-b border-secondary-100 px-6 py-5 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-2xl bg-secondary-50 px-4 py-4">
                <Skeleton className="h-2.5 w-20" />
                <Skeleton className="mt-3 h-7 w-24" />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 px-6 py-4">
            <Skeleton rounded="rounded-xl" className="h-9 w-28" />
            <Skeleton rounded="rounded-xl" className="h-9 w-24" />
            <Skeleton rounded="rounded-xl" className="h-9 w-24" />
          </div>
        </div>

        <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.35fr,0.95fr]">
          <div className="space-y-4 sm:space-y-6">
            <SkeletonCard>
              <Skeleton className="mb-5 h-5 w-32" />
              <SkeletonItemRows rows={3} />
            </SkeletonCard>
            <SkeletonCard>
              <Skeleton className="mb-5 h-5 w-36" />
              <div className="grid gap-4 md:grid-cols-2">
                <Skeleton rounded="rounded-2xl" className="h-20 w-full" />
                <Skeleton rounded="rounded-2xl" className="h-20 w-full" />
              </div>
            </SkeletonCard>
          </div>
          <div className="space-y-4 sm:space-y-6">
            <SkeletonCard>
              <Skeleton className="mb-5 h-5 w-32" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex justify-between">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-16" />
                  </div>
                ))}
              </div>
            </SkeletonCard>
            <SkeletonCard>
              <Skeleton className="mb-4 h-5 w-28" />
              <SkeletonText lines={3} />
            </SkeletonCard>
            <SkeletonCard>
              <Skeleton className="mb-4 h-5 w-24" />
              <div className="flex items-center gap-3">
                <SkeletonCircle className="h-11 w-11" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
              </div>
            </SkeletonCard>
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);


const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  // Set by checkout when it lands here straight after placing the order.
  const justPlaced = Boolean(useLocation().state?.justPlaced);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // `silent` refreshes in place (no skeleton, no redirect) when the shop updates the order.
  const fetchOrder = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const response = await ordersApi.getOrderById(id);
      setOrder(response.data.order);
    } catch (error) {
      if (silent) return;
      toast.error(parseError(error) || 'Failed to load order');
      navigate(-1);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Status or delivery-time changes by the shop reach this page via the polled notification feed.
  useCustomerOrderUpdates(() => fetchOrder({ silent: true }), id);

  // Not every status change produces a notification, so an open order also
  // re-checks itself every 30 s (and when the tab comes back into view).
  const orderIsOpen = hasOpenDelivery(order);
  useEffect(() => {
    if (!orderIsOpen) return undefined;
    const refresh = () => {
      if (document.visibilityState === 'visible') fetchOrder({ silent: true });
    };
    const timer = setInterval(refresh, ORDER_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, orderIsOpen]);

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
          ...(item.variants?.length ? { variants: variantsToSelection(item.variants) } : {}),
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
    return <OrderDetailsSkeleton onBack={() => navigate(-1)} />;
  }

  if (!order) {
    return null;
  }

  const isCustomer = order.customer?._id === user?._id;
  const canCancel = isCustomer && [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING].includes(order.status);
  const canDownloadInvoice = order.paymentStatus === 'success' || Boolean(order.invoice?.url);
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const canSetEstimate = !isCustomer && ESTIMATE_STATUSES.includes(order.status);
  // The estimate endpoint returns the bare order; keep the populated fields we already have.
  const handleEstimateUpdated = (updated) => {
    if (updated?.deliveryDetails) {
      setOrder((current) => ({ ...current, deliveryDetails: updated.deliveryDetails }));
    }
  };

  return (
    <>
    {/* ═══════════════════════════════════════════════════════════
        MOBILE ORDER TRACKING — timeline view
        ═══════════════════════════════════════════════════════════ */}
    <MobileOrderTracking
      order={order}
      navigate={navigate}
      handleShare={handleShare}
      handleReorder={handleReorder}
      handleCancel={handleCancel}
      handleDownloadInvoice={handleDownloadInvoice}
      canCancel={canCancel}
      canDownloadInvoice={canDownloadInvoice}
      isCustomer={isCustomer}
      isPickup={isPickup}
      cancelling={cancelling}
      downloadingInvoice={downloadingInvoice}
      canSetEstimate={canSetEstimate}
      onEstimateUpdated={handleEstimateUpdated}
      justPlaced={justPlaced}
    />

    <div className="hidden md:block min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom max-w-6xl space-y-4 sm:space-y-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-secondary-600 transition-colors hover:text-primary-600"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Back
        </button>

        {isCustomer && <OrderLiveStatus order={order} justPlaced={justPlaced} />}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm"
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
                {order.placedWhileShopClosed && (
                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
                    Pre-order · placed while the shop was closed
                  </span>
                )}
              </div>
            </div>
            {!isCustomer && getOrderClosureReason(order) && (
              <p className="mt-4 rounded-xl bg-white/95 px-3 py-2 text-sm font-medium text-red-700">
                {getOrderClosureReason(order)}
              </p>
            )}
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
            {!isCustomer && <ShareDeliveryButton order={order} />}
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

        {isCustomer && <DeliveryEstimate order={order} />}
        {canSetEstimate && (
          <DeliveryEstimateEditor order={order} shopId={order.shop._id} onUpdated={handleEstimateUpdated} />
        )}

        <div className="grid gap-3 sm:gap-6 lg:grid-cols-[1.35fr,0.95fr]">
          <div className="space-y-4 sm:space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
            >
              <h2 className="text-xl font-bold text-secondary-900">Items Purchased</h2>
              <div className="mt-5 space-y-4">
                {order.items.map((item, index) => {
                  const productId = typeof item.product === 'object' ? item.product._id : item.product;

                  return (
                    <div key={`${order._id}-${index}`} className="flex items-start justify-between gap-4 rounded-2xl border border-secondary-100 px-4 py-4">
                      <div className="flex min-w-0 items-start gap-4">
                        <SmartImage
                          src={getImageUrl(getOrderItemImage(item))}
                          alt={item.name}
                          className="h-16 w-16 shrink-0 rounded-xl"
                          backdrop={false}
                        />
                        <div className="min-w-0 space-y-1.5">
                          <Link to={`/products/${productId}`} className="font-semibold text-secondary-900 hover:text-primary-600">
                            {item.name}
                          </Link>
                          <OrderItemDetails item={item} />
                          <ItemVariants variants={item.variants} layout="rows" />
                          <p className="text-sm text-secondary-500">
                            Qty {item.quantity} × {formatCurrency(item.price)}{item.unit ? ` / ${item.unit}` : ''}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-base font-bold text-secondary-900">{formatCurrency(item.totalPrice)}</p>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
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

          <div className="space-y-4 sm:space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                Shop Summary
              </h2>

              <div className="mt-5 flex items-start gap-4">
                <SmartImage
                  src={getImageUrl(order.shop.images?.[0]?.url)}
                  alt={order.shop.name}
                  className="h-16 w-16 rounded-2xl"
                  backdrop={false}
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
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                {isPickup ? (
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                ) : (
                  <MapPinIcon className="h-5 w-5 text-primary-600" />
                )}
                {isPickup ? 'Pickup Details' : 'Delivery Details'}
              </h2>

              {isPickup && isCustomer ? (
                <div className="mt-5 rounded-2xl bg-primary-50 px-4 py-4 text-sm text-primary-800">
                  <p className="font-semibold">Pickup from the shop</p>
                  <p className="mt-2">{order.shop.address?.fullAddress}</p>
                </div>
              ) : (
                <div className="mt-5 rounded-2xl bg-secondary-50 px-4 py-4">
                  <DeliveryDestination order={order} showCustomer={!isCustomer} />
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
            >
              <h2 className="flex items-center gap-2 text-xl font-bold text-secondary-900">
                <TruckIcon className="h-5 w-5 text-primary-600" />
                Order Status
              </h2>

              <div className="mt-4">
                <OrderStatusTracker order={order} />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6 shadow-sm"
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
                  <span className="text-secondary-600">
                    Delivery Charge
                    {order.deliveryDistanceKm != null && <span className="text-xs text-secondary-400"> ({order.deliveryDistanceKm} km)</span>}
                  </span>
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
    </>
  );
};

/* ════════════════════════════════════════════════════════════════
   MOBILE ORDER TRACKING — clean timeline layout
   ════════════════════════════════════════════════════════════════ */
const MobileOrderTracking = ({
  order,
  navigate,
  handleShare,
  handleReorder,
  handleCancel,
  handleDownloadInvoice,
  canCancel,
  canDownloadInvoice,
  isCustomer,
  isPickup,
  cancelling,
  downloadingInvoice,
  canSetEstimate,
  onEstimateUpdated,
  justPlaced,
}) => {
  const isDelivered = order.status === ORDER_STATUS.COMPLETED;

  return (
    <div className="md:hidden bg-secondary-50 min-h-screen pb-6">
      {/* Header */}
      <div className="bg-white sticky top-0 z-30 border-b border-secondary-100">
        <div className="flex items-center px-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-full hover:bg-secondary-100">
            <ChevronLeftIcon className="h-6 w-6 text-secondary-800" />
          </button>
          <h1 className="flex-1 text-center text-base font-bold text-secondary-900">Order Tracking</h1>
          <button onClick={handleShare} className="p-2 rounded-full hover:bg-secondary-100">
            <ShareIcon className="h-5 w-5 text-secondary-700" />
          </button>
        </div>
      </div>

      {isCustomer && <OrderLiveStatus order={order} justPlaced={justPlaced} className="mx-4 mt-4" />}

      {/* Order ID card */}
      <div className="px-4 pt-4">
        <p className="text-sm font-extrabold text-secondary-900">Order ID: {order.orderNumber}</p>
        <p className="text-xs text-secondary-500 mt-0.5">
          Placed on {formatDate(order.createdAt, 'dd MMM yyyy, hh:mm a')}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${ORDER_STATUS_COLORS[order.status] || 'bg-secondary-100 text-secondary-700'}`}>
            {getOrderStatusLabel(order.status)}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${PAYMENT_STATUS_COLORS[order.paymentStatus] || 'bg-secondary-100 text-secondary-700'}`}>
            Payment: {getPaymentStatusLabel(order.paymentStatus)}
          </span>
          {order.placedWhileShopClosed && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
              Pre-order
            </span>
          )}
        </div>
        {!isCustomer && getOrderClosureReason(order) && (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
            {getOrderClosureReason(order)}
          </p>
        )}
      </div>

      {/* Items with their chosen specialities */}
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4">
        <p className="text-sm font-extrabold text-secondary-900">Items ({order.items?.length || 0})</p>
        <ul className="mt-3 divide-y divide-secondary-100">
          {order.items?.map((item, index) => (
            <li key={`${order._id}-m-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <SmartImage
                src={getImageUrl(getOrderItemImage(item))}
                alt={item.name}
                className="h-14 w-14 shrink-0 rounded-xl"
                backdrop={false}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-secondary-900 line-clamp-2">{item.name}</p>
                <OrderItemDetails item={item} className="mt-0.5" />
                <ItemVariants variants={item.variants} className="mt-1" />
                <p className="mt-1 text-xs text-secondary-500">
                  Qty {item.quantity} × {formatCurrency(item.price)}
                </p>
              </div>
              <p className="shrink-0 text-sm font-extrabold text-secondary-900">{formatCurrency(item.totalPrice)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-secondary-100 pt-3">
          <span className="text-sm font-bold text-secondary-900">Total</span>
          <span className="text-base font-extrabold text-primary-600">{formatCurrency(order.totalAmount)}</span>
        </div>
      </div>

      {/* Where the order goes — the shop owner needs this to deliver it */}
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4">
        <DeliveryDestination order={order} showCustomer={!isCustomer} compact />
      </div>

      {isCustomer && <DeliveryEstimate order={order} className="mx-4 mt-4" />}
      {canSetEstimate && (
        <div className="mx-4 mt-4">
          <DeliveryEstimateEditor order={order} shopId={order.shop._id} onUpdated={onEstimateUpdated} compact />
        </div>
      )}

      {/* Order status */}
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4">
        <p className="text-sm font-extrabold text-secondary-900">Order Status</p>
        <div className="mt-2">
          <OrderStatusTracker order={order} compact />
        </div>
      </div>

      {/* Shop card */}
      {order.shop && (
        <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary-50 flex items-center justify-center">
              <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-secondary-400 font-bold">{isPickup ? 'Pickup From' : 'Sold By'}</p>
              <p className="text-sm font-extrabold text-secondary-900 truncate">{order.shop.name}</p>
            </div>
            {order.shop.contactNumber && (
              <a href={`tel:${order.shop.contactNumber}`} className="w-9 h-9 rounded-full bg-primary-500 text-white flex items-center justify-center">
                <PhoneIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="mx-4 mt-4 bg-white rounded-2xl border border-secondary-100 p-4">
        <div className="flex justify-between text-xs text-secondary-600">
          <span>Items ({order.items?.length || 0})</span>
          <span className="text-secondary-900 font-semibold">{formatCurrency(order.subtotal || order.totalAmount)}</span>
        </div>
        {order.deliveryCharge > 0 && (
          <div className="flex justify-between text-xs text-secondary-600 mt-2">
            <span>Delivery{order.deliveryDistanceKm != null ? ` (${order.deliveryDistanceKm} km)` : ''}</span>
            <span className="text-secondary-900 font-semibold">{formatCurrency(order.deliveryCharge)}</span>
          </div>
        )}
        <div className="border-t border-secondary-100 mt-3 pt-3 flex justify-between">
          <span className="text-sm font-bold text-secondary-900">Total</span>
          <span className="text-base font-extrabold text-primary-600">{formatCurrency(order.totalAmount)}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="mx-4 mt-4 space-y-2">
        {!isCustomer && <ShareDeliveryButton order={order} block />}
        {isDelivered && isCustomer && (
          <button
            onClick={handleReorder}
            className="w-full py-3.5 rounded-xl bg-primary-500 text-white font-bold text-sm shadow-lg shadow-primary-500/30"
          >
            Reorder
          </button>
        )}
        {canCancel && (
          <button
            disabled={cancelling}
            onClick={handleCancel}
            className="w-full py-3 rounded-xl border-2 border-red-200 text-red-600 font-bold text-sm disabled:opacity-50"
          >
            {cancelling ? 'Cancelling…' : 'Cancel Order'}
          </button>
        )}
        {canDownloadInvoice && (
          <button
            disabled={downloadingInvoice}
            onClick={handleDownloadInvoice}
            className="w-full py-3 rounded-xl border-2 border-secondary-200 text-secondary-800 font-bold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <ArrowDownTrayIcon className="h-4 w-4" />
            {downloadingInvoice ? 'Downloading…' : 'Download Invoice'}
          </button>
        )}
        <Link
          to={isCustomer ? '/orders' : `/dashboard/shop/${order.shop?._id}/orders`}
          className="block w-full py-3 rounded-xl border-2 border-secondary-200 text-secondary-800 font-bold text-sm text-center"
        >
          {isCustomer ? 'View All Orders' : 'Back to Shop Orders'}
        </Link>
      </div>
    </div>
  );
};

export default OrderDetails;
