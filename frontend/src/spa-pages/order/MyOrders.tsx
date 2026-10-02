// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  BanknotesIcon,
  ClockIcon,
  CreditCardIcon,
  EyeIcon,
  ShoppingBagIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { downloadBlob, formatCurrency, formatRelativeTime, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { FULFILLMENT_TYPE, ORDER_STATUS, ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
import { getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orderLedger';
import { variantsToSelection } from '../../utils/productOptions';
import { resolveImageUrl } from '../../utils/imageUrl';
import ItemVariants from '../../components/order/ItemVariants';
import OrderItemDetails from '../../components/order/OrderItemDetails';
import { getExpectedDeliveryText, getStatusMessage, hasOpenDelivery } from '../../utils/orderProgress';
import { useCustomerOrderUpdates } from '../../hooks/useCustomerOrderUpdates';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

const OrderCardSkeleton = () => (
  <div aria-hidden="true" className="rounded-2xl border border-secondary-200 bg-white shadow-sm">
    <div className="flex flex-col gap-4 border-b border-secondary-100 px-5 py-5 md:flex-row md:items-start md:justify-between">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton rounded="rounded-lg" className="h-6 w-24" />
          <Skeleton rounded="rounded-full" className="h-6 w-20" />
          <Skeleton rounded="rounded-full" className="h-6 w-16" />
          <Skeleton rounded="rounded-full" className="h-6 w-20" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3.5 w-36" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 md:min-w-[360px]">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl bg-secondary-50 px-4 py-3">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="mt-2.5 h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
    <div className="space-y-3 border-b border-secondary-100 px-5 py-4">
      {[1, 2].map((i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton rounded="rounded-lg" className="h-12 w-12 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-3.5 w-14" />
        </div>
      ))}
      <div className="grid gap-2 pt-1 sm:grid-cols-2">
        <Skeleton rounded="rounded-xl" className="h-12 w-full" />
      </div>
    </div>
    <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
      <Skeleton rounded="rounded-full" className="h-7 w-28" />
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton rounded="rounded-xl" className="h-9 w-24" />
        <Skeleton rounded="rounded-xl" className="h-9 w-44" />
      </div>
    </div>
  </div>
);

// Cards list this many lines; the details page shows every one.
const VISIBLE_ITEMS = 5;

const summaryCards = [
  { key: 'totalAmount', label: 'Total Purchased', tone: 'text-secondary-900 bg-white' },
  { key: 'totalPaid', label: 'Paid Till Now', tone: 'text-emerald-700 bg-emerald-50' },
  { key: 'totalDue', label: 'Remaining Due', tone: 'text-amber-700 bg-amber-50' },
  { key: 'openOrdersCount', label: 'Open Dues', tone: 'text-primary-700 bg-primary-50', count: true },
];

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalAmount: 0,
    totalPaid: 0,
    totalDue: 0,
    openOrdersCount: 0,
  });
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [activeTab]);

  // Any order update from a shop refreshes the list in place.
  useCustomerOrderUpdates(() => fetchOrders({ silent: true }));

  const fetchOrders = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const params = { page: 1, limit: 50 };

      if (activeTab === 'cancelled') {
        params.status = `${ORDER_STATUS.CANCELLED},${ORDER_STATUS.REJECTED}`;
      } else if (activeTab === 'active') {
        params.status = [
          ORDER_STATUS.REQUESTED,
          ORDER_STATUS.ACCEPTED,
          ORDER_STATUS.PREPARING,
          ORDER_STATUS.READY_FOR_PICKUP,
          ORDER_STATUS.OUT_FOR_DELIVERY,
        ].join(',');
      } else if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const response = await ordersApi.getMyOrders(params);
      setOrders(response.data.orders || []);
      setSummary(response.data.summary || {
        totalOrders: 0,
        totalAmount: 0,
        totalPaid: 0,
        totalDue: 0,
        openOrdersCount: 0,
      });
    } catch (error) {
      if (!silent) toast.error(parseError(error) || 'Failed to load orders');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    const reason = window.prompt('Why do you want to cancel this order?');
    if (!reason) return;

    try {
      await ordersApi.cancelOrder(orderId, reason);
      toast.success('Order cancelled successfully');
      fetchOrders();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to cancel order');
    }
  };

  const handleReorder = async (order) => {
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
      fetchOrders();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to reorder');
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      setDownloadingInvoiceId(order._id);
      const response = await paymentsApi.downloadInvoice(order._id);
      const filename =
        getFilenameFromDisposition(response.headers['content-disposition']) ||
        `invoice-${order.orderNumber}.pdf`;

      downloadBlob(response.data, filename);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to download invoice');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  if (loading) {
    return (
      <SkeletonScreen label="Loading orders" className="min-h-screen bg-secondary-50">
        {/* ══ NAV BACK ══ */}
        <div className="bg-white border-b border-secondary-100">
          <div className="container-custom">
            <div className="flex items-center gap-3 py-3">
              <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
                ← Home
              </Link>
              <Link to="/products" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
                Products →
              </Link>
            </div>
          </div>
        </div>

        <div className="container-custom py-8 sm:py-12 max-w-5xl space-y-5 sm:space-y-8">
          <Skeleton className="h-7 w-40 sm:h-8" />

          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((card) => (
              <div key={card} className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="mt-4 h-7 w-20" />
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-secondary-200 bg-white p-2 shadow-sm">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((tab) => (
                <Skeleton key={tab} rounded="rounded-xl" className="h-9 w-28 shrink-0" />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {[1, 2, 3].map((row) => (
              <OrderCardSkeleton key={row} />
            ))}
          </div>
        </div>
      </SkeletonScreen>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/products" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Products →
            </Link>
          </div>
        </div>
      </div>

      <div className="container-custom py-8 sm:py-12 max-w-5xl space-y-5 sm:space-y-8">
        <h1 className="text-xl font-bold text-secondary-900 sm:text-2xl">My Orders</h1>

        <div className="grid gap-4 md:grid-cols-4">
          {summaryCards.map((card) => (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl border border-secondary-200 p-3.5 sm:p-5 shadow-sm ${card.tone}`}
            >
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary-500">{card.label}</p>
              <p className="mt-3 text-2xl font-black">
                {card.count ? summary[card.key] : formatCurrency(summary[card.key])}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-secondary-200 bg-white p-2 shadow-sm">
          <div className="flex min-w-max gap-2">
            {[
              { id: 'all', label: 'All Orders' },
              { id: ORDER_STATUS.REQUESTED, label: 'Requested' },
              { id: 'active', label: 'In Progress' },
              { id: ORDER_STATUS.COMPLETED, label: 'Completed' },
              { id: 'cancelled', label: 'Cancelled / Rejected' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'text-secondary-600 hover:bg-secondary-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-secondary-200 bg-white px-8 py-10 sm:py-16 text-center shadow-sm">
            <ShoppingBagIcon className="mx-auto h-14 w-14 text-secondary-300" />
            <h2 className="mt-5 text-xl font-bold text-secondary-900">No records found</h2>
            <p className="mt-2 text-secondary-500">
              Orders will appear here once you start buying from shops.
            </p>
            <Link to="/" className="mt-6 inline-flex rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, index) => {
              const canCancel = [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED].includes(order.status);
              const canDownloadInvoice = order.paymentStatus === 'success' || order.invoice?.url;
              const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;

              return (
                <motion.div
                  key={order._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-2xl border border-secondary-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-4 border-b border-secondary-100 px-5 py-5 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-secondary-100 px-3 py-1 text-xs font-bold text-secondary-800">
                          #{order.orderNumber}
                        </span>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS_COLORS[order.status] || 'bg-secondary-100 text-secondary-700'}`}>
                          {getOrderStatusLabel(order.status)}
                        </span>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS_COLORS[order.paymentStatus] || 'bg-secondary-100 text-secondary-700'}`}>
                          {getPaymentStatusLabel(order.paymentStatus)}
                        </span>
                        <span className="rounded-full bg-secondary-100 px-3 py-1 text-xs font-semibold text-secondary-700">
                          {isPickup ? 'Store Pickup' : 'Delivery'}
                        </span>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-secondary-900">{order.shop?.name}</p>
                        <p className="text-sm text-secondary-500">
                          {order.items.length} items • ordered {formatRelativeTime(order.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 md:min-w-[360px]">
                      <div className="rounded-2xl bg-secondary-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Bill Amount</p>
                        <p className="mt-2 text-lg font-black text-secondary-900">{formatCurrency(order.totalAmount)}</p>
                      </div>
                      <div className="rounded-2xl bg-emerald-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Paid</p>
                        <p className="mt-2 text-lg font-black text-emerald-700">{formatCurrency(order.amountPaid || 0)}</p>
                      </div>
                      <div className="rounded-2xl bg-amber-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Remaining</p>
                        <p className="mt-2 text-lg font-black text-amber-700">{formatCurrency(order.amountDue || 0)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 border-b border-secondary-100 px-5 py-4">
                    {order.items.length > 1 && (
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary-500">{order.items.length} Items</p>
                    )}
                    <ol className="space-y-3">
                      {order.items.slice(0, VISIBLE_ITEMS).map((item, itemIndex) => (
                        <li key={`${order._id}-${itemIndex}`} className="flex items-start gap-3 text-sm">
                          <SmartImage
                            src={resolveImageUrl(item.image)}
                            alt={item.name}
                            className="h-12 w-12 shrink-0 rounded-lg border border-secondary-100"
                            backdrop={false}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-secondary-900">
                              {order.items.length > 1 && `${itemIndex + 1}. `}{item.name}
                            </p>
                            <OrderItemDetails item={item} className="mt-0.5" />
                            <ItemVariants variants={item.variants} layout="rows" className="mt-1" />
                            <p className="mt-1 text-secondary-500">Qty: {item.quantity} × {formatCurrency(item.price)}</p>
                          </div>
                          <span className="shrink-0 font-semibold text-secondary-900">{formatCurrency(item.totalPrice)}</span>
                        </li>
                      ))}
                    </ol>
                    {order.items.length > VISIBLE_ITEMS && (
                      <p className="text-xs font-medium text-secondary-500">
                        +{order.items.length - VISIBLE_ITEMS} more items — view the order for all of them
                      </p>
                    )}

                    <div className="grid gap-2 pt-1 sm:grid-cols-2">
                      <div className="rounded-xl bg-secondary-50 px-3 py-2">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-secondary-500">Status</p>
                        <p className={`mt-0.5 text-sm font-bold ${[ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status) ? 'text-red-700' : 'text-secondary-900'}`}>
                          {getStatusMessage(order)}
                        </p>
                      </div>
                      {hasOpenDelivery(order) && (
                        <div className="flex items-start gap-2 rounded-xl bg-primary-50 px-3 py-2">
                          <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-700">
                              {isPickup ? 'Ready for pickup by' : 'Expected Delivery'}
                            </p>
                            <p className={`mt-0.5 text-sm ${order.deliveryDetails?.estimatedTime ? 'font-bold text-secondary-900' : 'text-secondary-600'}`}>
                              {getExpectedDeliveryText(order)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex flex-wrap items-center gap-3 text-sm text-secondary-500">
                      <span className="inline-flex items-center gap-1 rounded-full bg-secondary-100 px-3 py-1">
                        {order.paymentMethod === 'razorpay' ? <CreditCardIcon className="h-4 w-4" /> : <BanknotesIcon className="h-4 w-4" />}
                        {getPaymentMethodLabel(order.paymentMethod)}
                      </span>
                      {order.paymentSummary?.lastPaymentAt && (
                        <span>Last payment {formatRelativeTime(order.paymentSummary.lastPaymentAt)}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {canDownloadInvoice && (
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(order)}
                          disabled={downloadingInvoiceId === order._id}
                          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4" />
                          {downloadingInvoiceId === order._id ? 'Downloading...' : 'Invoice'}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order._id)}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                        >
                          <XCircleIcon className="h-4 w-4" />
                          Cancel
                        </button>
                      )}
                      {order.status === ORDER_STATUS.COMPLETED && (
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50"
                        >
                          Reorder
                        </button>
                      )}
                      <Link
                        to={`/orders/${order._id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
                      >
                        <EyeIcon className="h-4 w-4" />
                        View Order Details
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyOrders;

