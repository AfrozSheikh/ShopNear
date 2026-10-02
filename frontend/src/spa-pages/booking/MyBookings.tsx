// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDaysIcon,
  ClockIcon,
  BuildingStorefrontIcon,
  XCircleIcon,
  StarIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { appointmentsApi } from '../../api/appointments';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

const STATUS_STYLES = {
  pending:   { badge: 'bg-yellow-100 text-yellow-700', label: 'Pending Confirmation' },
  confirmed: { badge: 'bg-primary-100 text-primary-700',   label: 'Confirmed' },
  completed: { badge: 'bg-green-100 text-green-700', label: 'Completed' },
  cancelled: { badge: 'bg-red-100 text-red-600',     label: 'Cancelled' },
  no_show:   { badge: 'bg-gray-100 text-gray-600',   label: 'No Show' },
};

// "Home service · Hair Care · 45 min" for one booking.
const bookingDetails = (apt) => {
  const snap = apt.serviceSnapshot || {};
  const type = snap.serviceType || apt.service?.serviceType;
  const category = snap.category || apt.service?.category;
  const duration = snap.durationMinutes || apt.service?.durationMinutes;
  return [
    { home_service: 'Home service', visit_shop: 'At the shop', both: 'Home or at the shop' }[type] || '',
    category ? String(category).replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '',
    duration ? `${duration} min` : '',
  ].filter(Boolean).join(' · ');
};

const BookingCardSkeleton = () => (
  <div aria-hidden="true" className="bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5 shadow-sm">
    <div className="flex items-center justify-between mb-3">
      <Skeleton rounded="rounded-full" className="h-6 w-28" />
      <Skeleton className="h-3 w-20" />
    </div>
    <Skeleton className="h-4 w-3/5 mb-2" />
    <Skeleton className="h-3 w-2/5 mb-2" />
    <Skeleton className="h-3.5 w-1/3 mb-3" />
    <div className="flex flex-wrap items-center gap-4 border-t border-secondary-100 pt-3">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="h-4 w-14 ml-auto" />
    </div>
  </div>
);

const MyBookings = () => {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming');
  const [cancellingId, setCancellingId] = useState(null);
  const [ratingModal, setRatingModal] = useState(null); // { id, serviceName }
  const [ratingValue, setRatingValue] = useState(0);
  const [ratingReview, setRatingReview] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, [filter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter === 'upcoming') params.status = 'pending,confirmed';
      else if (filter === 'past') params.status = 'completed,cancelled,no_show';
      const res = await appointmentsApi.getMyAppointments(params);
      setAppointments(res.data.appointments || []);
    } catch {
      // error toast handled by the axios interceptor
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    const reason = window.prompt('Reason for cancellation (optional):');
    if (reason === null) return;
    try {
      setCancellingId(id);
      await appointmentsApi.cancelAppointment(id, reason);
      toast.success('Booking cancelled — the provider has been notified');
      fetchAppointments();
    } catch {
      // error toast handled by the axios interceptor
    } finally {
      setCancellingId(null);
    }
  };

  const handleRateSubmit = async () => {
    if (!ratingValue) { toast.error('Please select a rating'); return; }
    try {
      setSubmittingRating(true);
      await appointmentsApi.rateAppointment(ratingModal.id, ratingValue, ratingReview);
      toast.success('Rating submitted!');
      setRatingModal(null);
      setRatingValue(0);
      setRatingReview('');
      fetchAppointments();
    } catch {
      // error toast handled by the axios interceptor
    } finally {
      setSubmittingRating(false);
    }
  };

  const statusTabs = [
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'all', label: 'All' },
  ];

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* ══ NAV BACK ══ */}
      <div className="bg-white border-b border-secondary-100 mb-5 sm:mb-8">
        <div className="container-custom">
          <div className="flex items-center gap-3 py-3">
            <Link to="/" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 transition-all">
              ← Home
            </Link>
            <Link to="/services" className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium text-secondary-600 hover:bg-secondary-100 hover:text-primary-600 transition-all">
              Services →
            </Link>
          </div>
        </div>
      </div>

      <div className="py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="mb-5 sm:mb-8">
          <h1 className="text-2xl font-bold text-secondary-900">My Bookings</h1>
          <p className="text-secondary-500 text-sm mt-1">Track and manage your service bookings</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {statusTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                filter === tab.key ? 'bg-primary-600 text-white' : 'bg-white border border-secondary-200 text-secondary-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Appointments */}
        {loading ? (
          <SkeletonScreen label="Loading bookings" className="space-y-4">
            {[1, 2, 3].map((i) => <BookingCardSkeleton key={i} />)}
          </SkeletonScreen>
        ) : appointments.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-secondary-100">
            <CalendarDaysIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-secondary-600 mb-2">No bookings yet</h3>
            <p className="text-secondary-400 text-sm mb-6">Discover local services and book your first appointment</p>
            <Link to="/services" className="inline-block px-6 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700">
              Explore Services
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((apt) => {
              const style = STATUS_STYLES[apt.status] || STATUS_STYLES.pending;
              const isCancelling = cancellingId === apt._id;
              const canCancel = ['pending', 'confirmed'].includes(apt.status);
              const canRate = apt.status === 'completed' && !apt.isRated;
              const canRebook = ['completed', 'cancelled'].includes(apt.status) && Boolean(apt.service);

              return (
                <motion.div
                  key={apt._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5 shadow-sm"
                >
                  {/* Status + ID */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${style.badge}`}>{style.label}</span>
                    <span className="text-xs text-secondary-400">{apt.appointmentNumber}</span>
                  </div>

                  {/* Service + Shop */}
                  <h3 className="font-bold text-secondary-900 mb-1">{apt.serviceSnapshot?.name || apt.service?.name}</h3>
                  {bookingDetails(apt) && (
                    <p className="text-xs font-medium text-secondary-500 mb-1">{bookingDetails(apt)}</p>
                  )}
                  <div className="flex items-center gap-1 text-sm text-secondary-500 mb-3">
                    <BuildingStorefrontIcon className="h-4 w-4" />
                    {apt.shop?.name || 'Independent provider'}
                  </div>

                  {/* Date + Time + Price */}
                  <div className="flex flex-wrap gap-4 text-sm text-secondary-600 border-t border-secondary-100 pt-3">
                    <span className="flex items-center gap-1">
                      <CalendarDaysIcon className="h-4 w-4 text-secondary-400" />
                      {apt.scheduledDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <ClockIcon className="h-4 w-4 text-secondary-400" />
                      {apt.scheduledTime} – {apt.endTime}
                    </span>
                    <span className="font-bold text-primary-600 ml-auto">
                      ₹{apt.totalAmount?.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {apt.status === 'cancelled' && apt.cancellationReason && (
                    <p className="mt-3 text-xs text-red-600">Reason: {apt.cancellationReason}</p>
                  )}

                  {/* Actions */}
                  {(canCancel || canRate || canRebook) && (
                    <div className="flex gap-2 mt-4">
                      {canRate && (
                        <button
                          onClick={() => setRatingModal({ id: apt._id, serviceName: apt.serviceSnapshot?.name })}
                          className="flex items-center gap-1.5 px-4 py-2 bg-amber-50 border border-amber-300 text-amber-700 rounded-xl text-sm font-medium hover:bg-amber-100"
                        >
                          <StarIcon className="h-4 w-4" /> Rate Service
                        </button>
                      )}
                      {/* Re-book button */}
                      {canRebook && (
                        <Link
                          to={apt.shop
                            ? `/book/${apt.shop._id}/${apt.service._id || apt.service}`
                            : `/book/service/${apt.service._id || apt.service}`}
                          className="flex items-center gap-1.5 px-4 py-2 bg-primary-50 border border-primary-300 text-primary-700 rounded-xl text-sm font-medium hover:bg-primary-100"
                        >
                          <ArrowPathIcon className="h-4 w-4" /> Rebook
                        </Link>
                      )}
                      {canCancel && (
                        <button
                          disabled={isCancelling}
                          onClick={() => handleCancel(apt._id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-xl text-sm font-medium hover:bg-red-50 disabled:opacity-60 ml-auto"
                        >
                          <XCircleIcon className="h-4 w-4" />
                          {isCancelling ? 'Cancelling...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  )}

                  {apt.isRated && apt.rating && (
                    <div className="mt-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <StarSolid key={s} className={`h-4 w-4 ${s <= apt.rating.value ? 'text-amber-400' : 'text-secondary-200'}`} />
                      ))}
                      {apt.rating.review && <span className="text-xs text-secondary-500 ml-1">"{apt.rating.review}"</span>}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rating Modal */}
      <AnimatePresence>
        {ratingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
            onClick={() => setRatingModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-3.5 sm:p-5 sm:p-8 max-w-sm w-full shadow-2xl"
            >
              <h3 className="text-xl font-bold text-secondary-900 mb-1">Rate Service</h3>
              <p className="text-sm text-secondary-500 mb-6">{ratingModal.serviceName}</p>

              <div className="flex justify-center gap-2 mb-5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRatingValue(s)}>
                    <StarSolid className={`h-10 w-10 transition-colors ${s <= ratingValue ? 'text-amber-400' : 'text-secondary-200 hover:text-amber-300'}`} />
                  </button>
                ))}
              </div>

              <textarea
                value={ratingReview}
                onChange={(e) => setRatingReview(e.target.value)}
                rows="3"
                className="input-field text-sm mb-5"
                placeholder="Share your experience (optional)..."
              />

              <div className="flex gap-3">
                <button onClick={() => setRatingModal(null)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 font-medium">Skip</button>
                <button
                  disabled={submittingRating}
                  onClick={handleRateSubmit}
                  className="flex-1 py-3 bg-amber-500 text-white rounded-xl font-medium hover:bg-amber-600 disabled:opacity-60"
                >
                  {submittingRating ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};

export default MyBookings;

