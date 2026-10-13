import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHeader } from '../../components/ui/Page';
import {
  CalendarDaysIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  PhotoIcon,
  XMarkIcon,
  ClockIcon,
  InformationCircleIcon,
  CurrencyRupeeIcon,
  WrenchScrewdriverIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
import SmartImage from '../../components/ui/SmartImage';
import { PLACEHOLDERS } from '../../utils/imageUrl';
import { useAddressPin } from '../../hooks/useAddressPin';
import LocationPickerModal from '../../components/location/LocationPickerModal';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/ui/Loader';
import ServiceItemsEditor, { validateServiceItems, serializeServiceItems } from '../../components/service/ServiceItemsEditor';
import BookingClosedDatesEditor, { serializeClosedDates } from '../../components/service/BookingClosedDatesEditor';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 12 * 1024 * 1024;

const CreateService = () => {
  const navigate = useNavigate();
  const { shopId } = useParams(); // set when creating a shop-linked service

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  // Each image keeps its file and preview together so removing one can never
  // remove the wrong file or leave previews out of step.
  const [images, setImages] = useState([]); // [{ id, file, preview }]
  const imagesRef = useRef(images);
  imagesRef.current = images;
  const [phone, setPhone] = useState('');
  const [phoneDialCode, setPhoneDialCode] = useState('91');
  const [phoneError, setPhoneError] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  // Optional menu of related services booked together (e.g. Haircut + Massage).
  const [serviceItems, setServiceItems] = useState([]);
  // Days bookings are closed although the provider is normally open
  const [closedDates, setClosedDates] = useState([]);
  const hasMenu = serviceItems.length > 0;
  const [availabilityHours, setAvailabilityHours] = useState({
    monday:    { open: '09:00', close: '18:00', closed: false },
    tuesday:   { open: '09:00', close: '18:00', closed: false },
    wednesday: { open: '09:00', close: '18:00', closed: false },
    thursday:  { open: '09:00', close: '18:00', closed: false },
    friday:    { open: '09:00', close: '18:00', closed: false },
    saturday:  { open: '09:00', close: '18:00', closed: false },
    sunday:    { open: '09:00', close: '18:00', closed: true },
  });

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await servicesApi.getCategories();
        setCategories(res.data.categories || []);
      } catch {
        toast.error('Failed to load service categories');
      } finally {
        setCategoriesLoaded(true);
      }
    };
    loadCategories();
  }, []);

  // Revoke preview URLs when leaving the page.
  useEffect(() => () => imagesRef.current.forEach(img => URL.revokeObjectURL(img.preview)), []);


  const validatePhone = (value, dialCode = phoneDialCode) => {
    const digits = (value || '').replace(/\D/g, '');
    const national = dialCode && digits.startsWith(dialCode) ? digits.slice(dialCode.length) : digits;
    if (!national) return ''; // optional
    if (national.length < 10) return 'Enter a complete phone number (at least 10 digits)';
    if (digits.length > 15) return 'Phone number is too long';
    return '';
  };

  const { register, handleSubmit, watch, getValues, setValue, formState: { errors } } = useForm({
    defaultValues: { serviceType: 'visit_shop', isActive: true },
  });

  // Only attach a location the owner explicitly detected or pinned on this page,
  // never a stale one left in LocationContext from browsing as a customer.
  const {
    pin: pinnedLocation,
    setPin: setPinnedLocation,
    detecting: gpsDetecting,
    detect: detectLocation,
    applyPlace,
  } = useAddressPin({
    fillField: (name, value) => setValue(`address.${name}`, value, { shouldValidate: true, shouldDirty: true }),
  });

  const clearPinnedLocation = () => setPinnedLocation(null);

  const handleHoursChange = (day, field, value) => {
    setAvailabilityHours(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // allow re-selecting the same file after removing it
    if (files.length + images.length > MAX_IMAGES) { toast.error(`Maximum ${MAX_IMAGES} images allowed`); return; }
    let total = images.reduce((sum, img) => sum + img.file.size, 0);
    const added = [];
    for (const file of files) {
      if (file.size > MAX_IMAGE_BYTES) { toast.error(`"${file.name}" exceeds 5 MB`); continue; }
      if (total + file.size > MAX_TOTAL_IMAGE_BYTES) { toast.error('Images are too large in total (max 12 MB)'); break; }
      total += file.size;
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
      });
    }
    if (added.length) setImages(prev => [...prev, ...added]);
  };

  const removeImage = (id) => {
    setImages(prev => {
      const target = prev.find(img => img.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter(img => img.id !== id);
    });
  };

  const onSubmit = async (data) => {
    const phoneErr = validatePhone(phone);
    if (phoneErr) { setPhoneError(phoneErr); toast.error(phoneErr); return; }
    const itemsErr = validateServiceItems(serviceItems);
    if (itemsErr) { toast.error(itemsErr); return; }
    try {
      setLoading(true);

      const formData = new FormData();

      // Simple fields. With a menu, duration and price come from its options.
      const skip = new Set(hasMenu ? ['address', 'durationMinutes', 'basePrice', 'discountPrice'] : ['address']);
      Object.keys(data).forEach(key => {
        if (!skip.has(key)) formData.append(key, data[key]);
      });

      // Address (optional — only append filled fields)
      const addr = data.address || {};
      ['street', 'city', 'state', 'pincode'].forEach(k => {
        if (addr[k]?.trim()) formData.append(`address[${k}]`, addr[k].trim());
      });

      // Contact phone (only when more than just the country code was typed)
      const cleanPhone = phone.replace(/\D/g, '');
      if (cleanPhone.length > phoneDialCode.length) formData.append('contactNumber', cleanPhone);

      // Location — only one the owner detected on this page
      if (pinnedLocation) {
        formData.append('location[lat]', pinnedLocation.lat);
        formData.append('location[lng]', pinnedLocation.lng);
      }

      // Availability hours
      DAYS.forEach(day => {
        formData.append(`availabilityHours[${day}][open]`, availabilityHours[day].open);
        formData.append(`availabilityHours[${day}][close]`, availabilityHours[day].close);
        formData.append(`availabilityHours[${day}][closed]`, availabilityHours[day].closed);
      });

      if (hasMenu) formData.append('items', serializeServiceItems(serviceItems));
      if (closedDates.length) formData.append('bookingClosedDates', serializeClosedDates(closedDates));

      // Images
      images.forEach(img => formData.append('images', img.file));

      if (shopId) {
        await servicesApi.createService(shopId, formData);
      } else {
        await servicesApi.createStandaloneService(formData);
      }
      toast.success('Service created successfully!');
      navigate(shopId ? `/dashboard/shop/${shopId}/services` : '/dashboard/my-services');
    } catch {
      // error toast handled by axios interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-violet-800 to-primary-900 relative py-8 sm:py-12 lg:py-20 overflow-hidden">
      {/* Background */}

      <div>
        <div className="mx-auto max-w-3xl">

          <PageHeader title={shopId ? 'Add Service' : 'List Your Service'} />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6"
          >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 sm:space-y-10">

              {/* 1 — Service Details */}
              <Section color="from-primary-400 to-primary-500" icon={<InformationCircleIcon className="h-6 w-6 text-primary-600" />} iconBg="bg-primary-100" title="Service Details">
                <div>
                  <Label>Service Name <Req /></Label>
                  <input
                    {...register('name', {
                      required: 'Service name is required',
                      minLength: { value: 3, message: 'At least 3 characters' },
                      maxLength: { value: 100, message: 'At most 100 characters' },
                    })}
                    maxLength={100}
                    className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.name ? 'border-red-500' : ''}`}
                    placeholder="e.g. Men's Haircut, AC Repair, Math Tutoring"
                  />
                  {errors.name && <Err>{errors.name.message}</Err>}
                </div>

                <div>
                  <Label>Description</Label>
                  <textarea
                    {...register('description', { maxLength: { value: 500, message: 'At most 500 characters' } })}
                    rows="3"
                    maxLength={500}
                    className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white resize-none ${errors.description ? 'border-red-500' : ''}`}
                    placeholder="What does this service include? Any special notes..."
                  />
                  <p className="mt-1 text-right text-xs text-secondary-400">{(watch('description') || '').length}/500</p>
                  {errors.description && <Err>{errors.description.message}</Err>}
                </div>

                <div className={`grid gap-3 sm:gap-6 ${hasMenu ? '' : 'md:grid-cols-2'}`}>
                  <div>
                    <Label>Category <Req /></Label>
                    <select
                      {...register('category', { required: 'Category is required' })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white font-bold ${errors.category ? 'border-red-500' : ''}`}
                    >
                      <option value="">Select category</option>
                      {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                    </select>
                    {errors.category && <Err>{errors.category.message}</Err>}
                    {categoriesLoaded && categories.length === 0 && (
                      <Err>No categories available right now — please contact support.</Err>
                    )}
                  </div>
                  {!hasMenu && <div>
                    <Label>Duration (minutes) <Req /></Label>
                    <input
                      type="number"
                      {...register('durationMinutes', {
                        required: hasMenu ? false : 'Duration is required',
                        min: { value: 5, message: 'Min 5 minutes' },
                        max: { value: 480, message: 'Max 480 minutes (8 hours)' },
                      })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.durationMinutes ? 'border-red-500' : ''}`}
                      placeholder="e.g. 30"
                      min="5" max="480"
                    />
                    {errors.durationMinutes && <Err>{errors.durationMinutes.message}</Err>}
                  </div>}
                </div>

                {/* Service Type */}
                <div>
                  <Label>How do you deliver this service?</Label>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    {[
                      { value: 'visit_shop', label: 'Visit Me', desc: 'Customer comes to you' },
                      { value: 'home_service', label: 'Home Visit', desc: 'You go to customer' },
                      { value: 'both', label: 'Both', desc: 'Either way works' },
                    ].map(t => {
                      const sel = watch('serviceType') === t.value;
                      return (
                        <label key={t.value} className={`cursor-pointer rounded-xl border-2 p-3 text-center transition-all ${sel ? 'border-primary-500 bg-primary-50' : 'border-secondary-200 hover:border-primary-300'}`}>
                          <input type="radio" value={t.value} {...register('serviceType')} className="sr-only" />
                          <div className={`text-sm font-semibold mb-0.5 ${sel ? 'text-primary-800' : 'text-secondary-800'}`}>{t.label}</div>
                          <div className="text-xs text-secondary-400">{t.desc}</div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </Section>

              {/* 2 — Multiple services */}
              <Section
                color="from-violet-400 to-primary-500"
                icon={<Squares2X2Icon className="h-6 w-6 text-violet-600" />}
                iconBg="bg-violet-100"
                title="Multiple Services"
                subtitle="Optional — offer several related services in this one listing (e.g. Haircut, Beard Trim, Head Massage). Customers can pick one or more and book them together in a single appointment."
              >
                <ServiceItemsEditor items={serviceItems} onChange={setServiceItems} />
              </Section>

              {/* 3 — Pricing */}
              {!hasMenu && <Section color="from-emerald-400 to-teal-500" icon={<CurrencyRupeeIcon className="h-6 w-6 text-emerald-600" />} iconBg="bg-emerald-100" title="Pricing">
                <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <Label>Base Price (₹) <Req /></Label>
                    <input
                      type="number"
                      {...register('basePrice', { required: hasMenu ? false : 'Price is required', min: { value: 0, message: 'Cannot be negative' } })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.basePrice ? 'border-red-500' : ''}`}
                      placeholder="0" min="0"
                    />
                    {errors.basePrice && <Err>{errors.basePrice.message}</Err>}
                  </div>
                  <div>
                    <Label>Discount Price (₹) <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <input
                      type="number"
                      {...register('discountPrice', {
                        min: { value: 0, message: 'Cannot be negative' },
                        validate: (v) => {
                          if (v === '' || v === undefined) return true;
                          const base = Number(getValues('basePrice'));
                          return Number.isNaN(base) || Number(v) < base || 'Must be less than the base price';
                        },
                      })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.discountPrice ? 'border-red-500' : ''}`}
                      placeholder="Leave blank if no discount" min="0"
                    />
                    {errors.discountPrice && <Err>{errors.discountPrice.message}</Err>}
                  </div>
                </div>
              </Section>}

              {/* 3 — Contact Info */}
              <Section color="from-primary-400 to-primary-500" icon={<PhoneIcon className="h-6 w-6 text-primary-600" />} iconBg="bg-primary-100" title="Contact Information" subtitle="Customers will use these details to reach you">
                <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <Label>Contact Number <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <PhoneInput
                      country={'in'}
                      value={phone}
                      onChange={(val, country) => {
                        setPhone(val);
                        if (country?.dialCode) setPhoneDialCode(country.dialCode);
                        if (phoneError) setPhoneError(validatePhone(val, country?.dialCode));
                      }}
                      onBlur={() => setPhoneError(validatePhone(phone))}
                      containerClass="w-full"
                      inputClass="!w-full !h-12 !pl-12 !bg-secondary-50 !border-secondary-200 !rounded-xl !font-bold !text-secondary-900 focus:!bg-white focus:!border-primary-500"
                      buttonClass="!border-secondary-200 !rounded-l-xl !bg-secondary-50"
                    />
                    {phoneError && <Err>{phoneError}</Err>}
                  </div>
                  <div>
                    <Label>Email <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <div className="relative">
                      <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                      <input
                        type="email"
                        {...register('email', {
                          pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
                        })}
                        className={`input-field bg-secondary-50 border-secondary-200 pl-11 focus:bg-white ${errors.email ? 'border-red-500' : ''}`}
                        placeholder="you@example.com"
                      />
                    </div>
                    {errors.email && <Err>{errors.email.message}</Err>}
                  </div>
                </div>
              </Section>

              {/* 4 — Location */}
              <Section color="from-amber-400 to-orange-500" icon={<MapPinIcon className="h-6 w-6 text-amber-600" />} iconBg="bg-amber-100" title="Service Location" subtitle="Optional — helps customers find you and get directions">
                <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-amber-900 text-sm mb-0.5">Detect My Location</p>
                    <p className="text-xs text-amber-700">Use GPS to pin your exact location on the map.</p>
                  </div>
                  <button
                    type="button"
                    onClick={detectLocation}
                    disabled={gpsDetecting}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-sm flex items-center gap-2 transition-colors shrink-0 disabled:opacity-60"
                  >
                    <MapPinIcon className="h-4 w-4" /> {gpsDetecting ? 'Detecting...' : 'Detect Location'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapOpen(true)}
                    className="px-4 py-2.5 bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 font-bold rounded-xl text-sm transition-colors shrink-0"
                  >
                    Pick on map
                  </button>
                </div>
                <LocationPickerModal
                  open={mapOpen}
                  onClose={() => setMapOpen(false)}
                  onSelect={applyPlace}
                  initialPlace={pinnedLocation}
                  title="Pin Service Location"
                />

                {pinnedLocation && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-semibold">Location pinned: {pinnedLocation.address || 'Pinned location'}</span>
                    <button type="button" onClick={clearPinnedLocation} className="ml-auto text-emerald-800 underline">
                      Clear
                    </button>
                  </motion.div>
                )}

                <div className="grid md:grid-cols-2 gap-5 bg-secondary-50 border border-secondary-100 rounded-2xl p-3.5 sm:p-5 shadow-inner">
                  <div className="col-span-1 md:col-span-2">
                    <Label>Street Address</Label>
                    <input {...register('address.street')} className="input-field bg-white" placeholder="e.g. 12/A Main Road, Sector 5" />
                  </div>
                  <div>
                    <Label>City</Label>
                    <input {...register('address.city')} className="input-field bg-white" placeholder="City" />
                  </div>
                  <div>
                    <Label>State</Label>
                    <input {...register('address.state')} className="input-field bg-white" placeholder="State" />
                  </div>
                  <div>
                    <Label>Pincode</Label>
                    <input
                      {...register('address.pincode', {
                        pattern: { value: /^[1-9][0-9]{5}$/, message: 'Enter a valid 6-digit pincode' },
                      })}
                      className={`input-field bg-white font-mono ${errors.address?.pincode ? 'border-red-500' : ''}`}
                      placeholder="000000"
                      maxLength={6}
                    />
                    {errors.address?.pincode && <Err>{errors.address.pincode.message}</Err>}
                  </div>
                </div>
              </Section>

              {/* 5 — Availability Hours */}
              <Section color="from-teal-400 to-cyan-500" icon={<ClockIcon className="h-6 w-6 text-teal-600" />} iconBg="bg-teal-100" title="Availability Hours" subtitle="Set the days and hours when customers can book this service">
                <div className="bg-secondary-50 border border-secondary-100 rounded-2xl p-4 space-y-2">
                  {DAYS.map(day => {
                    const hours = availabilityHours[day];
                    return (
                      <div key={day} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-xl border transition-all ${hours.closed ? 'bg-white/50 border-secondary-200 opacity-60' : 'bg-white border-teal-100 shadow-sm'}`}>
                        <span className={`font-bold capitalize text-sm w-28 shrink-0 ${hours.closed ? 'text-secondary-400' : 'text-secondary-900'}`}>{day}</span>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={!hours.closed}
                            onChange={e => handleHoursChange(day, 'closed', !e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-12 h-6 bg-secondary-200 rounded-full peer peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6 border border-secondary-300 peer-checked:border-teal-600 shadow-inner" />
                          <span className={`ml-3 text-xs font-bold uppercase tracking-widest w-14 ${hours.closed ? 'text-red-500' : 'text-teal-600'}`}>
                            {hours.closed ? 'Closed' : 'Open'}
                          </span>
                        </label>
                        {!hours.closed && (
                          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 flex-1 bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                            <input
                              type="time"
                              value={hours.open}
                              onChange={e => handleHoursChange(day, 'open', e.target.value)}
                              className="bg-transparent font-bold text-secondary-900 outline-none cursor-pointer"
                            />
                            <span className="text-xs font-black text-secondary-400 uppercase">to</span>
                            <input
                              type="time"
                              value={hours.close}
                              onChange={e => handleHoursChange(day, 'close', e.target.value)}
                              className="bg-transparent font-bold text-secondary-900 outline-none cursor-pointer"
                            />
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>

              {/* Days with bookings closed */}
              <Section
                color="from-red-400 to-rose-500"
                icon={<CalendarDaysIcon className="h-6 w-6 text-red-600" />}
                iconBg="bg-red-100"
                title="Close Bookings on Specific Days"
                subtitle="Optional — you stay open as usual, but customers can't book on these days"
              >
                <BookingClosedDatesEditor dates={closedDates} onChange={setClosedDates} />
              </Section>

              {/* 6 — Images */}
              <Section color="from-rose-400 to-pink-500" icon={<PhotoIcon className="h-6 w-6 text-rose-600" />} iconBg="bg-rose-100" title="Service Images" subtitle="Optional — up to 5 photos showing your work">
                <div className="bg-secondary-50 p-3.5 sm:p-5 rounded-2xl border border-secondary-100">
                  <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-rose-300 bg-white rounded-2xl cursor-pointer hover:border-rose-500 hover:bg-rose-50 transition-colors group mb-4">
                    <div className="flex flex-col items-center gap-2">
                      <div className="p-3 bg-rose-100 rounded-full group-hover:bg-rose-200 transition-colors">
                        <PhotoIcon className="h-7 w-7 text-rose-600" />
                      </div>
                      <p className="text-sm font-bold text-secondary-700">Add Service Photos</p>
                      <p className="text-xs text-secondary-400">JPG, PNG or WEBP · Max 5 MB each</p>
                    </div>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                  </label>

                  {images.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                      <AnimatePresence>
                        {images.map((img, i) => (
                          <motion.div
                            key={img.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="relative group aspect-square rounded-xl overflow-hidden border border-secondary-200"
                          >
                            <SmartImage src={img.preview} alt="" fallback={PLACEHOLDERS.service} backdrop={false} className="absolute inset-0" />
                            {i === 0 && <span className="absolute top-1 left-1 bg-primary-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">Cover</span>}
                            <button
                              type="button"
                              onClick={() => removeImage(img.id)}
                              className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <XMarkIcon className="h-3 w-3" />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </Section>

              {/* 7 — Active toggle */}
              <div className="flex items-center justify-between bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5 shadow-sm">
                <div>
                  <p className="font-bold text-secondary-800">Make Active</p>
                  <p className="text-xs text-secondary-500 mt-0.5">Visible to customers once approved by admin</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" {...register('isActive')} defaultChecked className="sr-only peer" />
                  <div className="w-12 h-6 bg-secondary-200 rounded-full peer peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6" />
                </label>
              </div>

              {/* Submit */}
              <div className="pt-6 border-t border-secondary-200 flex flex-col sm:flex-row items-center justify-end gap-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="w-full sm:w-auto px-8 py-4 bg-white border-2 border-secondary-200 text-secondary-600 font-bold rounded-2xl hover:bg-secondary-50 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || (categoriesLoaded && categories.length === 0)}
                  className="w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-extrabold rounded-2xl hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Spinner size="sm" />
                      Creating...
                    </span>
                  ) : 'Create Service'}
                </button>
              </div>

            </form>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

// ── Helpers ──────────────────────────────────────────────────────────────────
const Section = ({ color, icon, iconBg, title, subtitle, children }) => (
  <div className="relative pl-6">
    <div className={`absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b ${color} rounded-full`} />
    <h2 className="text-2xl font-extrabold text-secondary-900 mb-1 flex items-center">
      <div className={`${iconBg} p-2.5 rounded-xl mr-4 shadow-inner`}>{icon}</div>
      {title}
    </h2>
    {subtitle && <p className="text-sm text-secondary-500 mb-5 pl-[3.75rem]">{subtitle}</p>}
    <div className="space-y-5 pl-1 lg:pl-4 mt-5">{children}</div>
  </div>
);

const Label = ({ children }) => (
  <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">{children}</label>
);

const Req = () => <span className="text-red-500 ml-0.5">*</span>;

const Err = ({ children }) => (
  <p className="mt-1.5 text-xs font-bold text-red-600">{children}</p>
);

export default CreateService;
