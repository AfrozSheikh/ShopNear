import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDaysIcon,
  ClockIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
import { shopsApi } from '../../api/shops';
import { appointmentsApi } from '../../api/appointments';
import { useAuth } from '../../context/AuthContext';
import { localDateString } from '../../utils/bookingHelpers';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/ui/Loader';
import { Skeleton, SkeletonCircle, SkeletonScreen } from '../../components/ui/Skeleton';
import { trackConversion } from '../../utils/referral';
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

const formatDay = (date, opts = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', opts) : '';

const EMPTY_ADDRESS ={ street: '', city: '', state: '', pincode: '' };

// How often an open time picker re-checks which slots other customers took.
const SLOT_REFRESH_MS = 15000;

const isSlotOpen = (slot) => slot.available !== false;

// Handles both /book/:shopId/:serviceId (shop-linked) and /book/service/:serviceId
// (standalone provider). A shop-linked service reached through the standalone
// route still books against its shop.
const BookingFlow = () => {
  const { shopId: routeShopId, serviceId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [step, setStep] = useState(0);
  const [shop, setShop] = useState(null);
  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsMessage, setSlotsMessage] = useState('');
  const [booking, setBooking] = useState(false);
  const [confirmed, setConfirmed] = useState(null);
  const [navigatingTo, setNavigatingTo] = useState(null);

  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [notes, setNotes] = useState('');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  // Options picked from the service's menu, when it has one
  const [selectedItemIds, setSelectedItemIds] = useState([]);

  const shopId = routeShopId || service?.shop?._id || null;

  // Read by the background slot refresh, which outlives any single render.
  const selectedSlotRef = useRef(null);
  selectedSlotRef.current = selectedSlot;
  const stepRef = useRef(step);
  stepRef.current = step;
  const loginReturn = routeShopId ? `/book/${routeShopId}/${serviceId}` : `/book/service/${serviceId}`;

  useEffect(() => {
    if (!isAuthenticated) {
      toast.error('Please login to book a service');
      navigate('/login', { state: { from: loginReturn } });
      return;
    }
    fetchDetails();
  }, [routeShopId, serviceId]);

  const fetchDetails = async () => {
    try {
      const svcRes = await servicesApi.getService(serviceId);
      const svc = svcRes.data.service;
      setService(svc);
      const linkedShopId = routeShopId || svc?.shop?._id;
      if (linkedShopId) {
        const shopRes = await shopsApi.getShopById(linkedShopId);
        setShop(shopRes.data.shop);
      }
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
      const res = await servicesApi.getAvailableSlots(shopId, serviceId, date, selectedItemIds);
      setSlots(res.data.slots || []);
      setSlotsMessage(res.data.message || '');
    } catch {
      setSlots([]);
      setSlotsMessage('');
    } finally {
      setSlotsLoading(false);
    }
  };

  // Quiet re-check while the customer is choosing: slots others just booked
  // turn red, and a chosen slot that was taken is dropped.
  const refreshSlots = async (date) => {
    try {
      const res = await servicesApi.getAvailableSlots(shopId, serviceId, date, selectedItemIds);
      const fresh = res.data.slots || [];
      setSlots(fresh);
      const chosen = selectedSlotRef.current;
      if (chosen && !fresh.some((slot) => slot.start === chosen.start && isSlotOpen(slot))) {
        setSelectedSlot(null);
        toast.error(`${chosen.start} was just booked by someone else. Please pick another time.`);
        if (stepRef.current === 2) setStep(1);
      }
    } catch {
      // Keep what is on screen; the next refresh or the booking itself will catch up.
    }
  };

  useEffect(() => {
    if (!selectedDate || (step !== 1 && step !== 2)) return undefined;
    if (step === 2) refreshSlots(selectedDate);
    const timer = setInterval(() => refreshSlots(selectedDate), SLOT_REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') refreshSlots(selectedDate); };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selectedDate, shopId, serviceId, selectedItemIds]);

  // Warm up the lazy My Bookings chunk while the customer reads the confirmation.
  useEffect(() => {
    if (confirmed) import('./MyBookings').catch(() => {});
  }, [confirmed]);

  // Show a spinner on the tapped button until the next route has rendered.
  const goTo = (path) => {
    if (navigatingTo) return;
    setNavigatingTo(path);
    navigate(path);
  };

  // Slots are fetched on leaving this step, so they always match the length of
  // the services picked above the date.
  const handleDateChange = (date) => setSelectedDate(date);

  const toggleItem = (id) =>
    setSelectedItemIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const goToTimeStep = () => {
    fetchSlots(selectedDate);
    setStep(1);
  };

  const needsAddress = service?.serviceType === 'home_service';
  const offersHomeVisit = service?.serviceType === 'home_service' || service?.serviceType === 'both';
  const phoneDigits = customerPhone.replace(/\D/g, '');
  const phoneValid = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  const addressFilled = Object.values(address).some((v) => v.trim());
  const addressValid = !needsAddress || (address.street.trim() && address.city.trim());
  const pincodeValid = !address.pincode.trim() || /^[1-9][0-9]{5}$/.test(address.pincode.trim());

  const handleBook = async () => {
    // Reached directly by URL: sample services can't be booked.
    if (isDemoItem(serviceId) || isDemoItem(shopId)) { showDemoNotice(); return; }
    if (!phoneValid) { toast.error('Please enter a valid phone number'); return; }
    if (!addressValid) { toast.error('Please enter the street and city where the service is needed'); return; }
    if (!pincodeValid) { toast.error('Please enter a valid 6-digit pincode'); return; }
    try {
      setBooking(true);
      const payload = {
        serviceId,
        scheduledDate: selectedDate,
        scheduledTime: selectedSlot.start,
        notes: notes.trim() || undefined,
        customerPhone: phoneDigits,
      };
      if (hasMenu) payload.itemIds = selectedItemIds;
      if (shopId) payload.shopId = shopId;
      if (offersHomeVisit && addressFilled) {
        payload.serviceAddress = Object.fromEntries(
          Object.entries(address).map(([k, v]) => [k, v.trim()])
        );
      }
      const res = await appointmentsApi.createAppointment(payload);
      trackConversion('booking');
      setConfirmed(res.data.appointment);
      setStep(3); // success screen
    } catch (e) {
      // Error toast is shown by the axios interceptor. If the slot was taken
      // meanwhile, send the customer back to pick another one.
      if (e.response?.status === 409) {
        await fetchSlots(selectedDate);
        setStep(1);
      }
    } finally {
      setBooking(false);
    }
  };

  const today = localDateString();
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + (shop?.bookingSettings?.advanceBookingDays || (shop ? 7 : 14)));
  const maxDateStr = localDateString(maxDate);

  const effectivePrice = service
    ? (service.discountPrice && service.discountPrice < service.basePrice ? service.discountPrice : service.basePrice)
    : 0;

  // A day the provider has closed for bookings, though normally open
  const closedDay = (service?.bookingClosedDates || []).find((d) => d.date === selectedDate) || null;

  const menu = service?.items || [];
  const hasMenu = menu.length > 0;
  const itemPrice = (it) =>
    it.discountPrice !== undefined && it.discountPrice !== null && it.discountPrice < it.basePrice ? it.discountPrice : it.basePrice;
  const selectedItems = menu.filter((it) => selectedItemIds.includes(it._id));
  // What this booking costs and how long it takes: the picked options added up.
  const bookingPrice = hasMenu ? selectedItems.reduce((sum, it) => sum + itemPrice(it), 0) : effectivePrice;
  const bookingDuration = hasMenu
    ? selectedItems.reduce((sum, it) => sum + it.durationMinutes, 0)
    : service?.durationMinutes;

  const CatIcon = service
    ? (CATEGORY_ICONS[service.categoryDetails?.icon || service.category] || FaScrewdriverWrench)
    : FaScrewdriverWrench;

  if (loading) {
    return (
      <SkeletonScreen label="Loading booking" className="min-h-screen bg-secondary-50 py-8 px-4">
        <div className="max-w-lg mx-auto">
          <div className="mb-6">
            <button onClick={() => navigate(-1)} className="flex items-center text-secondary-500 hover:text-secondary-800 mb-4 text-sm">
              <ChevronLeftIcon className="h-4 w-4 mr-1" /> Back
            </button>
            <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-secondary-100 shadow-sm">
              <div className="flex items-start gap-4">
                <Skeleton rounded="rounded-2xl" className="w-14 h-14 flex-shrink-0" />
                <div className="flex-1 space-y-2 pt-0.5">
                  <Skeleton className="h-5 w-3/5" />
                  <Skeleton className="h-3.5 w-2/5" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-5 sm:mb-8 px-2">
            {STEPS.map((s, i) => (
              <React.Fragment key={s}>
                <div className="flex flex-col items-center gap-1">
                  <SkeletonCircle className="w-8 h-8" />
                  <Skeleton className="h-2.5 w-14" />
                </div>
                {i < STEPS.length - 1 && <Skeleton className="flex-1 h-0.5 mx-2" />}
              </React.Fragment>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
            <Skeleton className="h-5 w-40 mb-2" />
            <Skeleton className="h-3.5 w-56 mb-5" />
            <Skeleton rounded="rounded-xl" className="h-12 w-full" />
            <Skeleton rounded="rounded-xl" className="mt-6 h-12 w-full" />
          </div>
        </div>
      </SkeletonScreen>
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
          <h2 className="text-2xl font-bold text-secondary-900 mb-2">Booking Request Sent!</h2>
          <p className="text-secondary-500 mb-6">
            The provider has been notified. You&apos;ll get an email as soon as they accept it.
          </p>
          <div className="bg-secondary-50 rounded-2xl p-4 text-left space-y-2 mb-6 text-sm">
            <div className="flex justify-between">
              <span className="text-secondary-500">Booking</span>
              <span className="font-medium">{confirmed.appointmentNumber}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-secondary-500">Service</span>
              <span className="font-medium text-right">{service.name}</span>
            </div>
            {selectedItems.length > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-secondary-500">Includes</span>
                <span className="font-medium text-right">{selectedItems.map((it) => it.name).join(', ')}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-secondary-500">Date</span>
              <span className="font-medium">{formatDay(selectedDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary-500">Time</span>
              <span className="font-medium">
                {confirmed.scheduledTime || selectedSlot?.start} – {confirmed.endTime || selectedSlot?.end}
              </span>
            </div>
            <div className="flex justify-between border-t border-secondary-100 pt-2">
              <span className="font-semibold text-secondary-800">Total</span>
              <span className="font-bold text-primary-600">₹{(confirmed.totalAmount ?? bookingPrice).toLocaleString('en-IN')}</span>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => goTo('/my-bookings')}
              disabled={!!navigatingTo}
              aria-busy={navigatingTo === '/my-bookings'}
              className={`${shopId ? 'flex-1 border border-secondary-300 text-secondary-700 hover:bg-secondary-50' : 'w-full bg-primary-600 text-white hover:bg-primary-700'} py-3 rounded-xl font-medium flex items-center justify-center gap-2 disabled:opacity-80 disabled:cursor-wait`}
            >
              {navigatingTo === '/my-bookings' && <Spinner />}
              {navigatingTo === '/my-bookings' ? 'Opening…' : 'My Bookings'}
            </button>
            {shopId && (
              <button
                onClick={() => goTo(`/shops/${shopId}`)}
                disabled={!!navigatingTo}
                aria-busy={navigatingTo === `/shops/${shopId}`}
                className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 flex items-center justify-center gap-2 disabled:opacity-80 disabled:cursor-wait"
              >
                {navigatingTo === `/shops/${shopId}` && <Spinner />}
                {navigatingTo === `/shops/${shopId}` ? 'Opening…' : 'Back to Shop'}
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        {/* Back + Service Header */}
        <div className="mb-6">
          <button onClick={() => navigate(-1)} className="flex items-center text-secondary-500 hover:text-secondary-800 mb-4 text-sm">
            <ChevronLeftIcon className="h-4 w-4 mr-1" /> Back
          </button>
          <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-secondary-100 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center text-primary-600 flex-shrink-0">
                <CatIcon size={22} />
              </div>
              <div className="flex-1">
                <h1 className="font-bold text-secondary-900 text-lg">{service?.name}</h1>
                <p className="text-sm text-secondary-500">{shop?.name || 'Independent Provider'}</p>
                <div className="flex items-center gap-3 mt-2 text-sm">
                  {hasMenu && selectedItems.length === 0 ? (
                    <span className="text-secondary-500">{menu.length} service{menu.length > 1 ? 's' : ''} · from ₹{effectivePrice.toLocaleString('en-IN')}</span>
                  ) : (
                    <>
                      <span className="text-primary-600 font-bold">₹{bookingPrice.toLocaleString('en-IN')}</span>
                      <span className="text-secondary-400">•</span>
                      <span className="flex items-center gap-1 text-secondary-500">
                        <ClockIcon className="h-3.5 w-3.5" /> {bookingDuration} min
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Steps */}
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
            <motion.div key="date" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
              {hasMenu && (
                <div className="mb-6">
                  <h2 className="font-bold text-secondary-900 text-lg mb-1">Choose Services</h2>
                  <p className="text-sm text-secondary-500 mb-3">Pick one or more. They will be done in one appointment.</p>
                  <div className="space-y-2">
                    {menu.map((it) => {
                      const checked = selectedItemIds.includes(it._id);
                      return (
                        <label
                          key={it._id}
                          className={`flex items-center gap-3 rounded-xl border-2 p-3 cursor-pointer transition-all ${checked ? 'border-primary-500 bg-primary-50' : 'border-secondary-200 hover:border-primary-300'}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleItem(it._id)}
                            className="h-4 w-4 rounded text-primary-600"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-secondary-900 text-sm">{it.name}</p>
                            {it.description && <p className="text-xs text-secondary-500">{it.description}</p>}
                            <p className="text-xs text-secondary-400">{it.durationMinutes} min</p>
                          </div>
                          <span className="font-bold text-primary-600 text-sm">₹{itemPrice(it).toLocaleString('en-IN')}</span>
                        </label>
                      );
                    })}
                  </div>
                  {selectedItems.length > 0 && (
                    <p className="mt-3 text-sm text-secondary-600">
                      {selectedItems.length} selected · <strong>{bookingDuration} min</strong> · <strong className="text-primary-600">₹{bookingPrice.toLocaleString('en-IN')}</strong>
                    </p>
                  )}
                </div>
              )}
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
                  Selected: <strong>{formatDay(selectedDate)}</strong>
                </p>
              )}
              {closedDay && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
                  The provider isn&apos;t taking bookings on this day{closedDay.reason ? ` (${closedDay.reason})` : ''}. Please choose another date.
                </p>
              )}
              <button
                disabled={!selectedDate || selectedDate < today || selectedDate > maxDateStr || Boolean(closedDay) || (hasMenu && selectedItems.length === 0)}
                onClick={goToTimeStep}
                className="mt-6 w-full py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-40 flex items-center justify-center gap-2"
              >
                Next <ChevronRightIcon className="h-4 w-4" />
              </button>
            </motion.div>
          )}

          {/* Step 1: Pick Time */}
          {step === 1 && (
            <motion.div key="time" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
              <h2 className="font-bold text-secondary-900 text-lg mb-1 flex items-center gap-2">
                <ClockIcon className="h-5 w-5 text-primary-600" /> Pick a Time Slot
              </h2>
              <p className="text-sm text-secondary-500 mb-5">
                Available slots for {formatDay(selectedDate, { weekday: 'long', day: 'numeric', month: 'short' })}
              </p>
              {slotsLoading ? (
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} rounded="rounded-xl" className="h-12" />)}
                </div>
              ) : slots.length === 0 ? (
                <div className="text-center py-8 text-secondary-400">
                  <ClockIcon className="h-12 w-12 mx-auto mb-2 opacity-40" />
                  <p className="font-medium">No slots available for this date.</p>
                  <p className="text-sm mt-1">{slotsMessage || 'The provider may be closed or fully booked.'}</p>
                  <button onClick={() => setStep(0)} className="mt-3 text-primary-600 text-sm hover:underline">Choose another date</button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-4 mb-3 text-xs text-secondary-500">
                    <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-secondary-200" /> Available</span>
                    <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-primary-500 bg-primary-50" /> Selected</span>
                    <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border-2 border-red-300 bg-red-50" /> Booked</span>
                  </div>
                  {!slots.some(isSlotOpen) && (
                    <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
                      All slots are booked for this date.{' '}
                      <button onClick={() => setStep(0)} className="underline">Choose another date</button>
                    </p>
                  )}
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                    {slots.map((slot) => {
                      const open = isSlotOpen(slot);
                      return (
                        <button
                          key={slot.start}
                          type="button"
                          disabled={!open}
                          onClick={() => open && setSelectedSlot(slot)}
                          aria-label={open ? `${slot.start} available` : `${slot.start} already booked`}
                          className={`py-2 px-2 rounded-xl text-sm font-medium border-2 transition-all ${
                            !open
                              ? 'border-red-300 bg-red-50 text-red-600 cursor-not-allowed'
                              : selectedSlot?.start === slot.start
                                ? 'border-primary-500 bg-primary-50 text-primary-700'
                                : 'border-secondary-200 text-secondary-700 hover:border-primary-300'
                          }`}
                        >
                          <span className={!open ? 'line-through' : ''}>{slot.start}</span>
                          {!open && (
                            <span className="block text-[10px] font-semibold uppercase tracking-wide">
                              {slot.reason === 'full' ? 'Full' : 'Booked'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(0)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium">
                  Back
                </button>
                <button
                  disabled={!selectedSlot}
                  onClick={() => setStep(2)}
                  className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Confirm */}
          {step === 2 && (
            <motion.div key="confirm" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-4 sm:p-6 border border-secondary-100 shadow-sm">
              <h2 className="font-bold text-secondary-900 text-lg mb-5">Confirm Booking</h2>

              <div className="bg-secondary-50 rounded-2xl p-4 space-y-3 mb-5 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-secondary-500">Service</span>
                  <span className="font-medium text-right">{service?.name}</span>
                </div>
                {selectedItems.map((it) => (
                  <div key={it._id} className="flex justify-between gap-4 pl-3 text-secondary-600">
                    <span>• {it.name} <span className="text-secondary-400">({it.durationMinutes} min)</span></span>
                    <span>₹{itemPrice(it).toLocaleString('en-IN')}</span>
                  </div>
                ))}
                <div className="flex justify-between">
                  <span className="text-secondary-500">Date</span>
                  <span className="font-medium">{formatDay(selectedDate, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-500">Time</span>
                  <span className="font-medium">{selectedSlot?.start} – {selectedSlot?.end}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-500">Duration</span>
                  <span className="font-medium">{bookingDuration} minutes</span>
                </div>
                <div className="flex justify-between border-t border-secondary-200 pt-3">
                  <span className="font-semibold text-secondary-800">Total</span>
                  <span className="font-bold text-primary-600 text-base">₹{bookingPrice.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-1.5">Your Phone *</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className={`input-field ${customerPhone && !phoneValid ? 'border-red-500' : ''}`}
                    placeholder="Enter your contact number"
                  />
                  {customerPhone && !phoneValid && (
                    <p className="text-red-500 text-xs mt-1">Enter a valid phone number (10–15 digits)</p>
                  )}
                </div>

                {offersHomeVisit && (
                  <div className="rounded-2xl border border-secondary-200 p-4 space-y-3">
                    <p className="text-sm font-medium text-secondary-700 flex items-center gap-1.5">
                      <MapPinIcon className="h-4 w-4 text-primary-600" />
                      {needsAddress ? 'Service address *' : 'Service address (for a home visit)'}
                    </p>
                    <input
                      value={address.street}
                      onChange={(e) => setAddress((a) => ({ ...a, street: e.target.value }))}
                      className="input-field"
                      placeholder="House / street / area"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={address.city}
                        onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                        className="input-field"
                        placeholder="City"
                      />
                      <input
                        value={address.state}
                        onChange={(e) => setAddress((a) => ({ ...a, state: e.target.value }))}
                        className="input-field"
                        placeholder="State"
                      />
                    </div>
                    <input
                      value={address.pincode}
                      onChange={(e) => setAddress((a) => ({ ...a, pincode: e.target.value }))}
                      maxLength={6}
                      className={`input-field ${!pincodeValid ? 'border-red-500' : ''}`}
                      placeholder="Pincode"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-1.5">Notes <span className="text-secondary-400 font-normal">(optional)</span></label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows="2"
                    maxLength={500}
                    className="input-field"
                    placeholder="Any special requests or instructions..."
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(1)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium">
                  Back
                </button>
                <button
                  disabled={booking || !phoneValid || !addressValid || !pincodeValid}
                  onClick={handleBook}
                  className="flex-1 py-3 bg-primary-600 text-white rounded-xl font-medium hover:bg-primary-700 disabled:opacity-40"
                >
                  {booking ? <><Spinner size="sm" className="mr-2 align-[-2px]" />Booking...</> : 'Confirm Booking'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BookingFlow;
