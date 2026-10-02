// @ts-nocheck
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDaysIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PhoneIcon,
  UserIcon,
  BuildingStorefrontIcon,
  MapPinIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { useQueryClient } from '@tanstack/react-query';
import { appointmentsApi } from '../../api/appointments';
import { formatAddress, localDateString } from '../../utils/bookingHelpers';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Loader';

const STATUS_STYLES = {
  pending:   { bg: 'bg-yellow-50', border: 'border-yellow-200', badge: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-400' },
  confirmed: { bg: 'bg-primary-50',   border: 'border-primary-200',   badge: 'bg-primary-100 text-primary-700',   dot: 'bg-primary-500' },
  completed: { bg: 'bg-green-50',  border: 'border-green-200',  badge: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
  cancelled: { bg: 'bg-red-50',    border: 'border-red-200',    badge: 'bg-red-100 text-red-600',     dot: 'bg-red-400' },
  no_show:   { bg: 'bg-gray-50',   border: 'border-gray-200',   badge: 'bg-gray-100 text-gray-600',   dot: 'bg-gray-400' },
};

const STATUS_LABEL = {
  pending: 'Awaiting your reply',
  confirmed: 'Confirmed',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No show',
};

const PAGE_SIZE = 20;
// New bookings appear without a manual reload while this page is open.
const REFRESH_MS = 30000;

const ShopAppointments = () => {
  const { shopId } = useParams();
  const queryClient = useQueryClient();
  const [appointments, setAppointments] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [processingId, setProcessingId] = useState(null);
  const pageRef = useRef(1);
  pageRef.current = page;

  const fetchPage = useCallback(
    (pageNumber, pageSize = PAGE_SIZE) => {
      const params = { page: pageNumber, limit: pageSize };
      if (filter !== 'all') params.status = filter;
      if (dateFilter) params.date = dateFilter;
      if (sort === 'schedule') params.sort = 'schedule';
      return shopId
        ? appointmentsApi.getShopAppointments(shopId, params)
        : appointmentsApi.getOwnerAppointments(params);
    },
    [shopId, filter, dateFilter, sort]
  );

  // Reload everything currently shown (keeps "Load more" pages on refresh).
  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        const shown = Math.max(pageRef.current, 1);
        const res = await fetchPage(1, Math.min(shown * PAGE_SIZE, 100));
        setAppointments(res.data.appointments || []);
        setTotal(res.data.pagination?.total ?? (res.data.appointments || []).length);
        setPages(Math.ceil((res.data.pagination?.total || 0) / PAGE_SIZE) || 1);
      } catch {
        // error toast handled by the axios interceptor
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [fetchPage]
  );

  useEffect(() => {
    setPage(1);
    pageRef.current = 1;
    refresh();
  }, [refresh]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') refresh({ silent: true });
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const loadMore = async () => {
    const next = page + 1;
    try {
      setLoadingMore(true);
      const res = await fetchPage(next);
      setAppointments((prev) => {
        const seen = new Set(prev.map((a) => a._id));
        return [...prev, ...(res.data.appointments || []).filter((a) => !seen.has(a._id))];
      });
      setTotal(res.data.pagination?.total ?? total);
      setPage(next);
    } catch {
      // error toast handled by the axios interceptor
    } finally {
      setLoadingMore(false);
    }
  };

  const afterChange = async (message) => {
    toast.success(message);
    // Sidebar badge counts pending bookings — refresh it right away.
    queryClient.invalidateQueries({ queryKey: ['owner-pending-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['shop-pending-summary'] });
    await refresh({ silent: true });
  };

  const runAction = async (id, action, message) => {
    try {
      setProcessingId(id);
      await action();
      await afterChange(message);
    } catch {
      // error toast handled by the axios interceptor
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirm = (id) =>
    runAction(id, () => appointmentsApi.confirmAppointment(id), 'Booking accepted — the customer has been emailed');

  const handleComplete = (id) =>
    runAction(id, () => appointmentsApi.completeAppointment(id), 'Marked as completed');

  const handleCancel = (apt) => {
    const declining = apt.status === 'pending';
    const reason = window.prompt(
      declining ? 'Reason for declining (optional, shared with the customer):' : 'Reason for cancellation (optional):'
    );
    if (reason === null) return; // prompt dismissed
    return runAction(
      apt._id,
      () => appointmentsApi.cancelAppointment(apt._id, reason),
      declining ? 'Booking declined — the customer has been emailed' : 'Booking cancelled'
    );
  };

  const statusTabs = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  const todayStr = localDateString();

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">
            {shopId ? 'Shop Bookings' : 'All Bookings'}
          </h1>
          <p className="text-secondary-500 text-sm mt-1">{total} booking{total !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDaysIcon className="h-5 w-5 text-secondary-400" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="input-field py-2 text-sm"
          />
          {dateFilter && (
            <button onClick={() => setDateFilter('')} className="text-xs text-primary-600 hover:underline">Clear</button>
          )}
          <button
            onClick={() => setDateFilter(todayStr)}
            className="px-3 py-2 text-sm bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 font-medium"
          >
            Today
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input-field py-2 text-sm w-auto"
            aria-label="Sort bookings"
          >
            <option value="newest">Newest first</option>
            <option value="schedule">By schedule</option>
          </select>
          <button
            onClick={() => refresh()}
            className="p-2 rounded-lg border border-secondary-200 text-secondary-500 hover:bg-secondary-50"
            aria-label="Refresh bookings"
          >
            <ArrowPathIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Status Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6">
        {statusTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              filter === tab.key ? 'bg-primary-600 text-white' : 'bg-white border border-secondary-200 text-secondary-600 hover:border-primary-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Appointments List */}
      {loading ? (
        <SkeletonScreen label="Loading bookings" className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-secondary-100 bg-white p-3.5 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Skeleton rounded="rounded-full" className="h-5 w-20" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-48" />
                  <div className="flex flex-wrap gap-3">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3.5 w-14" />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                </div>
                <div className="flex gap-2 sm:flex-col">
                  <Skeleton rounded="rounded-xl" className="h-9 w-24" />
                  <Skeleton rounded="rounded-xl" className="h-9 w-24" />
                </div>
              </div>
            </div>
          ))}
        </SkeletonScreen>
      ) : appointments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-secondary-100">
          <CalendarDaysIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-secondary-600 mb-2">No bookings found</h3>
          <p className="text-secondary-400 text-sm">
            {dateFilter ? `No bookings on ${dateFilter}` : 'No bookings match the selected filter'}
          </p>
        </div>
      ) : (
        <>
          <AnimatePresence>
            <div className="space-y-4">
              {appointments.map((apt) => {
                const style = STATUS_STYLES[apt.status] || STATUS_STYLES.pending;
                const isProcessing = processingId === apt._id;
                const phone = apt.customerPhone || apt.customer?.phone;
                const address = formatAddress(apt.serviceAddress);
                return (
                  <motion.div
                    key={apt._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`${style.bg} ${style.border} border rounded-2xl p-3.5 sm:p-5`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      {/* Appointment Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`}>
                            {STATUS_LABEL[apt.status] || apt.status}
                          </span>
                          <span className="text-xs text-secondary-400">{apt.appointmentNumber}</span>
                        </div>

                        <h3 className="font-semibold text-secondary-900 mb-1">
                          {apt.serviceSnapshot?.name || apt.service?.name}
                        </h3>

                        {!shopId && apt.shop?.name && (
                          <div className="flex items-center gap-1 text-xs text-secondary-500 mb-1">
                            <BuildingStorefrontIcon className="h-3.5 w-3.5" />
                            {apt.shop.name}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-3 text-sm text-secondary-600">
                          <span className="flex items-center gap-1">
                            <CalendarDaysIcon className="h-4 w-4" />
                            {apt.scheduledDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <ClockIcon className="h-4 w-4" />
                            {apt.scheduledTime}{apt.endTime ? ` – ${apt.endTime}` : ''}
                          </span>
                          <span className="font-medium text-primary-600">
                            ₹{apt.totalAmount?.toLocaleString('en-IN')}
                          </span>
                        </div>

                        {apt.customer && (
                          <div className="mt-2 flex flex-wrap gap-3 text-sm text-secondary-600">
                            <span className="flex items-center gap-1">
                              <UserIcon className="h-4 w-4" />
                              {apt.customer.fullName}
                            </span>
                            {phone && (
                              <a href={`tel:${phone}`} className="flex items-center gap-1 hover:text-primary-600">
                                <PhoneIcon className="h-4 w-4" />
                                {phone}
                              </a>
                            )}
                          </div>
                        )}

                        {address && (
                          <p className="mt-2 flex items-start gap-1 text-sm text-secondary-600">
                            <MapPinIcon className="h-4 w-4 mt-0.5 shrink-0" />
                            {address}
                          </p>
                        )}

                        {apt.notes && (
                          <p className="mt-2 text-xs text-secondary-500 bg-white/60 rounded-lg px-3 py-2">
                            Note: {apt.notes}
                          </p>
                        )}

                        {apt.status === 'cancelled' && apt.cancellationReason && (
                          <p className="mt-2 text-xs text-red-600">Reason: {apt.cancellationReason}</p>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-2 sm:flex-col sm:w-36">
                        {apt.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleConfirm(apt._id)}
                              disabled={isProcessing}
                              className="flex items-center gap-1.5 px-3 py-2 bg-primary-600 text-white text-xs rounded-xl hover:bg-primary-700 disabled:opacity-60 font-medium"
                            >
                              <CheckCircleIcon className="h-4 w-4" />
                              Accept
                            </button>
                            <button
                              onClick={() => handleCancel(apt)}
                              disabled={isProcessing}
                              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-red-300 text-red-600 text-xs rounded-xl hover:bg-red-50 disabled:opacity-60 font-medium"
                            >
                              <XCircleIcon className="h-4 w-4" />
                              Decline
                            </button>
                          </>
                        )}
                        {apt.status === 'confirmed' && (
                          <>
                            <button
                              onClick={() => handleComplete(apt._id)}
                              disabled={isProcessing}
                              className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white text-xs rounded-xl hover:bg-green-700 disabled:opacity-60 font-medium"
                            >
                              <CheckCircleIcon className="h-4 w-4" />
                              Complete
                            </button>
                            <button
                              onClick={() => handleCancel(apt)}
                              disabled={isProcessing}
                              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-red-300 text-red-600 text-xs rounded-xl hover:bg-red-50 disabled:opacity-60 font-medium"
                            >
                              <XCircleIcon className="h-4 w-4" />
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </AnimatePresence>

          {page < pages && (
            <div className="mt-6 text-center">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="px-6 py-2.5 rounded-xl border border-secondary-200 bg-white text-sm font-medium text-secondary-700 hover:bg-secondary-50 disabled:opacity-60"
              >
                {loadingMore ? (
                  <span className="inline-flex items-center gap-2"><Spinner size="sm" /> Loading...</span>
                ) : `Load more (${total - appointments.length} left)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ShopAppointments;

