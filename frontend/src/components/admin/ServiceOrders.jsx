import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  WrenchScrewdriverIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XCircleIcon,
  BuildingStorefrontIcon,
  UserCircleIcon,
  CurrencyRupeeIcon,
  EyeIcon,
  CalendarDaysIcon,
  MapPinIcon,
  ArrowTopRightOnSquareIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { Skeleton, SkeletonScreen } from '../ui/Skeleton';

// .skeleton paints a light shimmer; on dark panels use a translucent block instead.
const ON_DARK = { background: 'rgba(255, 255, 255, 0.12)', animation: 'none' };

// Service orders are appointment bookings. They have their own lifecycle
// (pending → confirmed → completed) and never share a list with product orders.
export const APPOINTMENT_STATUS_CONFIG = {
  pending:     { label: 'Pending',     color: 'bg-amber-100 text-amber-700 border-amber-200',       dot: 'bg-amber-500'   },
  confirmed:   { label: 'Confirmed',   color: 'bg-indigo-100 text-indigo-700 border-indigo-200',    dot: 'bg-indigo-500'  },
  rescheduled: { label: 'Rescheduled', color: 'bg-purple-100 text-purple-700 border-purple-200',    dot: 'bg-purple-500'  },
  completed:   { label: 'Completed',   color: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  cancelled:   { label: 'Cancelled',   color: 'bg-red-100 text-red-700 border-red-200',             dot: 'bg-red-500'     },
  no_show:     { label: 'No Show',     color: 'bg-gray-100 text-gray-700 border-gray-200',          dot: 'bg-gray-400'    },
};

export const APPOINTMENT_STATUSES = Object.keys(APPOINTMENT_STATUS_CONFIG);

const PAYMENT_STATUS_COLORS = {
  paid: 'text-emerald-600',
  refunded: 'text-blue-600',
  pending: 'text-amber-600',
};

export function AppointmentStatusBadge({ status }) {
  const cfg = APPOINTMENT_STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

const humanize = (value) => (value ? value.replace(/_/g, ' ') : '—');

const formatSchedule = (appointment) => {
  if (!appointment?.scheduledDate) return '—';
  const date = format(new Date(`${appointment.scheduledDate}T00:00:00`), 'dd MMM yy');
  const time = appointment.scheduledTime
    ? ` • ${appointment.scheduledTime}${appointment.endTime ? `–${appointment.endTime}` : ''}`
    : '';
  return `${date}${time}`;
};

// Shop-less bookings belong to an independent provider (the service owner).
const providerOf = (appointment) =>
  appointment?.shop
    ? { kind: 'shop', name: appointment.shop.name, sub: humanize(appointment.shop.businessCategory) }
    : { kind: 'provider', name: appointment?.service?.owner?.fullName || '—', sub: 'Independent provider' };

// ─── Loading skeletons ───────────────────────────────────────────────────────
function ServiceOrderDrawerSkeleton() {
  return (
    <SkeletonScreen label="Loading service order" className="flex-1 overflow-y-auto">
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton rounded="rounded-full" className="h-6 w-24" />
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-5 w-20" />
        </div>
        <div className="rounded-2xl p-4 border border-slate-100 space-y-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-48" />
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
          <Skeleton className="mb-3 h-3 w-16" />
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="ml-4 h-4 w-16" />
          </div>
        </div>
        <div className="rounded-2xl bg-slate-800 p-5 space-y-3">
          <Skeleton className="h-3 w-32" style={ON_DARK} />
          <div className="flex justify-between">
            <Skeleton className="h-4 w-12" style={ON_DARK} />
            <Skeleton className="h-4 w-20" style={ON_DARK} />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-3 w-24" style={ON_DARK} />
            <Skeleton className="h-3 w-14" style={ON_DARK} />
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}

/**
 * Rows in the shape of ServiceOrdersTable, for the inside of its card while
 * the first page loads.
 */
export function ServiceOrdersTableSkeleton({ showProvider = true, rows = 10 }) {
  const columns = showProvider ? 8 : 7;
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  return (
    <SkeletonScreen label="Loading service orders">
      <div className="hidden md:grid gap-4 bg-gray-50 px-4 py-3" style={grid}>
        {Array.from({ length: columns }).map((_, i) => <Skeleton key={i} className="h-3 w-2/3" />)}
      </div>
      <div className="divide-y divide-gray-50">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5">
            <div className="hidden md:grid items-center gap-4" style={grid}>
              {Array.from({ length: columns }).map((__, c) => (
                c === columns - 2
                  ? <Skeleton key={c} rounded="rounded-full" className="h-6 w-20" />
                  : <Skeleton key={c} className={`h-3.5 ${c === 0 ? 'w-4/5' : 'w-3/5'}`} />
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

// ─── Service Order Detail Drawer ─────────────────────────────────────────────
export function ServiceOrderDetailDrawer({ appointmentId, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-appointment-detail', appointmentId],
    queryFn: async () => {
      const res = await adminApi.getAppointmentByIdAdmin(appointmentId);
      return res.data;
    },
    enabled: !!appointmentId,
  });

  const appointment = data?.appointment;
  const service = appointment?.serviceSnapshot || {};
  const provider = providerOf(appointment);
  const isClosed = appointment && ['cancelled', 'no_show'].includes(appointment.status);

  return (
    <div className="fixed inset-0 z-50 flex">
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="ml-auto relative z-10 w-full max-w-2xl h-full bg-white shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-900 to-slate-700 text-white shrink-0">
          <div>
            <h2 className="text-lg font-bold">Service Order Detail</h2>
            {appointment && <p className="text-xs text-slate-300 font-mono mt-0.5">{appointment.appointmentNumber}</p>}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 transition-colors">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {isLoading && <ServiceOrderDrawerSkeleton />}

        {appointment && (
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <AppointmentStatusBadge status={appointment.status} />
                <span className="text-xs text-gray-400">Booked {format(new Date(appointment.createdAt), 'MMM dd, yyyy • hh:mm a')}</span>
                {service.serviceType && (
                  <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded font-medium capitalize">{humanize(service.serviceType)}</span>
                )}
              </div>

              {isClosed && (
                <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl">
                  <XCircleIcon className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-700 capitalize">{humanize(appointment.status)}</p>
                    <p className="text-xs text-red-500 mt-0.5">{appointment.cancellationReason || 'No reason provided'}</p>
                  </div>
                </div>
              )}

              {/* Schedule */}
              <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 rounded-2xl p-4 border border-slate-100">
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CalendarDaysIcon className="h-4 w-4" /> Schedule
                </h3>
                <p className="text-sm font-semibold text-gray-900">{formatSchedule(appointment)}</p>
                {appointment.rescheduleReason && (
                  <p className="text-xs text-purple-600 mt-1">Rescheduled: "{appointment.rescheduleReason}"</p>
                )}
                {appointment.confirmedAt && (
                  <p className="text-xs text-gray-500 mt-1">
                    Confirmed {format(new Date(appointment.confirmedAt), 'MMM dd, hh:mm a')}
                    {appointment.confirmedBy?.fullName ? ` by ${appointment.confirmedBy.fullName}` : ''}
                  </p>
                )}
                {appointment.completedAt && (
                  <p className="text-xs text-emerald-600 mt-1">Completed {format(new Date(appointment.completedAt), 'MMM dd, hh:mm a')}</p>
                )}
              </div>

              {/* Customer + Provider */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 space-y-2">
                  <h3 className="text-xs font-bold text-blue-600 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCircleIcon className="h-4 w-4" /> Customer
                  </h3>
                  <p className="font-semibold text-gray-900">{appointment.customer?.fullName || 'N/A'}</p>
                  <p className="text-xs text-gray-500">{appointment.customer?.email}</p>
                  <p className="text-xs text-gray-500">{appointment.customerPhone || appointment.customer?.phone || '—'}</p>
                </div>
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 space-y-2">
                  <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
                    <BuildingStorefrontIcon className="h-4 w-4" /> {provider.kind === 'shop' ? 'Shop' : 'Provider'}
                  </h3>
                  <p className="font-semibold text-gray-900">{provider.name}</p>
                  <p className="text-xs text-gray-500 capitalize">{provider.sub}</p>
                  {provider.kind === 'shop' && appointment.shop?.address?.city && (
                    <p className="text-xs text-gray-500">{appointment.shop.address.city}</p>
                  )}
                  {provider.kind === 'provider' && appointment.service?.owner?.email && (
                    <p className="text-xs text-gray-500">{appointment.service.owner.email}</p>
                  )}
                </div>
              </div>

              {/* Service address (home visits) */}
              {(appointment.serviceAddress?.fullAddress || appointment.serviceAddress?.street) && (
                <div className="bg-orange-50/40 border border-orange-100 rounded-2xl p-4">
                  <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPinIcon className="h-4 w-4" /> Service Address
                  </h3>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {appointment.serviceAddress.fullAddress || [
                      appointment.serviceAddress.street,
                      appointment.serviceAddress.city,
                      appointment.serviceAddress.state,
                      appointment.serviceAddress.pincode,
                    ].filter(Boolean).join(', ')}
                  </p>
                </div>
              )}

              {/* Service */}
              <div>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Service</h3>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{service.name || appointment.service?.name || '—'}</p>
                    <p className="text-xs text-gray-500 capitalize">
                      {humanize(service.category || appointment.service?.category)}
                      {service.durationMinutes ? ` • ${service.durationMinutes} min` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-gray-900 shrink-0 ml-4">₹{appointment.totalAmount?.toLocaleString('en-IN')}</p>
                </div>
                {service.items?.length > 0 && (
                  <ul className="mt-2 space-y-1 rounded-xl border border-gray-100 p-3 text-xs">
                    {service.items.map((it) => (
                      <li key={it.itemId || it.name} className="flex justify-between gap-3 text-gray-600">
                        <span>{it.name} <span className="text-gray-400">({it.durationMinutes} min)</span></span>
                        <span className="font-semibold text-gray-800">₹{it.price?.toLocaleString('en-IN')}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {appointment.notes && (
                  <p className="text-xs text-amber-700 mt-2 italic">"{appointment.notes}"</p>
                )}
              </div>

              {/* Payment */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-700 rounded-2xl p-5 text-white">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                  <CurrencyRupeeIcon className="h-4 w-4" /> Payment Summary
                </h3>
                <div className="flex justify-between text-base font-bold">
                  <span>Total</span>
                  <span className="text-emerald-400">₹{appointment.totalAmount?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-xs mt-2">
                  <span className="text-slate-400">Payment Status</span>
                  <span className={`capitalize font-semibold ${
                    appointment.paymentStatus === 'paid' ? 'text-emerald-400'
                    : appointment.paymentStatus === 'refunded' ? 'text-blue-300'
                    : 'text-amber-400'
                  }`}>{appointment.paymentStatus}</span>
                </div>
              </div>

              {/* Status History */}
              {appointment.statusHistory?.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Status Timeline</h3>
                  <div className="relative pl-6">
                    <div className="absolute left-2 top-0 bottom-0 w-px bg-gray-200" />
                    <div className="space-y-4">
                      {[...appointment.statusHistory].reverse().map((entry, i) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-[18px] w-3 h-3 rounded-full border-2 border-white bg-primary-500 shadow-sm" />
                          <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-gray-900 capitalize">{humanize(entry.status)}</p>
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

// ─── Service Orders Table ────────────────────────────────────────────────────
// Presentational list with pagination and the detail drawer. The shop column is
// hidden when the list is already scoped to one shop.
export function ServiceOrdersTable({ appointments, pagination, page, onPageChange, showProvider = true }) {
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(null);

  const headers = ['Booking #', 'Customer', ...(showProvider ? ['Shop / Provider'] : []), 'Service', 'Scheduled', 'Amount', 'Status', ''];

  return (
    <>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {appointments.map((appointment, i) => {
              const provider = providerOf(appointment);
              return (
                <motion.tr
                  key={appointment._id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.02 }}
                  className="hover:bg-primary-50/30 cursor-pointer transition-colors group"
                  onClick={() => setSelectedId(appointment._id)}
                >
                  <td className="px-4 py-3 font-mono text-xs text-primary-700 font-bold whitespace-nowrap">{appointment.appointmentNumber}</td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-semibold text-gray-900">{appointment.customer?.fullName || 'N/A'}</p>
                    <p className="text-xs text-gray-400">{appointment.customer?.email}</p>
                  </td>
                  {showProvider && (
                    <td
                      className="px-4 py-3"
                      onClick={(e) => {
                        if (appointment.shop?._id) {
                          e.stopPropagation();
                          navigate(`/admin/shops/${appointment.shop._id}?tab=service-orders`);
                        }
                      }}
                    >
                      <div className="group/shop">
                        <p className="text-sm font-semibold text-gray-900 group-hover/shop:text-primary-600 transition-colors flex items-center gap-1">
                          {provider.name}
                          {appointment.shop?._id && <ArrowTopRightOnSquareIcon className="h-3 w-3 opacity-0 group-hover/shop:opacity-100 transition-opacity text-primary-500" />}
                        </p>
                        <p className="text-xs text-gray-400 capitalize">{provider.sub}</p>
                      </div>
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <p className="text-sm text-gray-900">{appointment.serviceSnapshot?.name || appointment.service?.name || '—'}</p>
                    <p className="text-xs text-gray-400 capitalize">{humanize(appointment.serviceSnapshot?.serviceType)}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{formatSchedule(appointment)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="text-sm font-bold text-gray-900">₹{appointment.totalAmount?.toLocaleString('en-IN')}</p>
                    <p className={`text-[10px] font-semibold capitalize ${PAYMENT_STATUS_COLORS[appointment.paymentStatus] || 'text-gray-400'}`}>{appointment.paymentStatus}</p>
                  </td>
                  <td className="px-4 py-3"><AppointmentStatusBadge status={appointment.status} /></td>
                  <td className="px-4 py-3">
                    <button className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 opacity-0 group-hover:opacity-100 transition-all">
                      <EyeIcon className="h-4 w-4" />
                    </button>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} service orders
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <span className="px-3 py-1.5 text-xs font-semibold text-gray-700">{page} / {pagination.pages}</span>
            <button
              onClick={() => onPageChange(Math.min(pagination.pages, page + 1))}
              disabled={page === pagination.pages}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedId && (
          <ServiceOrderDetailDrawer appointmentId={selectedId} onClose={() => setSelectedId(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

export function ServiceOrdersEmpty({ message = 'Try adjusting filters or search.' }) {
  return (
    <div className="p-16 text-center">
      <WrenchScrewdriverIcon className="h-16 w-16 text-gray-200 mx-auto mb-4" />
      <h3 className="text-lg font-bold text-gray-700 mb-1">No Service Orders Found</h3>
      <p className="text-gray-400 text-sm">{message}</p>
    </div>
  );
}
