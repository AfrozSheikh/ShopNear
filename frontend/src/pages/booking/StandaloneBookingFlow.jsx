import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDaysIcon,
  ClockIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
import { appointmentsApi } from '../../api/appointments';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  FaScissors, FaWrench, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench, FaCheck,
} from 'react-icons/fa6';

const STEPS = ['Select Date', 'Pick Time', 'Confirm'];

const CATEGORY_ICONS = {
  salon: FaScissors, repair: FaWrench, electrical: FaBolt,
  plumbing: FaDroplet, cleaning: FaBroom, tutoring: FaBook,
  healthcare: FaHeartPulse, fitness: FaDumbbell, photography: FaCamera,
};

const StandaloneBookingFlow = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [step, setStep] = useState(0);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [confirmed, setConfirmed] = useState(null);

  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Please login to book a service');
      navigate('/login', { state: { from: `/book/service/${serviceId}` } });
      return;
    }
    fetchService();
  }, [serviceId]);

  const fetchService = async () => {
    try {
      const res = await servicesApi.getService(serviceId);
      setService(res.data.service);
    } catch {
      toast.error('Failed to load service details');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const fetchSlots = async (date) => {
    try {
      setSlotsLoading(true);
      setSelectedSlot(null);
      const res = await servicesApi.getAvailableSlots(null, serviceId, date);
      setSlots(res.data.slots || []);
    } catch {
      setSlots([]);
      toast.error('Could not load available slots');
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    fetchSlots(date);
  };

  const handleBook = async () => {
    try {
      setBooking(true);
      const res = await appointmentsApi.createAppointment({
        serviceId,
        scheduledDate: selectedDate,
        scheduledTime: selectedSlot.start,
        notes,
        customerPhone,
      });
      setConfirmed(res.data.appointment);
      setStep(3);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setBooking(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 14);
  const maxDateStr = maxDate.toISOString().split('T')[0];

  const effectivePrice = service
    ? (service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice)
    : 0;

  const CatIcon = service ? (CATEGORY_ICONS[service.categoryDetails?.icon || service.category] || FaScrewdriverWrench) : FaScrewdriverWrench;

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="animate-pulse text-secondary-400">Loading...</div>
      </div>
    );
  }

  // Success screen
  if (step === 3 && confirmed) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-10 max-w-md w-full text-center shadow-xl"
        >
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircleIcon className="h-12 w-12 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-secondary-900 mb-2">Booking Confirmed!</h2>
          <p className="text-secondary-500 mb-6">
            Your booking has been requested. The provider will confirm shortly.
          </p>
          <div className="bg-secondary-50 rounded-2xl p-4 text-left space-y-2 mb-6 text-sm">
            <div className="flex justify-between">
              <span className="text-secondary-500">Service</span>
              <span className="font-medium">{service.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary-500">Date</span>
              <span className="font-medium">
                {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary-500">Time</span>
              <span className="font-medium">{selectedSlot?.start} – {selectedSlot?.end}</span>
            </div>
            <div className="flex justify-between border-t border-secondary-100 pt-2">
              <span className="font-semibold text-secondary-800">Total</span>
              <span className="font-bold text-primary-600">₹{effectivePrice.toLocaleString('en-IN')}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/my-bookings')}
            className="w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-colors"
          >
            View My Bookings
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-8 px-4">
      <div className="max-w-lg mx-auto">

        {/* Service header card */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-secondary-500 hover:text-secondary-800 mb-4 text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4 mr-1" /> Back
          </button>
          <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-secondary-100 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center text-primary-600 flex-shrink-0">
                <CatIcon size={22} />
              </div>
              <div className="flex-1">
                <h1 className="font-bold text-secondary-900 text-lg">{service?.name}</h1>
                <p className="text-sm text-secondary-500">Independent Provider</p>
                <div className="flex items-center gap-3 mt-2 text-sm">
                  <span className="text-primary-600 font-bold">₹{effectivePrice.toLocaleString('en-IN')}</span>
                  <span className="text-secondary-300">•</span>
                  <span className="flex items-center gap-1 text-secondary-500">
                    <ClockIcon className="h-3.5 w-3.5" /> {service?.durationMinutes} min
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Progress steps */}
        <div className="flex items-center justify-between mb-5 sm:mb-8 px-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i < step ? 'bg-green-500 text-white' : i === step ? 'bg-primary-600 text-white' : 'bg-secondary-200 text-secondary-400'
                }`}>
                  {i < step ? <FaCheck size={12} /> : i + 1}
                </div>
                <span className={`text-xs mt-1 ${i === step ? 'text-primary-600 font-medium' : 'text-secondary-400'}`}>{s}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${i < step ? 'bg-green-500' : 'bg-secondary-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>

        <AnimatePresence mode="wait">

          {/* Step 0: Select Date */}
          {step === 0 && (
            <motion.div key="date"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm"
            >
              <h2 className="font-bold text-secondary-900 text-lg mb-1 flex items-center gap-2">
                <CalendarDaysIcon className="h-5 w-5 text-primary-600" /> Select a Date
              </h2>
              <p className="text-sm text-secondary-500 mb-5">Choose your preferred appointment date</p>
              <input
                type="date"
                value={selectedDate}
                min={today}
                max={maxDateStr}
                onChange={(e) => handleDateChange(e.target.value)}
                className="input-field text-lg font-medium mb-2"
              />
              {selectedDate && (
                <p className="text-xs text-secondary-400 mt-2">
                  Selected: <strong>
                    {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </strong>
                </p>
              )}
              <button
                disabled={!selectedDate}
                onClick={() => setStep(1)}
                className="mt-6 w-full py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 disabled:opacity-40 flex items-center justify-center gap-2 transition-colors"
              >
                Next <ChevronRightIcon className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {/* Step 1: Pick Time */}
          {step === 1 && (
            <motion.div key="time"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm"
            >
              <h2 className="font-bold text-secondary-900 text-lg mb-1 flex items-center gap-2">
                <ClockIcon className="h-5 w-5 text-primary-600" /> Pick a Time Slot
              </h2>
              <p className="text-sm text-secondary-500 mb-5">
                Available slots for {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
              </p>
              {slotsLoading ? (
                <div className="grid grid-cols-3 gap-2">
                  {[1,2,3,4,5,6].map(i => <div key={i} className="h-12 bg-secondary-100 rounded-xl animate-pulse" />)}
                </div>
              ) : slots.length === 0 ? (
                <div className="text-center py-8 text-secondary-400">
                  <ClockIcon className="h-12 w-12 mx-auto mb-2 opacity-40" />
                  <p className="font-medium">No slots available</p>
                  <p className="text-sm mt-1">Provider may be unavailable on this day</p>
                  <button onClick={() => setStep(0)} className="mt-3 text-primary-600 text-sm hover:underline">
                    Choose another date
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                  {slots.map((slot, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-3 px-2 rounded-xl text-sm font-medium border-2 transition-all ${
                        selectedSlot?.start === slot.start
                          ? 'border-primary-500 bg-primary-50 text-primary-700'
                          : 'border-secondary-200 text-secondary-700 hover:border-primary-300'
                      }`}
                    >
                      {slot.start}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(0)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium transition-colors">
                  Back
                </button>
                <button
                  disabled={!selectedSlot}
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 disabled:opacity-40 transition-colors"
                >
                  Next
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Confirm */}
          {step === 2 && (
            <motion.div key="confirm"
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm"
            >
              <h2 className="font-bold text-secondary-900 text-lg mb-5">Confirm Booking</h2>

              <div className="bg-secondary-50 rounded-2xl p-4 space-y-3 mb-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary-500">Service</span>
                  <span className="font-medium">{service?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-500">Date</span>
                  <span className="font-medium">
                    {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-500">Time</span>
                  <span className="font-medium">{selectedSlot?.start} – {selectedSlot?.end}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-500">Duration</span>
                  <span className="font-medium">{service?.durationMinutes} min</span>
                </div>
                <div className="flex justify-between border-t border-secondary-200 pt-3">
                  <span className="font-semibold text-secondary-800">Total</span>
                  <span className="font-bold text-primary-600 text-base">₹{effectivePrice.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-1.5">Your Phone *</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="input-field"
                    placeholder="Enter your contact number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-1.5">
                    Notes <span className="font-normal text-secondary-400">(optional)</span>
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows="2"
                    className="input-field"
                    placeholder="Any special requests or instructions..."
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(1)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium transition-colors">
                  Back
                </button>
                <button
                  disabled={booking || !customerPhone}
                  onClick={handleBook}
                  className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 disabled:opacity-40 transition-colors"
                >
                  {booking ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default StandaloneBookingFlow;
