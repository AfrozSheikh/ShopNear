import React, { useState, useEffect } from 'react';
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
} from '@heroicons/react/24/outline';
import { appointmentsApi } from '../../api/appointments';
import toast from 'react-hot-toast';

const STATUS_STYLES = {
  pending:   { bg: 'bg-yellow-50', border: 'border-yellow-200', badge: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-400' },
  confirmed: { bg: 'bg-primary-50',   border: 'border-primary-200',   badge: 'bg-primary-100 text-primary-700',   dot: 'bg-primary-500' },
  completed: { bg: 'bg-green-50',  border: 'border-green-200',  badge: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
  cancelled: { bg: 'bg-red-50',    border: 'border-red-200',    badge: 'bg-red-100 text-red-600',     dot: 'bg-red-400' },
  no_show:   { bg: 'bg-gray-50',   border: 'border-gray-200',   badge: 'bg-gray-100 text-gray-600',   dot: 'bg-gray-400' },
};

const ShopAppointments = () => {
  const { shopId } = useParams();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, [shopId, filter, dateFilter]);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (dateFilter) params.date = dateFilter;
      const res = shopId
        ? await appointmentsApi.getShopAppointments(shopId, params)
        : await appointmentsApi.getOwnerAppointments(params);
      setAppointments(res.data.appointments || []);
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      setProcessingId(id);
      await appointmentsApi.confirmAppointment(id);
      toast.success('Booking confirmed');
      fetchAppointments();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to confirm');
    } finally {
      setProcessingId(null);
    }
  };

  const handleComplete = async (id) => {
    try {
      setProcessingId(id);
      await appointmentsApi.completeAppointment(id);
      toast.success('Marked as completed');
      fetchAppointments();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to complete');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCancel = async (id) => {
    const reason = window.prompt('Reason for cancellation (optional):');
    if (reason === null) return; // user clicked Cancel on prompt
    try {
      setProcessingId(id);
      await appointmentsApi.cancelAppointment(id, reason);
      toast.success('Booking cancelled');
      fetchAppointments();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to cancel');
    } finally {
      setProcessingId(null);
    }
  };

  const statusTabs = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="p-4 sm:p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">
            {shopId ? 'Shop Bookings' : 'All Bookings'}
          </h1>
          <p className="text-secondary-500 text-sm mt-1">{appointments.length} booking{appointments.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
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
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-secondary-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : appointments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-secondary-100">
          <CalendarDaysIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-secondary-600 mb-2">No bookings found</h3>
          <p className="text-secondary-400 text-sm">
            {dateFilter ? `No bookings on ${dateFilter}` : 'No bookings match the selected filter'}
          </p>
        </div>
      ) : (
        <AnimatePresence>
          <div className="space-y-4">
            {appointments.map((apt) => {
              const style = STATUS_STYLES[apt.status] || STATUS_STYLES.pending;
              const isProcessing = processingId === apt._id;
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
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`}>
                          {apt.status.charAt(0).toUpperCase() + apt.status.slice(1)}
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
                          {apt.scheduledTime} – {apt.endTime}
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
                          <a href={`tel:${apt.customer.phone}`} className="flex items-center gap-1 hover:text-primary-600">
                            <PhoneIcon className="h-4 w-4" />
                            {apt.customer.phone}
                          </a>
                        </div>
                      )}

                      {apt.notes && (
                        <p className="mt-2 text-xs text-secondary-500 bg-white/60 rounded-lg px-3 py-2">
                          Note: {apt.notes}
                        </p>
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
                            Confirm
                          </button>
                          <button
                            onClick={() => handleCancel(apt._id)}
                            disabled={isProcessing}
                            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-red-300 text-red-600 text-xs rounded-xl hover:bg-red-50 disabled:opacity-60 font-medium"
                          >
                            <XCircleIcon className="h-4 w-4" />
                            Cancel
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
                            onClick={() => handleCancel(apt._id)}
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
      )}
    </div>
  );
};

export default ShopAppointments;
