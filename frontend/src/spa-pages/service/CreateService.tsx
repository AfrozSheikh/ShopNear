// @ts-nocheck
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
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
} from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
import { useLocation } from '../../context/LocationContext';
import PhoneInputPkg from 'react-phone-input-2';
const PhoneInput = PhoneInputPkg.default || PhoneInputPkg;
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';

const SERVICE_CATEGORIES = [
  { value: 'salon', label: 'Salon / Beauty' },
  { value: 'repair', label: 'Repair' },
  { value: 'tailoring', label: 'Tailoring' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'tutoring', label: 'Tutoring / Education' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'fitness', label: 'Fitness' },
  { value: 'photography', label: 'Photography' },
  { value: 'other', label: 'Other' },
];

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const CreateService = () => {
  const navigate = useNavigate();
  const { shopId } = useParams(); // set when creating a shop-linked service
  const { location: userLocation, getCurrentLocation } = useLocation();

  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [phone, setPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [availabilityHours, setAvailabilityHours] = useState({
    monday:    { open: '09:00', close: '18:00', closed: false },
    tuesday:   { open: '09:00', close: '18:00', closed: false },
    wednesday: { open: '09:00', close: '18:00', closed: false },
    thursday:  { open: '09:00', close: '18:00', closed: false },
    friday:    { open: '09:00', close: '18:00', closed: false },
    saturday:  { open: '09:00', close: '18:00', closed: false },
    sunday:    { open: '09:00', close: '18:00', closed: true },
  });

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { serviceType: 'visit_shop', isActive: true },
  });

  const handleHoursChange = (day, field, value) => {
    setAvailabilityHours(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 5) { toast.error('Maximum 5 images allowed'); return; }
    const valid = [];
    const validPreviews = [];
    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) { toast.error(`"${file.name}" exceeds 5 MB`); return; }
      valid.push(file);
      const reader = new FileReader();
      reader.onloadend = () => validPreviews.push(reader.result);
      reader.readAsDataURL(file);
    });
    setTimeout(() => {
      setImages(prev => [...prev, ...valid]);
      setImagePreviews(prev => [...prev, ...validPreviews]);
    }, 100);
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);

      const formData = new FormData();

      // Simple fields
      const skip = new Set(['address']);
      Object.keys(data).forEach(key => {
        if (!skip.has(key)) formData.append(key, data[key]);
      });

      // Address (optional — only append filled fields)
      const addr = data.address || {};
      ['street', 'city', 'state', 'pincode'].forEach(k => {
        if (addr[k]?.trim()) formData.append(`address[${k}]`, addr[k].trim());
      });

      // Contact phone
      const cleanPhone = phone.replace(/\D/g, '');
      if (phone && cleanPhone.length >= 10) formData.append('contactNumber', phone);

      // Location
      if (userLocation) {
        formData.append('location[lat]', userLocation.lat);
        formData.append('location[lng]', userLocation.lng);
      }

      // Availability hours
      DAYS.forEach(day => {
        formData.append(`availabilityHours[${day}][open]`, availabilityHours[day].open);
        formData.append(`availabilityHours[${day}][close]`, availabilityHours[day].close);
        formData.append(`availabilityHours[${day}][closed]`, availabilityHours[day].closed);
      });

      // Images
      images.forEach(img => formData.append('images', img));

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
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-violet-800 to-primary-900 relative py-12 lg:py-20 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-pink-500/20 rounded-full blur-[100px] animate-float" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/20 rounded-full blur-[100px] animate-float-slow" />
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle, white 1.5px, transparent 1.5px)', backgroundSize: '32px 32px' }} />
      </div>

      <div className="container-custom relative z-10">
        <div className="max-w-4xl mx-auto">

          {/* Header */}
          <div className="text-center mb-10">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="inline-flex justify-center items-center w-20 h-20 bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl shadow-xl mb-6">
                <WrenchScrewdriverIcon className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-lg">
                {shopId ? 'Add Service to Shop' : 'List Your Service'}
              </h1>
              <p className="text-white/80 text-lg font-medium max-w-2xl mx-auto">
                {shopId
                  ? 'Add a new bookable service to your shop.'
                  : 'Offer your skills directly to customers — no shop needed.'}
              </p>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/95 backdrop-blur-2xl p-6 sm:p-10 lg:p-14 rounded-[2.5rem] shadow-2xl border border-white/50"
          >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">

              {/* 1 — Service Details */}
              <Section color="from-primary-400 to-primary-500" icon={<InformationCircleIcon className="h-6 w-6 text-primary-600" />} iconBg="bg-primary-100" title="Service Details">
                <div>
                  <Label>Service Name <Req /></Label>
                  <input
                    {...register('name', { required: 'Service name is required', minLength: { value: 3, message: 'At least 3 characters' } })}
                    className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.name ? 'border-red-500' : ''}`}
                    placeholder="e.g. Men's Haircut, AC Repair, Math Tutoring"
                  />
                  {errors.name && <Err>{errors.name.message}</Err>}
                </div>

                <div>
                  <Label>Description</Label>
                  <textarea
                    {...register('description')}
                    rows="3"
                    className="input-field bg-secondary-50 border-secondary-200 focus:bg-white resize-none"
                    placeholder="What does this service include? Any special notes..."
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label>Category <Req /></Label>
                    <select
                      {...register('category', { required: 'Category is required' })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white font-bold ${errors.category ? 'border-red-500' : ''}`}
                    >
                      <option value="">Select category</option>
                      {SERVICE_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                    {errors.category && <Err>{errors.category.message}</Err>}
                  </div>
                  <div>
                    <Label>Duration (minutes) <Req /></Label>
                    <input
                      type="number"
                      {...register('durationMinutes', { required: 'Duration is required', min: { value: 5, message: 'Min 5 minutes' } })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.durationMinutes ? 'border-red-500' : ''}`}
                      placeholder="e.g. 30"
                      min="5" max="480"
                    />
                    {errors.durationMinutes && <Err>{errors.durationMinutes.message}</Err>}
                  </div>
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

              {/* 2 — Pricing */}
              <Section color="from-emerald-400 to-teal-500" icon={<CurrencyRupeeIcon className="h-6 w-6 text-emerald-600" />} iconBg="bg-emerald-100" title="Pricing">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label>Base Price (₹) <Req /></Label>
                    <input
                      type="number"
                      {...register('basePrice', { required: 'Price is required', min: { value: 0, message: 'Cannot be negative' } })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.basePrice ? 'border-red-500' : ''}`}
                      placeholder="0" min="0"
                    />
                    {errors.basePrice && <Err>{errors.basePrice.message}</Err>}
                  </div>
                  <div>
                    <Label>Discount Price (₹) <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <input
                      type="number"
                      {...register('discountPrice')}
                      className="input-field bg-secondary-50 border-secondary-200 focus:bg-white"
                      placeholder="Leave blank if no discount" min="0"
                    />
                  </div>
                </div>
              </Section>

              {/* 3 — Contact Info */}
              <Section color="from-primary-400 to-primary-500" icon={<PhoneIcon className="h-6 w-6 text-primary-600" />} iconBg="bg-primary-100" title="Contact Information" subtitle="Customers will use these details to reach you">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <Label>Contact Number <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <PhoneInput
                      country={'in'}
                      value={phone}
                      onChange={(val) => { setPhone(val); setPhoneTouched(true); }}
                      containerClass="w-full"
                      inputClass="!w-full !h-12 !pl-12 !bg-secondary-50 !border-secondary-200 !rounded-xl !font-bold !text-secondary-900 focus:!bg-white focus:!border-primary-500"
                      buttonClass="!border-secondary-200 !rounded-l-xl !bg-secondary-50"
                    />
                  </div>
                  <div>
                    <Label>Email <span className="text-secondary-400 font-normal normal-case">optional</span></Label>
                    <div className="relative">
                      <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                      <input
                        type="email"
                        {...register('email')}
                        className="input-field bg-secondary-50 border-secondary-200 pl-11 focus:bg-white"
                        placeholder="you@example.com"
                      />
                    </div>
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
                    onClick={getCurrentLocation}
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-sm flex items-center gap-2 transition-colors shrink-0"
                  >
                    <MapPinIcon className="h-4 w-4" /> Detect GPS
                  </button>
                </div>

                {userLocation && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Location pinned: {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                  </motion.div>
                )}

                <div className="grid md:grid-cols-2 gap-5 bg-secondary-50 border border-secondary-100 rounded-2xl p-5 shadow-inner">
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

              {/* 6 — Images */}
              <Section color="from-rose-400 to-pink-500" icon={<PhotoIcon className="h-6 w-6 text-rose-600" />} iconBg="bg-rose-100" title="Service Images" subtitle="Optional — up to 5 photos showing your work">
                <div className="bg-secondary-50 p-5 rounded-2xl border border-secondary-100">
                  <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-rose-300 bg-white rounded-2xl cursor-pointer hover:border-rose-500 hover:bg-rose-50 transition-colors group mb-4">
                    <div className="flex flex-col items-center gap-2">
                      <div className="p-3 bg-rose-100 rounded-full group-hover:bg-rose-200 transition-colors">
                        <PhotoIcon className="h-7 w-7 text-rose-600" />
                      </div>
                      <p className="text-sm font-bold text-secondary-700">Add Service Photos</p>
                      <p className="text-xs text-secondary-400">JPG / PNG / WEBP · Max 5 MB each</p>
                    </div>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                  </label>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                      <AnimatePresence>
                        {imagePreviews.map((src, i) => (
                          <motion.div
                            key={src}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="relative group aspect-square rounded-xl overflow-hidden border border-secondary-200"
                          >
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            {i === 0 && <span className="absolute top-1 left-1 bg-primary-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">Cover</span>}
                            <button
                              type="button"
                              onClick={() => removeImage(i)}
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
              <div className="flex items-center justify-between bg-white rounded-2xl border border-secondary-100 p-5 shadow-sm">
                <div>
                  <p className="font-bold text-secondary-800">Make Active Immediately</p>
                  <p className="text-xs text-secondary-500 mt-0.5">Customers can discover and book this service right away</p>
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
                  disabled={loading}
                  className="w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-extrabold rounded-2xl hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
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

