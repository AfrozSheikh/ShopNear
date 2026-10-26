import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowDownTrayIcon,
  BanknotesIcon,
  CheckCircleIcon,
  CreditCardIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  TruckIcon,
  XCircleIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { shopsApi } from '../../api/shops';
import { downloadBlob, formatCurrency, formatDate, formatRelativeTime, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { FULFILLMENT_TYPE, ORDER_STATUS, ORDER_STATUS_COLORS, PAYMENT_METHODS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
import { getOrderClosureReason, getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orderLedger';
import { useLiveOrderEvents } from '../../hooks/useLiveOrderEvents';
import DeliveryDestination from '../../components/order/DeliveryDestination';
import DeliveryEstimateEditor from '../../components/order/DeliveryEstimateEditor';
import ShareDeliveryButton from '../../components/order/ShareDeliveryButton';
import ItemVariants from '../../components/order/ItemVariants';
import { resolveImageUrl } from '../../utils/imageUrl';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

// Statuses in which the shop can still quote or revise the expected time.
const ESTIMATE_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.READY_FOR_PICKUP,
  ORDER_STATUS.OUT_FOR_DELIVERY,
];

const PAYMENT_OPTIONS = [
  { value: PAYMENT_METHODS.CASH, label: 'Cash' },
  { value: PAYMENT_METHODS.UPI, label: 'UPI' },
  { value: PAYMENT_METHODS.CARD, label: 'Card' },
  { value: PAYMENT_METHODS.BANK_TRANSFER, label: 'Bank Transfer' },
];

const ShopOrdersSkeleton = () => (
  <SkeletonScreen label="Loading orders">
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-6 w-28 sm:h-7" />
          <Skeleton className="h-3 w-36" />
        </div>
        <Skeleton rounded="rounded-2xl" className="h-12 w-full max-w-md" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-secondary-200 bg-white p-3.5 shadow-sm sm:p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-20" />
          </div>
        ))}
      </div>
      <div className="flex gap-2 overflow-hidden rounded-2xl border border-secondary-200 bg-white p-2 shadow-sm">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} rounded="rounded-xl" className="h-9 w-24 shrink-0" />
        ))}
      </div>
      <div className="space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm">
            <div className="border-b border-secondary-100 px-5 py-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Skeleton rounded="rounded-lg" className="h-6 w-24" />
                    <Skeleton rounded="rounded-full" className="h-6 w-20" />
                    <Skeleton rounded="rounded-full" className="h-6 w-20" />
                    <Skeleton rounded="rounded-full" className="h-6 w-16" />
                  </div>
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3.5 w-56" />
                  <Skeleton className="h-3.5 w-48" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                  {Array.from({ length: 3 }).map((__, j) => (
                    <Skeleton key={j} rounded="rounded-2xl" className="h-[4.5rem]" />
                  ))}
                </div>
              </div>
            </div>
            <div className="grid gap-4 px-5 py-4 lg:grid-cols-[1.2fr,1.1fr,0.9fr]">
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((__, j) => (
                  <div key={j} className="flex gap-3">
                    <Skeleton rounded="rounded-lg" className="h-12 w-12 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="h-3.5 w-12" />
                  </div>
                ))}
              </div>
              <Skeleton rounded="rounded-2xl" className="h-28" />
              <Skeleton rounded="rounded-2xl" className="h-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </SkeletonScreen>
);

const ShopOrders = () => {
  const { shopId } = useParams();
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalAmount: 0,
    totalPaid: 0,
    totalDue: 0,
    openOrdersCount: 0,
  });
  const [shopName, setShopName] = useState('Your Shop');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [paymentDrafts, setPaymentDrafts] = useState({});
  const [openPaymentOrderId, setOpenPaymentOrderId] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, [shopId, activeTab, searchTerm]);

  useEffect(() => {
    fetchShop();
  }, [shopId]);

  const queryClient = useQueryClient();

  // A new order for this shop refreshes the list in place, no reload needed.
  useLiveOrderEvents(shopId, () => {
    fetchOrders({ silent: true });
  });

  const filteredTabs = useMemo(() => ([
    { id: 'all', label: 'All Orders' },
    { id: ORDER_STATUS.REQUESTED, label: 'Needs Action' },
    { id: 'active', label: 'In Progress' },
    { id: ORDER_STATUS.COMPLETED, label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled / Rejected' },
  ]), []);

  const fetchShop = async () => {
    try {
      const response = await shopsApi.getShopById(shopId);
      setShopName(response.data.shop?.name || 'Your Shop');
    } catch (error) {
      setShopName('Your Shop');
    }
  };

  const fetchOrders = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      const params = { page: 1, limit: 100 };

      if (searchTerm.trim()) {
        params.search = searchTerm.trim();
      }

      if (activeTab === 'cancelled') {
        params.status = `${ORDER_STATUS.CANCELLED},${ORDER_STATUS.REJECTED}`;
      } else if (activeTab === 'active') {
        params.status = [
          ORDER_STATUS.ACCEPTED,
          ORDER_STATUS.PREPARING,
          ORDER_STATUS.READY_FOR_PICKUP,
          ORDER_STATUS.OUT_FOR_DELIVERY,
        ].join(',');
      } else if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const response = await ordersApi.getShopOrders(shopId, params);
      setOrders(response.data.orders || []);
      setSummary(response.data.summary || {
        totalOrders: 0,
        totalAmount: 0,
        totalPaid: 0,
        totalDue: 0,
        openOrdersCount: 0,
      });
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const updateDraft = (orderId, patch) => {
    setPaymentDrafts((current) => ({
      ...current,
      [orderId]: {
        amount: '',
        method: PAYMENT_METHODS.CASH,
        referenceNumber: '',
        notes: '',
        ...(current[orderId] || {}),
        ...patch,
      },
    }));
  };

  const runOrderAction = async (orderId, action) => {
    try {
      setProcessingId(orderId);

      switch (action) {
        case 'accept':
          await ordersApi.acceptOrder(orderId, shopId);
          toast.success('Order accepted');
          break;
        case 'reject': {
          const reason = window.prompt('Reason for rejection');
          if (!reason) return;
          await ordersApi.rejectOrder(orderId, shopId, reason);
          toast.success('Order rejected');
          break;
        }
        case ORDER_STATUS.PREPARING:
        case ORDER_STATUS.READY_FOR_PICKUP:
        case ORDER_STATUS.OUT_FOR_DELIVERY:
        case ORDER_STATUS.COMPLETED:
          await ordersApi.updateFulfillmentStatus(orderId, shopId, action);
          toast.success('Order updated');
          break;
        default:
          break;
      }

      fetchOrders();
      // Accepting/rejecting clears the "new orders" badge in the sidebar.
      queryClient.invalidateQueries({ queryKey: ['shop-pending-summary'] });
    } catch (error) {
      toast.error(parseError(error) || 'Failed to update order');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRecordPayment = async (order) => {
    const draft = paymentDrafts[order._id] || {};

    if (!draft.amount) {
      toast.error('Enter payment amount');
      return;
    }

    try {
      setProcessingId(order._id);
      await ordersApi.recordOrderPayment(order._id, shopId, {
        amount: Number(draft.amount),
        method: draft.method || PAYMENT_METHODS.CASH,
        referenceNumber: draft.referenceNumber,
        notes: draft.notes,
      });

      toast.success('Payment recorded');
      setOpenPaymentOrderId(null);
      setPaymentDrafts((current) => ({ ...current, [order._id]: undefined }));
      fetchOrders();
    } catch (error) {
      toast.error(parseError(error) || 'Failed to record payment');
    } finally {
      setProcessingId(null);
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

  const getNextAction = (order) => {
    if (order.status === ORDER_STATUS.ACCEPTED) {
      return { value: ORDER_STATUS.PREPARING, label: 'Start Preparing' };
    }
    if (order.status === ORDER_STATUS.PREPARING) {
      return order.fulfillmentType === FULFILLMENT_TYPE.PICKUP
        ? { value: ORDER_STATUS.READY_FOR_PICKUP, label: 'Ready for Pickup' }
        : { value: ORDER_STATUS.OUT_FOR_DELIVERY, label: 'Out for Delivery' };
    }
    if ([ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.OUT_FOR_DELIVERY].includes(order.status)) {
      return { value: ORDER_STATUS.COMPLETED, label: 'Mark Completed' };
    }

    return null;
  };

  if (loading) return <ShopOrdersSkeleton />;

  return (
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold text-secondary-900 sm:text-2xl">Orders</h1>
          {shopName && <p className="truncate text-xs text-secondary-500">{shopName}</p>}
        </div>

        <div className="relative w-full max-w-md">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search by order number, customer, email or phone"
            className="w-full rounded-2xl border border-secondary-200 bg-white py-3 pl-11 pr-4 text-sm shadow-sm focus:border-primary-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-secondary-200 bg-white p-3.5 sm:p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary-500">Total Orders</p>
          <p className="mt-3 text-2xl font-black text-secondary-900">{summary.totalOrders}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3.5 sm:p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Billed</p>
          <p className="mt-3 text-2xl font-black text-emerald-700">{formatCurrency(summary.totalAmount)}</p>
        </div>
        <div className="rounded-2xl border border-primary-100 bg-primary-50 p-3.5 sm:p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-700">Collected</p>
          <p className="mt-3 text-2xl font-black text-primary-700">{formatCurrency(summary.totalPaid)}</p>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-3.5 sm:p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">Outstanding</p>
          <p className="mt-3 text-2xl font-black text-amber-700">{formatCurrency(summary.totalDue)}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-secondary-200 bg-white p-2 shadow-sm">
        <div className="flex min-w-max gap-2">
          {filteredTabs.map((tab) => (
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
          <h2 className="mt-5 text-xl font-bold text-secondary-900">No order records found</h2>
          <p className="mt-2 text-secondary-500">
            Matching customer orders will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order, index) => {
            const nextAction = getNextAction(order);
            const isPaymentPanelOpen = openPaymentOrderId === order._id;
            const paymentDraft = paymentDrafts[order._id] || {
              amount: order.amountDue || '',
              method: PAYMENT_METHODS.CASH,
              referenceNumber: '',
              notes: '',
            };

            return (
              <motion.div
                key={order._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
                className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm"
              >
                <div className="border-b border-secondary-100 px-5 py-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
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
                          {order.fulfillmentType === FULFILLMENT_TYPE.PICKUP
                            ? 'Pickup'
                            : `Delivery${order.deliveryDistanceKm != null ? ` · ${order.deliveryDistanceKm} km` : ''}`}
                        </span>
                        {order.placedWhileShopClosed && (
                          <span
                            className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800"
                            title="Placed while your shop was closed"
                          >
                            Pre-order
                          </span>
                        )}
                        {ESTIMATE_STATUSES.includes(order.status) && !order.deliveryDetails?.estimatedTime && (
                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                            {order.fulfillmentType === FULFILLMENT_TYPE.PICKUP ? 'Pickup time not set' : 'Delivery time not set'}
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="text-lg font-bold text-secondary-900">{order.customer?.fullName}</p>
                        <p className="text-sm text-secondary-500">
                          {order.deliveryDetails?.contactNumber || order.customer?.phone || 'No phone'} • {order.customer?.email || 'No email'}
                        </p>
                        <p className="mt-1 text-sm text-secondary-500">
                          Placed {formatRelativeTime(order.createdAt)} · {formatDate(order.createdAt, 'dd MMM yyyy, hh:mm a')}
                        </p>
                        {getOrderClosureReason(order) && (
                          <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700">
                            {getOrderClosureReason(order)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                      <div className="rounded-2xl bg-secondary-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Order Total</p>
                        <p className="mt-2 text-lg font-black text-secondary-900">{formatCurrency(order.totalAmount)}</p>
                      </div>
                      <div className="rounded-2xl bg-primary-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700">Collected</p>
                        <p className="mt-2 text-lg font-black text-primary-700">{formatCurrency(order.amountPaid || 0)}</p>
                      </div>
                      <div className="rounded-2xl bg-amber-50 px-4 py-3">
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Pending</p>
                        <p className="mt-2 text-lg font-black text-amber-700">{formatCurrency(order.amountDue || 0)}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 border-b border-secondary-100 px-5 py-4 lg:grid-cols-[1.2fr,1.1fr,0.9fr]">
                  {/* Every line with its chosen specialities — this is what the shop packs. */}
                  <ul className="space-y-3">
                    {order.items.map((item, itemIndex) => (
                      <li key={`${order._id}-${itemIndex}`} className="flex gap-3 text-sm">
                        <SmartImage
                          src={resolveImageUrl(item.image)}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-lg border border-secondary-100"
                          backdrop={false}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-secondary-900">{item.name}</p>
                          <ItemVariants variants={item.variants} layout="rows" className="mt-1" />
                          <p className="mt-1 text-secondary-500">
                            Qty {item.quantity} × {formatCurrency(item.price)}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold text-secondary-900">{formatCurrency(item.totalPrice)}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="rounded-2xl border border-primary-100 bg-primary-50/40 px-4 py-4">
                    <DeliveryDestination order={order} compact />
                  </div>

                  <div className="space-y-3 rounded-2xl bg-secondary-50 px-4 py-4">
                    <div className="flex items-center gap-2 text-sm text-secondary-600">
                      {order.paymentMethod === 'razorpay' ? <CreditCardIcon className="h-4 w-4" /> : <BanknotesIcon className="h-4 w-4" />}
                      {order.paymentMethod === PAYMENT_METHODS.PAY_LATER ? 'Pay later ledger' : getPaymentMethodLabel(order.paymentMethod)}
                    </div>
                    {order.paymentSummary?.lastPaymentAt && (
                      <p className="text-sm text-secondary-600">
                        Last payment {formatRelativeTime(order.paymentSummary.lastPaymentAt)}
                        {order.paymentSummary?.lastPaymentMethod ? ` via ${getPaymentMethodLabel(order.paymentSummary.lastPaymentMethod)}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-4 px-5 py-4">
                  {ESTIMATE_STATUSES.includes(order.status) && (
                    <DeliveryEstimateEditor
                      order={order}
                      shopId={shopId}
                      onUpdated={() => fetchOrders({ silent: true })}
                      compact
                    />
                  )}

                  <div className="flex flex-wrap gap-3">
                    {order.status === ORDER_STATUS.REQUESTED && order.checkoutStage === 'awaiting_payment' && (
                      <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700">
                        Awaiting online payment
                      </span>
                    )}

                    {order.status === ORDER_STATUS.REQUESTED && order.checkoutStage !== 'awaiting_payment' && (
                      <>
                        <button
                          type="button"
                          onClick={() => runOrderAction(order._id, 'accept')}
                          disabled={processingId === order._id}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          <CheckCircleIcon className="h-4 w-4" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => runOrderAction(order._id, 'reject')}
                          disabled={processingId === order._id}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50"
                        >
                          <XCircleIcon className="h-4 w-4" />
                          Reject
                        </button>
                      </>
                    )}

                    {nextAction && (
                      <button
                        type="button"
                        onClick={() => runOrderAction(order._id, nextAction.value)}
                        disabled={processingId === order._id}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        <TruckIcon className="h-4 w-4" />
                        {nextAction.label}
                      </button>
                    )}

                    {/* The list does not populate the shop, so name it for the message. */}
                    <ShareDeliveryButton order={{ ...order, shop: { name: shopName } }} />

                    {order.amountDue > 0 && ![ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(order.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPaymentOrderId(isPaymentPanelOpen ? null : order._id);
                          updateDraft(order._id, { amount: order.amountDue });
                        }}
                        className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700"
                      >
                        Record Payment
                      </button>
                    )}

                    {(order.paymentStatus === 'success' || order.invoice?.url) && (
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(order)}
                        disabled={downloadingInvoiceId === order._id}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-50"
                      >
                        <ArrowDownTrayIcon className="h-4 w-4" />
                        {downloadingInvoiceId === order._id ? 'Downloading...' : 'Invoice'}
                      </button>
                    )}

                    <Link
                      to={`/dashboard/shop/${shopId}/orders/${order._id}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-secondary-200 px-4 py-2 text-sm font-semibold text-secondary-700"
                    >
                      <EyeIcon className="h-4 w-4" />
                      View Record
                    </Link>
                  </div>

                  {isPaymentPanelOpen && (
                    <div className="rounded-2xl border border-primary-100 bg-primary-50 px-4 py-4">
                      <h3 className="text-sm font-bold text-primary-900">Record collected payment</h3>
                      <p className="mt-1 text-sm text-primary-700">
                        Pending amount: {formatCurrency(order.amountDue || 0)}
                      </p>

                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-primary-800">
                            Amount
                          </label>
                          <input
                            type="number"
                            min="1"
                            max={order.amountDue || undefined}
                            step="0.01"
                            value={paymentDraft.amount}
                            onChange={(event) => updateDraft(order._id, { amount: event.target.value })}
                            className="w-full rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-primary-800">
                            Method
                          </label>
                          <select
                            value={paymentDraft.method}
                            onChange={(event) => updateDraft(order._id, { method: event.target.value })}
                            className="w-full rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                          >
                            {PAYMENT_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-primary-800">
                            Reference
                          </label>
                          <input
                            type="text"
                            value={paymentDraft.referenceNumber}
                            onChange={(event) => updateDraft(order._id, { referenceNumber: event.target.value })}
                            placeholder="Txn / receipt number"
                            className="w-full rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-[0.16em] text-primary-800">
                            Notes
                          </label>
                          <input
                            type="text"
                            value={paymentDraft.notes}
                            onChange={(event) => updateDraft(order._id, { notes: event.target.value })}
                            placeholder="Optional note"
                            className="w-full rounded-xl border border-primary-200 bg-white px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleRecordPayment(order)}
                          disabled={processingId === order._id}
                          className="rounded-xl bg-primary-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          Save Payment
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenPaymentOrderId(null)}
                          className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ShopOrders;
