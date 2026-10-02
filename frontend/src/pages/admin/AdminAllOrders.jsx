import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { format } from 'date-fns';
import {
  ShoppingBagIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  TruckIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  BuildingStorefrontIcon,
  UserCircleIcon,
  CurrencyRupeeIcon,
  EyeIcon,
  ArrowTopRightOnSquareIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

// .skeleton paints a light shimmer; on dark panels use a translucent block instead.
const ON_DARK = { background: 'rgba(255, 255, 255, 0.12)', animation: 'none' };
import { Spinner } from '../../components/ui/Loader';

const STATUS_CONFIG = {
  requested:        { label: 'Requested',        color: 'bg-blue-100 text-blue-700 border-blue-200',     dot: 'bg-blue-500'    },
  accepted:         { label: 'Accepted',          color: 'bg-indigo-100 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  preparing:        { label: 'Preparing',         color: 'bg-amber-100 text-amber-700 border-amber-200',   dot: 'bg-amber-500'  },
  ready_for_pickup: { label: 'Ready for Pickup',  color: 'bg-purple-100 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  out_for_delivery: { label: 'Out for Delivery',  color: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  completed:        { label: 'Completed',         color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  cancelled:        { label: 'Cancelled',         color: 'bg-red-100 text-red-700 border-red-200',         dot: 'bg-red-500'    },
  rejected:         { label: 'Rejected',          color: 'bg-rose-100 text-rose-700 border-rose-200',      dot: 'bg-rose-500'   },
};

const PAYMENT_METHODS = {
  razorpay: 'Razorpay', cash: 'Cash', pay_later: 'Pay Later',
  upi: 'UPI', card: 'Card', bank_transfer: 'Bank Transfer',
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

// ─── Order Detail Drawer ─────────────────────────────────────────────────────
function OrderDetailDrawer({ orderId, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-order-detail', orderId],
    queryFn: async () => {
      const res = await adminApi.getOrderById(orderId);
      return res.data;
    },
    enabled: !!orderId,
  });

  const order = data?.order;
  const payments = data?.payments || [];

  const deliverySteps = [
    { key: 'requested', label: 'Order Placed' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'preparing', label: 'Preparing' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'completed', label: 'Delivered' },
  ];

  const statusOrder = ['requested', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed'];
  const currentIdx = order ? statusOrder.indexOf(order.status) : -1;
  const isCancelledOrRejected = order && ['cancelled', 'rejected'].includes(order.status);

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Drawer */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="ml-auto relative z-10 w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-900 to-slate-700 text-white shrink-0">
          <div>
            <h2 className="text-lg font-bold">Order Detail</h2>
            {order && <p className="text-xs text-slate-300 font-mono mt-0.5">{order.orderNumber}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition-colors">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {isLoading && <OrderDrawerSkeleton />}

        {order && (
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-6">

              {/* Status + basic meta */}
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={order.status} />
                <span className="text-xs text-gray-400">{format(new Date(order.createdAt), 'MMM dd, yyyy • hh:mm a')}</span>
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-medium capitalize">{order.fulfillmentType}</span>
                <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-medium capitalize">{PAYMENT_METHODS[order.paymentMethod] || order.paymentMethod}</span>
              </div>

              {/* Delivery Progress Stepper (only for non-cancelled/rejected) */}
              {!isCancelledOrRejected && order.fulfillmentType === 'delivery' && (
                <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl p-4 border border-slate-100">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <TruckIcon className="h-4 w-4" />
                    Delivery Progress
                  </h3>
                  <div className="flex items-center gap-1">
                    {deliverySteps.map((step, i) => {
                      const stepIdx = statusOrder.indexOf(step.key);
                      const done = stepIdx <= currentIdx;
                      const active = stepIdx === currentIdx;
                      return (
                        <React.Fragment key={step.key}>
                          <div className="flex flex-col items-center flex-1 min-w-0">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                              done ? 'bg-emerald-500 border-emerald-500' : 'bg-white border-gray-200'
                            } ${active ? 'ring-4 ring-emerald-100 shadow-lg shadow-emerald-100' : ''}`}>
                              {done ? (
                                <CheckCircleIcon className="h-4 w-4 text-white" />
                              ) : (
                                <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-400 animate-pulse' : 'bg-gray-300'}`} />
                              )}
                            </div>
                            <span className={`text-center mt-1.5 text-[10px] leading-tight font-medium ${
                              done ? 'text-emerald-600' : 'text-gray-400'
                            }`}>{step.label}</span>
                          </div>
                          {i < deliverySteps.length - 1 && (
                            <div className={`h-0.5 flex-1 mb-4 rounded transition-all ${stepIdx < currentIdx ? 'bg-emerald-400' : 'bg-gray-200'}`} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {isCancelledOrRejected && (
                <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl">
                  <XCircleIcon className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-700 capitalize">{order.status}</p>
                    <p className="text-xs text-red-500 mt-0.5">{order.cancellationReason || order.rejectionReason || 'No reason provided'}</p>
                  </div>
                </div>
              )}

              {/* 2-col: Customer + Shop */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 space-y-2">
                  <h3 className="text-xs font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCircleIcon className="h-4 w-4" /> Customer
                  </h3>
                  <p className="font-semibold text-gray-900">{order.customer?.fullName || 'N/A'}</p>
                  <p className="text-xs text-gray-500">{order.customer?.email}</p>
                  <p className="text-xs text-gray-500">{order.customer?.phone || '—'}</p>
                </div>
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 space-y-2">
                  <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                    <BuildingStorefrontIcon className="h-4 w-4" /> Shop
                  </h3>
                  <p className="font-semibold text-gray-900">{order.shop?.name || 'N/A'}</p>
                  <p className="text-xs text-gray-500 capitalize">{order.shop?.businessCategory?.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-gray-500">{order.shop?.address?.city}</p>
                </div>
              </div>

              {/* Delivery Address (if delivery) */}
              {order.fulfillmentType === 'delivery' && order.deliveryDetails?.address && (
                <div className="bg-orange-50/40 border border-orange-100 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <TruckIcon className="h-4 w-4" /> Delivery Address
                  </h3>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {order.deliveryDetails.address.fullAddress || [
                      order.deliveryDetails.address.street,
                      order.deliveryDetails.address.city,
                      order.deliveryDetails.address.state,
                      order.deliveryDetails.address.pincode,
                    ].filter(Boolean).join(', ')}
                  </p>
                  {order.deliveryDetails.contactNumber && (
                    <p className="text-xs text-gray-500 mt-1">📞 {order.deliveryDetails.contactNumber}</p>
                  )}
                  {order.deliveryDetails.instructions && (
                    <p className="text-xs text-amber-700 mt-1 italic">"{order.deliveryDetails.instructions}"</p>
                  )}
                  {order.deliveryDetails.estimatedTime && (
                    <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1">
                      <ClockIcon className="h-3.5 w-3.5" />
                      ETA: {format(new Date(order.deliveryDetails.estimatedTime), 'MMM dd, hh:mm a')}
                    </p>
                  )}
                  {order.deliveryDetails.deliveredAt && (
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                      <CheckCircleIcon className="h-3.5 w-3.5" />
                      Delivered: {format(new Date(order.deliveryDetails.deliveredAt), 'MMM dd, hh:mm a')}
                    </p>
                  )}
                </div>
              )}

              {/* Order Items */}
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Order Items</h3>
                <div className="space-y-2">
                  {order.items?.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{item.name}</p>
                        <p className="text-xs text-gray-500">Qty: {item.quantity} {item.unit ? `× ${item.unit}` : ''}</p>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <p className="text-sm font-bold text-gray-900">₹{item.totalPrice?.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-gray-400">@₹{item.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl p-5 text-white">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <CurrencyRupeeIcon className="h-4 w-4" /> Payment Summary
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300">Subtotal</span>
                    <span>₹{order.subtotal?.toLocaleString('en-IN')}</span>
                  </div>
                  {order.taxTotal > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">Tax</span>
                      <span>₹{order.taxTotal?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {order.deliveryCharge > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">Delivery Charge</span>
                      <span>₹{order.deliveryCharge?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-400">
                      <span>Discount</span>
                      <span>-₹{order.discountAmount?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold border-t border-white/10 pt-2 mt-2">
                    <span>Total</span>
                    <span className="text-emerald-400">₹{order.totalAmount?.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Amount Paid</span>
                    <span className={order.amountPaid >= order.totalAmount ? 'text-emerald-400' : 'text-amber-400'}>
                      ₹{order.amountPaid?.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {order.amountDue > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Amount Due</span>
                      <span className="text-red-400">₹{order.amountDue?.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-slate-400">Payment Status</span>
                    <span className={`capitalize font-semibold ${
                      order.paymentStatus === 'success' ? 'text-emerald-400'
                      : order.paymentStatus === 'failed' ? 'text-red-400'
                      : 'text-amber-400'
                    }`}>{order.paymentStatus}</span>
                  </div>
                </div>

                {order.paymentDetails?.razorpayPaymentId && (
                  <div className="mt-3 pt-3 border-t border-white/10 text-xs text-slate-400 space-y-1">
                    <p>RZP Order: <span className="font-mono text-slate-200">{order.paymentDetails.razorpayOrderId}</span></p>
                    <p>RZP Payment: <span className="font-mono text-slate-200">{order.paymentDetails.razorpayPaymentId}</span></p>
                  </div>
                )}
              </div>

              {/* Status History Timeline */}
              {order.statusHistory?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Status Timeline</h3>
                  <div className="relative pl-6">
                    <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-200" />
                    <div className="space-y-4">
                      {[...order.statusHistory].reverse().map((entry, i) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-[18px] w-3 h-3 rounded-full border-2 border-white bg-primary-500 shadow-sm" />
                          <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-gray-900 capitalize">{entry.status?.replace(/_/g, ' ')}</p>
                                {entry.reason && <p className="text-xs text-gray-500 mt-0.5">"{entry.reason}"</p>}
                                {entry.updatedBy && (
                                  <p className="text-xs text-gray-400 mt-0.5">by {entry.updatedBy.fullName || entry.updatedBy.email}</p>
                                )}
                              </div>
                              <time className="text-[10px] text-gray-400 whitespace-nowrap shrink-0">
                                {format(new Date(entry.updatedAt), 'dd MMM • hh:mm a')}
                              </time>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ─── Loading skeletons ──────────────────────────────────────────────────────
function OrderDrawerSkeleton() {
  return (
    <SkeletonScreen label="Loading order details" className="flex-1 overflow-y-auto">
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton rounded="rounded-full" className="h-6 w-24" />
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[0, 1].map((i) => (
            <div key={i} className="border border-gray-100 rounded-2xl p-4 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-44" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </div>
        <div>
          <Skeleton className="mb-3 h-3 w-24" />
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-1/2" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="ml-4 flex flex-col items-end gap-1.5">
                  <Skeleton className="h-3.5 w-14" />
                  <Skeleton className="h-3 w-10" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-800 p-5 space-y-3">
          <Skeleton className="h-3 w-32" style={ON_DARK} />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex justify-between">
              <Skeleton className="h-3 w-24" style={ON_DARK} />
              <Skeleton className="h-3 w-16" style={ON_DARK} />
            </div>
          ))}
        </div>
      </div>
    </SkeletonScreen>
  );
}

function OrdersTableSkeleton({ label, columns, rows = 10 }) {
  return (
    <SkeletonScreen label={label}>
      <div className="hidden md:grid gap-4 bg-gray-50 px-4 py-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, i) => <Skeleton key={i} className="h-3 w-2/3" />)}
      </div>
      <div className="divide-y divide-gray-50">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5">
            <div className="hidden md:grid items-center gap-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {Array.from({ length: columns }).map((__, c) => (
                <Skeleton key={c} className={`h-3.5 ${c === 0 ? 'w-4/5' : 'w-3/5'}`} />
              ))}
            </div>
            <div className="flex items-center gap-3 md:hidden">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-2.5 w-1/3" />
              </div>
              <Skeleton rounded="rounded-full" className="h-5 w-16" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────
const ALL_STATUSES = ['all', 'requested', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed', 'cancelled', 'rejected'];
const FULFILLMENT_OPTS = ['all', 'delivery', 'pickup'];

export default function AdminAllOrders() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [fulfillmentType, setFulfillmentType] = useState('all');
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-all-orders', page, status, fulfillmentType, search],
    queryFn: async () => {
      const params = { page, limit: 20 };
      if (status !== 'all') params.status = status;
      if (fulfillmentType !== 'all') params.fulfillmentType = fulfillmentType;
      if (search) params.search = search;
      const res = await adminApi.getAllOrdersAdmin(params);
      return res.data;
    },
    keepPreviousData: true,
  });

  const orders = data?.orders || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};
  const totalRevenue = data?.totalRevenue || 0;

  function handleSearch(e) {
    e.preventDefault();
    setSearch(draftSearch);
    setPage(1);
  }

  function handleStatusFilter(s) {
    setStatus(s);
    setPage(1);
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Page Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Shop Orders</h1>
            <p className="text-gray-500 text-sm mt-0.5">Platform-wide product orders — read only</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/service-orders"
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-xl font-semibold text-xs shadow-sm hover:shadow transition-all"
            >
              <CalendarDaysIcon className="h-4 w-4 text-blue-600" />
              <span>Service Orders</span>
            </Link>
            <Link
              to="/admin/shops"
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-semibold text-xs shadow-sm hover:shadow transition-all"
            >
              <BuildingStorefrontIcon className="h-4 w-4 text-emerald-600" />
              <span>Browse by Shop</span>
            </Link>
            {/* Revenue pill */}
            <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl text-white shadow-lg shadow-emerald-200">
              <CurrencyRupeeIcon className="h-5 w-5" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80">Total Revenue</p>
                <p className="text-lg font-black leading-none">₹{totalRevenue.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Status Count Cards */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {['completed', 'requested', 'accepted', 'preparing', 'out_for_delivery', 'ready_for_pickup', 'cancelled', 'rejected'].map((s) => {
            const cfg = STATUS_CONFIG[s];
            return (
              <button
                key={s}
                onClick={() => handleStatusFilter(s === status ? 'all' : s)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  status === s ? `${cfg.color} ring-2 ring-offset-1 ring-current` : 'bg-white border-gray-100 hover:border-gray-200'
                }`}
              >
                <p className="text-lg font-black text-gray-900">{statusCounts[s] || 0}</p>
                <p className="text-[10px] font-semibold text-gray-500 capitalize leading-tight mt-0.5">{cfg.label}</p>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Search + Filters */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[200px]">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search by order number…"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400 bg-gray-50"
              />
            </div>
            <button type="submit" className="px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-colors">
              Search
            </button>
          </form>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors ${
              showFilters ? 'bg-primary-50 text-primary-700 border-primary-200' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
            }`}
          >
            <FunnelIcon className="h-4 w-4" />
            Filters
          </button>

          {(status !== 'all' || fulfillmentType !== 'all' || search) && (
            <button
              onClick={() => { setStatus('all'); setFulfillmentType('all'); setSearch(''); setDraftSearch(''); setPage(1); }}
              className="flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-red-600 rounded-xl hover:bg-red-50 transition-colors"
            >
              <XMarkIcon className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-white border border-gray-100 border-t-0 rounded-b-2xl p-4 flex flex-wrap gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Status</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STATUSES.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleStatusFilter(s)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                          status === s ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {s.replace(/_/g, ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5 uppercase tracking-wider">Fulfillment</label>
                  <div className="flex gap-1.5">
                    {FULFILLMENT_OPTS.map((f) => (
                      <button
                        key={f}
                        onClick={() => { setFulfillmentType(f); setPage(1); }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                          fulfillmentType === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Orders Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {isLoading ? (
            <OrdersTableSkeleton label="Loading orders" columns={9} />
          ) : orders.length === 0 ? (
            <div className="p-16 text-center">
              <ShoppingBagIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-700 mb-1">No Orders Found</h3>
              <p className="text-gray-400 text-sm">Try adjusting filters or search.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Order #', 'Customer', 'Shop', 'Items', 'Total', 'Fulfillment', 'Status', 'Date', ''].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {orders.map((order, i) => (
                      <motion.tr
                        key={order._id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.02 }}
                        className="hover:bg-primary-50/30 cursor-pointer transition-colors group"
                        onClick={() => setSelectedOrderId(order._id)}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-primary-700 font-bold whitespace-nowrap">{order.orderNumber}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-gray-900">{order.customer?.fullName || 'N/A'}</p>
                          <p className="text-xs text-gray-400">{order.customer?.email}</p>
                        </td>
                        <td
                          className="px-4 py-3"
                          onClick={(e) => {
                            if (order.shop?._id) {
                              e.stopPropagation();
                              navigate(`/admin/shops/${order.shop._id}?tab=orders`);
                            }
                          }}
                        >
                          <div className="group/shop flex items-center gap-1.5 hover:text-primary-600">
                            <div>
                              <p className="text-sm font-semibold text-gray-900 group-hover/shop:text-primary-600 transition-colors flex items-center gap-1">
                                {order.shop?.name || '—'}
                                {order.shop?._id && <ArrowTopRightOnSquareIcon className="h-3 w-3 opacity-0 group-hover/shop:opacity-100 transition-opacity text-primary-500" />}
                              </p>
                              <p className="text-xs text-gray-400 capitalize">{order.shop?.businessCategory?.replace(/_/g, ' ')}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 text-center">{order.items?.length}</td>
                        <td className="px-4 py-3 text-sm font-bold text-gray-900 whitespace-nowrap">₹{order.totalAmount?.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded font-medium capitalize">{order.fulfillmentType}</span>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                        <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">{format(new Date(order.createdAt), 'dd MMM yy')}</td>
                        <td className="px-4 py-3">
                          <button className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 opacity-0 group-hover:opacity-100 transition-all">
                            <EyeIcon className="h-4 w-4" />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination && pagination.pages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} orders
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeftIcon className="h-4 w-4" />
                    </button>
                    <span className="px-3 py-1.5 text-xs font-semibold text-gray-700">{page} / {pagination.pages}</span>
                    <button
                      onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                      disabled={page === pagination.pages}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRightIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {isFetching && !isLoading && (
            <div className="absolute top-4 right-4">
              <Spinner size="sm" className="text-primary-400" />
            </div>
          )}
        </div>
      </motion.div>

      {/* Order Detail Drawer */}
      <AnimatePresence>
        {selectedOrderId && (
          <OrderDetailDrawer orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
