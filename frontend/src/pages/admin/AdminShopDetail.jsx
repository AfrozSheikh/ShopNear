import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api/admin';
import { format } from 'date-fns';
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  UserCircleIcon,
  ShoppingBagIcon,
  WrenchScrewdriverIcon,
  ChevronLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  StarIcon,
  TruckIcon,
  CurrencyRupeeIcon,
  DocumentTextIcon,
  ChevronRightIcon,
  EyeIcon,
  XMarkIcon,
  ShieldCheckIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import {
  APPOINTMENT_STATUS_CONFIG,
  APPOINTMENT_STATUSES,
  ServiceOrdersTable,
  ServiceOrdersTableSkeleton,
} from '../../components/admin/ServiceOrders';
import { Skeleton, SkeletonScreen, CardGridSkeleton } from '../../components/ui/Skeleton';
import { describeDeliveryPricing } from '../../utils/deliveryCharge';

// .skeleton paints a light shimmer; on dark panels use a translucent block instead.
const ON_DARK = { background: 'rgba(255, 255, 255, 0.12)', animation: 'none' };

// ─── Shared Status Config ───────────────────────────────────────────────────
const ORDER_STATUS_CONFIG = {
  requested:        { label: 'Requested',        color: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-500'    },
  accepted:         { label: 'Accepted',          color: 'bg-indigo-100 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500'  },
  preparing:        { label: 'Preparing',         color: 'bg-amber-100 text-amber-700 border-amber-200',   dot: 'bg-amber-500'   },
  ready_for_pickup: { label: 'Ready for Pickup',  color: 'bg-purple-100 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  out_for_delivery: { label: 'Out for Delivery',  color: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  completed:        { label: 'Completed',         color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  cancelled:        { label: 'Cancelled',         color: 'bg-red-100 text-red-700 border-red-200',         dot: 'bg-red-500'     },
  rejected:         { label: 'Rejected',          color: 'bg-rose-100 text-rose-700 border-rose-200',      dot: 'bg-rose-500'    },
};

const SERVICE_STATUS_CONFIG = {
  unverified: { label: 'Unverified', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  approved:   { label: 'Approved',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  rejected:   { label: 'Rejected',   color: 'bg-red-100 text-red-700 border-red-200' },
  suspended:  { label: 'Suspended',  color: 'bg-orange-100 text-orange-700 border-orange-200' },
};

const SHOP_STATUS_CONFIG = {
  approved:  { label: 'Approved',  color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  pending:   { label: 'Pending',   color: 'bg-amber-100 text-amber-700 border-amber-200' },
  rejected:  { label: 'Rejected',  color: 'bg-red-100 text-red-700 border-red-200' },
  suspended: { label: 'Suspended', color: 'bg-orange-100 text-orange-700 border-orange-200' },
};

function StatusBadge({ status, configMap }) {
  const cfg = configMap[status] || { label: status, color: 'bg-gray-100 text-gray-600 border-gray-200' };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

// ─── Loading skeletons ──────────────────────────────────────────────────────
function OrderDrawerSkeleton() {
  return (
    <SkeletonScreen label="Loading order details" className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton rounded="rounded-full" className="h-6 w-24" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-5 w-16" />
      </div>
      <div className="border border-gray-100 rounded-2xl p-4 space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-48" />
        <Skeleton className="h-3 w-24" />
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
    </SkeletonScreen>
  );
}

function TableRowsSkeleton({ columns, rows = 8 }) {
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  return (
    <>
      <div className="hidden md:grid gap-4 bg-gray-50 px-4 py-3" style={grid}>
        {Array.from({ length: columns }).map((_, i) => <Skeleton key={i} className="h-3 w-2/3" />)}
      </div>
      <div className="divide-y divide-gray-50">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5">
            <div className="hidden md:grid items-center gap-4" style={grid}>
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
    </>
  );
}

function ServiceTileSkeleton() {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton rounded="rounded-full" className="h-6 w-20" />
      </div>
      <Skeleton className="mb-3 h-3 w-full" />
      <div className="space-y-2 border-t border-gray-100 pt-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex justify-between">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

function InfoPanelSkeleton({ rows = 4, className = 'bg-gray-50 border-gray-100' }) {
  return (
    <div className={`rounded-2xl border p-5 space-y-4 ${className}`}>
      <Skeleton className="h-3 w-28" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex justify-between gap-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3.5 w-28" />
        </div>
      ))}
    </div>
  );
}

function AdminShopDetailSkeleton({ activeTab }) {
  return (
    <SkeletonScreen label="Loading shop">
      <div className="space-y-6 pb-10">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-36" />
        </div>

        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 rounded-3xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <Skeleton rounded="rounded-2xl" className="h-16 w-16 shrink-0" style={ON_DARK} />
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-3">
                <Skeleton className="h-7 w-56 max-w-full" style={ON_DARK} />
                <Skeleton rounded="rounded-full" className="h-6 w-20" style={ON_DARK} />
              </div>
              <Skeleton className="h-4 w-48" style={ON_DARK} />
              <Skeleton className="h-3 w-32" style={ON_DARK} />
            </div>
            <div className="flex sm:flex-col gap-4 sm:gap-3 sm:items-end shrink-0">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-1.5 sm:flex sm:flex-col sm:items-end">
                  <Skeleton className="h-7 w-16" style={ON_DARK} />
                  <Skeleton className="h-2.5 w-20" style={ON_DARK} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit max-w-full overflow-hidden">
          {TABS.map((tab) => (
            <Skeleton key={tab.id} rounded="rounded-xl" className="h-10 w-28 shrink-0 sm:w-36" />
          ))}
        </div>

        {activeTab === 'info' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <InfoPanelSkeleton rows={6} />
              <InfoPanelSkeleton rows={2} />
            </div>
            <div className="space-y-4">
              <InfoPanelSkeleton rows={3} className="bg-blue-50/60 border-blue-100" />
              <InfoPanelSkeleton rows={2} />
              <InfoPanelSkeleton rows={7} />
            </div>
          </div>
        ) : activeTab === 'services' ? (
          <CardGridSkeleton count={6} gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" card={ServiceTileSkeleton} />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} rounded="rounded-full" className="h-7 w-20" />
              ))}
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <TableRowsSkeleton columns={7} />
            </div>
          </div>
        )}
      </div>
    </SkeletonScreen>
  );
}

// ─── Order Detail Drawer (reused from AllOrders) ────────────────────────────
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
  const statusOrder = ['requested', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed'];
  const currentIdx = order ? statusOrder.indexOf(order.status) : -1;
  const isCancelledOrRejected = order && ['cancelled', 'rejected'].includes(order.status);

  const deliverySteps = [
    { key: 'requested', label: 'Order Placed' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'preparing', label: 'Preparing' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'completed', label: 'Delivered' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}
      />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="ml-auto relative z-10 w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col overflow-hidden"
      >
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
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Status */}
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={order.status} configMap={ORDER_STATUS_CONFIG} />
              <span className="text-xs text-gray-400">{format(new Date(order.createdAt), 'MMM dd, yyyy • hh:mm a')}</span>
              <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-medium capitalize">{order.fulfillmentType}</span>
            </div>

            {/* Delivery stepper */}
            {!isCancelledOrRejected && order.fulfillmentType === 'delivery' && (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <TruckIcon className="h-4 w-4" /> Delivery Progress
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
                          } ${active ? 'ring-4 ring-emerald-100' : ''}`}>
                            {done ? <CheckCircleIcon className="h-4 w-4 text-white" />
                              : <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-400 animate-pulse' : 'bg-gray-300'}`} />}
                          </div>
                          <span className={`text-center mt-1.5 text-[10px] leading-tight font-medium ${done ? 'text-emerald-600' : 'text-gray-400'}`}>{step.label}</span>
                        </div>
                        {i < deliverySteps.length - 1 && (
                          <div className={`h-0.5 flex-1 mb-4 rounded ${stepIdx < currentIdx ? 'bg-emerald-400' : 'bg-gray-200'}`} />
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

            {/* Customer info */}
            <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4">
              <h3 className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <UserCircleIcon className="h-4 w-4" /> Customer
              </h3>
              <p className="font-semibold text-gray-900">{order.customer?.fullName || 'N/A'}</p>
              <p className="text-xs text-gray-500">{order.customer?.email}</p>
              <p className="text-xs text-gray-500">{order.customer?.phone}</p>
            </div>

            {/* Delivery Address */}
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
                {order.deliveryDetails.contactNumber && <p className="text-xs text-gray-500 mt-1">📞 {order.deliveryDetails.contactNumber}</p>}
                {order.deliveryDetails.instructions && <p className="text-xs text-amber-700 mt-1 italic">"{order.deliveryDetails.instructions}"</p>}
                {order.deliveryDetails.deliveredAt && (
                  <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                    <CheckCircleIcon className="h-3.5 w-3.5" />
                    Delivered: {format(new Date(order.deliveryDetails.deliveredAt), 'MMM dd, hh:mm a')}
                  </p>
                )}
              </div>
            )}

            {/* Items */}
            <div>
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Order Items</h3>
              <div className="space-y-2">
                {order.items?.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{item.name}</p>
                      <p className="text-xs text-gray-500">Qty: {item.quantity} {item.unit ? `× ${item.unit}` : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">₹{item.totalPrice?.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-gray-400">@₹{item.price}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial summary */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl p-5 text-white">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <CurrencyRupeeIcon className="h-4 w-4" /> Payment Summary
              </h3>
              <div className="space-y-2">
                {[
                  ['Subtotal', `₹${order.subtotal?.toLocaleString('en-IN')}`],
                  order.taxTotal > 0 ? ['Tax', `₹${order.taxTotal?.toLocaleString('en-IN')}`] : null,
                  order.deliveryCharge > 0 ? ['Delivery', `₹${order.deliveryCharge?.toLocaleString('en-IN')}`] : null,
                  order.discountAmount > 0 ? ['Discount', `-₹${order.discountAmount?.toLocaleString('en-IN')}`, 'text-emerald-400'] : null,
                ].filter(Boolean).map(([label, val, cls = '']) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span className="text-slate-300">{label}</span>
                    <span className={cls}>{val}</span>
                  </div>
                ))}
                <div className="flex justify-between text-base font-bold border-t border-white/10 pt-2 mt-1">
                  <span>Total</span>
                  <span className="text-emerald-400">₹{order.totalAmount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Method</span>
                  <span className="capitalize">{order.paymentMethod?.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Payment Status</span>
                  <span className={`capitalize font-semibold ${order.paymentStatus === 'success' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Status History */}
            {order.statusHistory?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Status Timeline</h3>
                <div className="relative pl-6">
                  <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-200" />
                  <div className="space-y-3">
                    {[...order.statusHistory].reverse().map((entry, i) => (
                      <div key={i} className="relative">
                        <div className="absolute -left-[18px] w-3 h-3 rounded-full border-2 border-white bg-primary-500 shadow-sm" />
                        <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-gray-900 capitalize">{entry.status?.replace(/_/g, ' ')}</p>
                            <time className="text-[10px] text-gray-400 whitespace-nowrap">{format(new Date(entry.updatedAt), 'dd MMM • hh:mm a')}</time>
                          </div>
                          {entry.reason && <p className="text-xs text-gray-500 mt-0.5">"{entry.reason}"</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ─── Tab: Shop Info ──────────────────────────────────────────────────────────
function ShopInfoTab({ shop, stats }) {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Business Details */}
      <div className="space-y-4">
        <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5 space-y-4">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Business Details</h3>
          <InfoRow label="Category" value={shop.businessCategory?.replace(/_/g, ' ')} capitalize />
          <InfoRow label="Business Type" value={shop.businessType?.replace(/_/g, ' ')} capitalize />
          <InfoRow label="GST Number" value={shop.gstNumber || 'N/A'} mono />
          <InfoRow label="Delivery Available" value={shop.isDeliveryAvailable ? 'Yes' : 'No'} />
          {shop.isDeliveryAvailable && (
            <>
              <InfoRow label="Delivery Radius" value={`${shop.deliveryRadius} km`} />
              <InfoRow label="Delivery Charge" value={describeDeliveryPricing(shop)} />
              <InfoRow label="Min Order Amount" value={`₹${shop.minOrderAmount || 0}`} />
            </>
          )}
          <InfoRow label="Rating" value={
            <span className="flex items-center gap-1">
              <StarIcon className="h-4 w-4 text-amber-400 fill-amber-400" />
              {shop.rating?.toFixed(1) || '0.0'} ({shop.totalRatings || 0} ratings)
            </span>
          } />
          <InfoRow label="Member Since" value={format(new Date(shop.createdAt), 'MMM dd, yyyy')} />
        </div>

        {/* Contact */}
        <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5 space-y-3">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Contact</h3>
          <div className="flex items-center gap-2 text-sm text-gray-700"><PhoneIcon className="h-4 w-4 text-gray-400 shrink-0" />{shop.contactNumber}</div>
          {shop.alternateNumber && <div className="flex items-center gap-2 text-sm text-gray-700"><PhoneIcon className="h-4 w-4 text-gray-400 shrink-0" />{shop.alternateNumber} <span className="text-xs text-gray-400">(alternate)</span></div>}
          {shop.email && <div className="flex items-center gap-2 text-sm text-gray-700"><EnvelopeIcon className="h-4 w-4 text-gray-400 shrink-0" />{shop.email}</div>}
        </div>
      </div>

      <div className="space-y-4">
        {/* Owner */}
        <div className="bg-blue-50/60 rounded-2xl border border-blue-100 p-5">
          <h3 className="text-xs font-bold text-blue-500 uppercase tracking-wider mb-3">Shop Owner</h3>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {shop.owner?.fullName?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <p className="font-bold text-gray-900">{shop.owner?.fullName}</p>
              <p className="text-xs text-gray-500">{shop.owner?.email}</p>
            </div>
          </div>
          <InfoRow label="Phone" value={shop.owner?.phone || 'N/A'} />
          <InfoRow label="Joined" value={shop.owner?.createdAt ? format(new Date(shop.owner.createdAt), 'MMM dd, yyyy') : 'N/A'} />
        </div>

        {/* Address */}
        <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <MapPinIcon className="h-4 w-4" /> Address
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            {shop.address?.fullAddress || [shop.address?.street, shop.address?.city, shop.address?.state, shop.address?.pincode].filter(Boolean).join(', ')}
          </p>
        </div>

        {/* Business Hours */}
        {shop.businessHours && (
          <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ClockIcon className="h-4 w-4" /> Business Hours
            </h3>
            <div className="space-y-1.5">
              {days.map((day) => {
                const h = shop.businessHours?.[day];
                return (
                  <div key={day} className="flex items-center justify-between text-sm">
                    <span className="capitalize text-gray-600 font-medium w-24">{day}</span>
                    {h?.closed ? (
                      <span className="text-red-400 text-xs font-semibold">Closed</span>
                    ) : (
                      <span className="text-gray-800 text-xs font-mono">{h?.open || '—'} – {h?.close || '—'}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value, capitalize, mono }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-xs text-gray-400 font-medium whitespace-nowrap">{label}</span>
      <span className={`text-sm font-semibold text-gray-800 text-right ${capitalize ? 'capitalize' : ''} ${mono ? 'font-mono' : ''}`}>
        {value || '—'}
      </span>
    </div>
  );
}

// ─── Tab: Orders ─────────────────────────────────────────────────────────────
function ShopOrdersTab({ shopId }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shop-orders', shopId, page, status],
    queryFn: async () => {
      const params = { page, limit: 15 };
      if (status !== 'all') params.status = status;
      const res = await adminApi.getShopOrders(shopId, params);
      return res.data;
    },
    keepPreviousData: true,
  });

  const orders = data?.orders || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};

  const statusList = ['all', 'requested', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'completed', 'cancelled', 'rejected'];

  return (
    <div className="space-y-4">
      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {statusList.map((s) => {
          const cfg = ORDER_STATUS_CONFIG[s];
          const count = statusCounts[s] || 0;
          return (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full capitalize transition-all border ${
                status === s
                  ? (cfg?.color || 'bg-primary-600 text-white border-primary-600')
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              {s === 'all' ? `All (${Object.values(statusCounts).reduce((a, b) => a + b, 0)})` : `${s.replace(/_/g, ' ')} ${count > 0 ? `(${count})` : ''}`}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <SkeletonScreen label="Loading orders" className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <TableRowsSkeleton columns={7} />
        </SkeletonScreen>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
          <ShoppingBagIcon className="h-12 w-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No orders for this filter</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-50">
            <thead className="bg-gray-50">
              <tr>
                {['Order #', 'Customer', 'Items', 'Total', 'Status', 'Date', ''].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {orders.map((order, i) => (
                <motion.tr
                  key={order._id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}
                  className="hover:bg-primary-50/20 cursor-pointer transition-colors group"
                  onClick={() => setSelectedOrderId(order._id)}
                >
                  <td className="px-4 py-3 font-mono text-xs text-primary-700 font-bold">{order.orderNumber}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-semibold text-gray-900">{order.customer?.fullName || '—'}</p>
                    <p className="text-xs text-gray-400">{order.customer?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 text-center">{order.items?.length}</td>
                  <td className="px-4 py-3 text-sm font-bold text-gray-900">₹{order.totalAmount?.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} configMap={ORDER_STATUS_CONFIG} />
                  </td>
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

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
              <p className="text-xs text-gray-400">
                {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
              </p>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                  <ChevronLeftIcon className="h-4 w-4" />
                </button>
                <span className="px-3 py-1.5 text-xs font-semibold text-gray-700">{page}/{pagination.pages}</span>
                <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {selectedOrderId && <OrderDetailDrawer orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />}
      </AnimatePresence>
    </div>
  );
}

// ─── Tab: Service Orders ─────────────────────────────────────────────────────
function ShopServiceOrdersTab({ shopId }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shop-appointments', shopId, page, status],
    queryFn: async () => {
      const params = { shopId, page, limit: 15 };
      if (status !== 'all') params.status = status;
      const res = await adminApi.getAllAppointmentsAdmin(params);
      return res.data;
    },
    keepPreviousData: true,
  });

  const appointments = data?.appointments || [];
  const pagination = data?.pagination;
  const statusCounts = data?.statusCounts || {};

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['all', ...APPOINTMENT_STATUSES].map((s) => {
          const cfg = APPOINTMENT_STATUS_CONFIG[s];
          const count = statusCounts[s] || 0;
          return (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full capitalize transition-all border ${
                status === s
                  ? (cfg?.color || 'bg-primary-600 text-white border-primary-600')
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              {s === 'all' ? `All (${Object.values(statusCounts).reduce((a, b) => a + b, 0)})` : `${cfg.label} ${count > 0 ? `(${count})` : ''}`}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <ServiceOrdersTableSkeleton showProvider={false} rows={8} />
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
          <CalendarDaysIcon className="h-12 w-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No service orders for this filter</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <ServiceOrdersTable
            appointments={appointments}
            pagination={pagination}
            page={page}
            onPageChange={setPage}
            showProvider={false}
          />
        </div>
      )}
    </div>
  );
}

// ─── Tab: Services ───────────────────────────────────────────────────────────
function ShopServicesTab({ shopId }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shop-services', shopId, page, statusFilter],
    queryFn: async () => {
      const params = { page, limit: 12 };
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await adminApi.getShopServices(shopId, params);
      return res.data;
    },
    keepPreviousData: true,
  });

  const services = data?.services || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['all', 'approved', 'unverified', 'rejected', 'suspended'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full capitalize transition-all border ${
              statusFilter === s
                ? (SERVICE_STATUS_CONFIG[s]?.color || 'bg-primary-600 text-white border-primary-600')
                : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonScreen label="Loading services">
          <CardGridSkeleton count={6} gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" card={ServiceTileSkeleton} />
        </SkeletonScreen>
      ) : services.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
          <WrenchScrewdriverIcon className="h-12 w-12 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No services found</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service, i) => (
              <motion.div
                key={service._id}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="bg-white border border-gray-100 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-sm truncate">{service.name}</h4>
                    <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold rounded bg-primary-50 text-primary-700 border border-primary-100 capitalize">
                      {service.category?.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <StatusBadge status={service.status} configMap={SERVICE_STATUS_CONFIG} />
                </div>

                {service.description && (
                  <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{service.description}</p>
                )}

                <div className="space-y-1.5 text-xs border-t border-gray-100 pt-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Price</span>
                    <span className="font-bold text-gray-900">
                      {service.items?.length > 1 && 'from '}₹{(service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice)?.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Duration</span>
                    <span className="font-semibold text-gray-700">
                      {service.items?.length ? `${service.items.length} services · from ${service.durationMinutes} min` : `${service.durationMinutes} min`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Type</span>
                    <span className="font-semibold text-gray-700 capitalize">{service.serviceType?.replace(/_/g, ' ')}</span>
                  </div>
                  {service.owner && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Owner</span>
                      <span className="font-semibold text-gray-700 truncate max-w-[120px]">{service.owner.fullName}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold text-gray-700">{page} / {pagination.pages}</span>
              <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 transition-colors">
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
const TABS = [
  { id: 'info',     label: 'Shop Info',  icon: BuildingStorefrontIcon },
  { id: 'orders',   label: 'Shop Orders', icon: ShoppingBagIcon       },
  { id: 'service-orders', label: 'Service Orders', icon: CalendarDaysIcon },
  { id: 'services', label: 'Services',   icon: WrenchScrewdriverIcon  },
];
const TAB_IDS = TABS.map((tab) => tab.id);

export default function AdminShopDetail() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    tabFromUrl && TAB_IDS.includes(tabFromUrl) ? tabFromUrl : 'info'
  );

  useEffect(() => {
    if (tabFromUrl && TAB_IDS.includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shop-detail', shopId],
    queryFn: async () => {
      const res = await adminApi.getShopById(shopId);
      return res.data;
    },
  });

  const shop = data?.shop;
  const stats = data?.stats;

  const shopCfg = shop ? (SHOP_STATUS_CONFIG[shop.status] || { label: shop.status, color: 'bg-gray-100 text-gray-600 border-gray-200' }) : null;

  if (isLoading) return <AdminShopDetailSkeleton activeTab={activeTab} />;

  if (!shop) {
    return (
      <div className="text-center py-24">
        <XCircleIcon className="h-12 w-12 text-red-300 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-gray-700">Shop Not Found</h2>
        <button onClick={() => navigate('/admin/shops')} className="mt-4 text-primary-600 text-sm hover:underline">← Back to shops</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Link to="/admin/shops" className="hover:text-primary-600 transition-colors">Shops</Link>
        <ChevronRightIcon className="h-4 w-4" />
        <span className="text-gray-700 font-semibold truncate">{shop.name}</span>
      </div>

      {/* Shop Hero Card */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 rounded-3xl p-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-5 pointer-events-none">
            <div className="absolute -top-10 -right-10 w-80 h-80 rounded-full bg-white" />
            <div className="absolute -bottom-20 -left-10 w-60 h-60 rounded-full bg-white" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start gap-5">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-3xl font-black shrink-0">
              {shop.name.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-1">
                <h1 className="text-2xl font-black">{shop.name}</h1>
                {shopCfg && (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${shopCfg.color}`}>{shopCfg.label}</span>
                )}
                {!shop.isActive && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">Inactive</span>
                )}
              </div>
              <p className="text-slate-300 text-sm capitalize">
                {shop.businessCategory?.replace(/_/g, ' ')} · {shop.businessType?.replace(/_/g, ' ')}
              </p>
              <p className="text-slate-400 text-xs mt-1 flex items-center gap-1">
                <MapPinIcon className="h-3.5 w-3.5" />
                {shop.address?.city}, {shop.address?.state}
              </p>
            </div>

            {/* Stats */}
            <div className="flex sm:flex-col gap-4 sm:gap-3 sm:text-right shrink-0">
              <div>
                <p className="text-2xl font-black text-white">{stats?.totalOrders || 0}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider">Total Orders</p>
              </div>
              <div>
                <p className="text-2xl font-black text-emerald-400">₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider">Revenue</p>
              </div>
              <div>
                <p className="text-2xl font-black text-blue-400">{stats?.serviceCount || 0}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wider">Services</p>
              </div>
            </div>
          </div>

          {/* Status breakdown mini-bar */}
          {stats?.statusBreakdown && Object.keys(stats.statusBreakdown).length > 0 && (
            <div className="relative z-10 mt-5 pt-5 border-t border-white/10 flex flex-wrap gap-3">
              {Object.entries(stats.statusBreakdown).map(([s, count]) => (
                <div key={s} className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                  <span className={`w-2 h-2 rounded-full ${ORDER_STATUS_CONFIG[s]?.dot || 'bg-gray-400'}`} />
                  <span className="text-xs text-slate-300 capitalize">{s.replace(/_/g, ' ')}</span>
                  <span className="text-xs font-bold text-white">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Tab Content */}
      <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {activeTab === 'info' && <ShopInfoTab shop={shop} stats={stats} />}
        {activeTab === 'orders' && <ShopOrdersTab shopId={shopId} />}
        {activeTab === 'service-orders' && <ShopServiceOrdersTab shopId={shopId} />}
        {activeTab === 'services' && <ShopServicesTab shopId={shopId} />}
      </motion.div>
    </div>
  );
}
