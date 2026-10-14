import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHeader } from '../../components/ui/Page';
import SmartImage from '../../components/ui/SmartImage';
import { PLACEHOLDERS } from '../../utils/imageUrl';
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  DocumentTextIcon,
  PhotoIcon,
  XMarkIcon,
  ClockIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
  IdentificationIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { BUSINESS_CATEGORIES } from '../../utils/constants';

import { FaBagShopping } from 'react-icons/fa6';
import { useLocation } from '../../context/LocationContext';
import { useAddressPin } from '../../hooks/useAddressPin';
import LocationPickerModal from '../../components/location/LocationPickerModal';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/ui/Loader';
import { trackConversion } from '../../utils/referral';

const CreateShop = () => {
  const navigate = useNavigate();
  const { location: userLocation } = useLocation();
  const [loading, setLoading] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [customCategory, setCustomCategory] = useState('');
  const [governmentIdFile, setGovernmentIdFile] = useState(null);
  const [governmentIdPreview, setGovernmentIdPreview] = useState(null);
  const [businessHours, setBusinessHours] = useState({
    monday:    { open: '09:00', close: '21:00', closed: false },
    tuesday:   { open: '09:00', close: '21:00', closed: false },
    wednesday: { open: '09:00', close: '21:00', closed: false },
    thursday:  { open: '09:00', close: '21:00', closed: false },
    friday:    { open: '09:00', close: '21:00', closed: false },
    saturday:  { open: '09:00', close: '21:00', closed: false },
    sunday:    { open: '09:00', close: '21:00', closed: true },
  });

  const handleHoursChange = (day, field, value) => {
    setBusinessHours(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: field === 'closed' ? value : value },
    }));
  };
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { businessType: 'retail_store' } });

  // The shop's own pin (starts at the owner's current location); detecting or
  // pinning it fills the address fields below.
  const { pin: shopPin, detecting, detect, applyPlace } = useAddressPin({
    initialPin: userLocation ? { lat: userLocation.lat, lng: userLocation.lng, address: userLocation.address } : null,
    fillField: (name, value) => setValue(`address.${name}`, value, { shouldValidate: true, shouldDirty: true }),
  });

  /* Dimensions are intentionally relaxed — we accept anything reasonable. */
  const MIN_W = 200;
  const MIN_H = 200;
  const MAX_BYTES = 5 * 1024 * 1024;

  const checkDimensions = (file) =>
    new Promise((resolve) => {
      // SVG and odd vector/animated formats — skip the raster check entirely.
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') {
        resolve();
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        // Only reject obviously tiny images; aspect ratio is no longer enforced.
        if (img.width < MIN_W || img.height < MIN_H) {
          // Soft warning — still accept but tell the user it might look pixelated.
          console.warn(`"${file.name}" is small (${img.width}×${img.height}px).`);
        }
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        // Couldn't decode (HEIC, AVIF on older browsers, etc.) — accept anyway,
        // the backend can still process it via sharp.
        resolve();
      };
      img.src = url;
    });

  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }

    const validFiles = [];
    const validPreviews = [];

    for (const file of files) {
      if (file.size > MAX_BYTES) {
        toast.error(`"${file.name}" is too large (max 5 MB).`);
        continue;
      }
      try {
        await checkDimensions(file);
        validFiles.push(file);
        await new Promise((res) => {
          const reader = new FileReader();
          reader.onloadend = () => { validPreviews.push(reader.result); res(); };
          reader.readAsDataURL(file);
        });
      } catch (err) {
        toast.error(`"${file.name}": ${err}`);
      }
    }

    if (validFiles.length) {
      setImages(prev => [...prev, ...validFiles]);
      setImagePreviews(prev => [...prev, ...validPreviews]);
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleLocationDetect = () => {
    detect();
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);

      // Validate location
      if (!shopPin) {
        toast.error('Please detect your shop location first');
        return;
      }

      // Validate phone number (not registered with react-hook-form)
      const cleanPhone = phone.replace(/\D/g, '');
      if (!phone || cleanPhone.length < 10) {
        toast.error('Please enter a valid contact number');
        return;
      }

      // Validate custom category when "other" is selected
      if (data.businessCategory === 'other' && !customCategory.trim()) {
        toast.error('Please describe your business type');
        return;
      }

      const formData = new FormData();

      // Append form fields
      Object.keys(data).forEach(key => {
        if (key === 'address') {
          Object.keys(data[key]).forEach(addressKey => {
            formData.append(`address[${addressKey}]`, data[key][addressKey]);
          });
        } else if (key === 'description' && data.businessCategory === 'other' && customCategory.trim()) {
          // Prepend custom business type to description
          const baseDesc = data[key] ? data[key].trim() : '';
          const fullDesc = baseDesc
            ? `Business type: ${customCategory.trim()}. ${baseDesc}`
            : `Business type: ${customCategory.trim()}.`;
          formData.append(key, fullDesc);
        } else if (key === 'gstNumber' && !data[key]) {
          // skip — optional field, don't send empty string
        } else {
          formData.append(key, data[key]);
        }
      });

      // Append location
      formData.append('location[lat]', shopPin.lat);
      formData.append('location[lng]', shopPin.lng);

      // Append phone numbers
      formData.append('contactNumber', phone);
      if (alternatePhone) {
        formData.append('alternateNumber', alternatePhone);
      }

      // Append images
      images.forEach(image => {
        formData.append('images', image);
      });

      // Append business hours
      Object.keys(businessHours).forEach(day => {
        formData.append(`businessHours[${day}][open]`, businessHours[day].open);
        formData.append(`businessHours[${day}][close]`, businessHours[day].close);
        formData.append(`businessHours[${day}][closed]`, businessHours[day].closed);
      });

      // Append government ID (mandatory)
      if (!governmentIdFile) {
        toast.error('Please upload a valid government ID document');
        return;
      }
      formData.append('governmentId', governmentIdFile);

      // Default businessType to retail_store if not set
      if (!data.businessType) {
        formData.append('businessType', 'retail_store');
      }

      const response = await shopsApi.createShop(formData);
      trackConversion('shop_listed');
      
      toast.success('Shop created successfully! Pending admin approval.');
      navigate(`/dashboard/my-shops`);
    } catch (error) {
      if (!error.response) {
        toast.error(error.message || 'Network error — check your connection and try again');
      }
      // response errors (4xx/5xx) are already shown by the axios interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-8">

      <div>
        <div className="mx-auto max-w-3xl">
          
          <PageHeader title="Create Shop" backTo="/dashboard/my-shops" />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-secondary-200 bg-white p-4 sm:p-6"
          >
            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 sm:space-y-10">
              
              {/* 1. Basic Information */}
              <div className="relative pl-6">
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-primary-400 to-primary-500 rounded-full"></div>
                <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-primary-100 p-2.5 rounded-xl mr-4 shadow-inner">
                    <InformationCircleIcon className="h-6 w-6 text-primary-600" />
                  </div>
                  Core Business Identity
                </h2>
                
                <div className="space-y-4 sm:space-y-6 pl-1 lg:pl-4">
                  <div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                      Registered Shop Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      {...register('name', { required: 'Shop name is required', minLength: { value: 3, message: 'Shop name must be at least 3 characters' } })}
                      className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white ${errors.name ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                      placeholder="e.g. Acme Local Supermart"
                    />
                    {errors.name && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.name.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                      Business Overview (Description)
                    </label>
                    <textarea
                      {...register('description')}
                      rows="4"
                      className="input-field bg-secondary-50 border-secondary-200 focus:bg-white resize-none"
                      placeholder="Summarize your shop's offerings, heritage, and unique value proposition..."
                    ></textarea>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
                    <div>
                      <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                        Primary Trade Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        {...register('businessCategory', { required: 'Please select a category' })}
                        className={`input-field bg-secondary-50 border-secondary-200 focus:bg-white font-bold text-secondary-900 ${errors.businessCategory ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                      >
                        <option value="">-- Select Classification --</option>
                        {BUSINESS_CATEGORIES.map((category) => (
                          <option key={category.value} value={category.value}>{category.label}</option>
                        ))}
                      </select>
                      {errors.businessCategory && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.businessCategory.message}</p>}
                      {watch('businessCategory') === 'other' && (
                        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                          <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                            Describe Your Business Type <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            className="input-field bg-white border-secondary-300 focus:border-primary-500"
                            placeholder="e.g. Flower Shop, Car Wash, Pet Store..."
                            maxLength={80}
                          />
                        </motion.div>
                      )}
                    </div>
                  </div>

                  {/* businessType is always retail_store — submitted as hidden value */}
                  <input type="hidden" {...register('businessType')} value="retail_store" />
                </div>
              </div>

              {/* 2. Contact Directives */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-emerald-400 to-teal-500 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-emerald-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <PhoneIcon className="h-6 w-6 text-emerald-600" />
                   </div>
                   Communication Directives
                 </h2>
                 <div className="space-y-4 sm:space-y-6 pt-2 pl-1 lg:pl-4">
                    <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
                      <div>
                        <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                          Main Hotline <span className="text-red-500">*</span>
                        </label>
                        <PhoneInput
                          country={'in'}
                          value={phone}
                          onChange={(val) => { setPhone(val); setPhoneTouched(true); }}
                          onBlur={() => setPhoneTouched(true)}
                          containerClass="w-full"
                          inputClass="!w-full !h-12 !pl-12 !bg-secondary-50 !border-secondary-200 !rounded-xl !font-bold !text-secondary-900 focus:!bg-white focus:!border-emerald-500 focus:!ring-1 focus:!ring-emerald-500"
                          buttonClass="!border-secondary-200 !rounded-l-xl !bg-secondary-50"
                          dropdownClass="!rounded-xl !shadow-xl"
                        />
                        {phoneTouched && !phone && (
                          <p className="mt-1.5 text-xs font-bold text-red-600">Contact number is required.</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                          Auxiliary Hotline (Optional)
                        </label>
                        <PhoneInput
                          country={'in'} value={alternatePhone} onChange={setAlternatePhone} containerClass="w-full"
                          inputClass="!w-full !h-12 !pl-12 !bg-secondary-50 !border-secondary-200 !rounded-xl !font-bold !text-secondary-900 focus:!bg-white focus:!border-emerald-500 focus:!ring-1 focus:!ring-emerald-500"
                          buttonClass="!border-secondary-200 !rounded-l-xl !bg-secondary-50" dropdownClass="!rounded-xl !shadow-xl"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                        Business Support Email (Optional)
                      </label>
                      <div className="relative">
                        <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                        <input type="email" {...register('email')} className="input-field bg-secondary-50 border-secondary-200 pl-11 focus:bg-white font-bold" placeholder="support@acme.com" />
                      </div>
                    </div>
                 </div>
              </div>

              {/* 3. Geographical Setup */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-amber-400 to-orange-500 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-amber-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <MapPinIcon className="h-6 w-6 text-amber-600" />
                   </div>
                   Shop Location
                 </h2>
                 <div className="pt-2 pl-1 lg:pl-4">
                   <div className="mb-6 bg-amber-50/50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between">
                     <div className="mb-3 sm:mb-0">
                       <p className="font-extrabold text-amber-900 text-sm mb-1">GPS Synchronization</p>
                       <p className="text-xs font-medium text-amber-700 max-w-sm">Tap the detector to lock your precise geographical node to the map grid.</p>
                     </div>
                     <div className="flex flex-wrap gap-2">
                       <button type="button" onClick={handleLocationDetect} disabled={detecting} className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold rounded-xl shadow-sm transition-colors text-sm flex items-center disabled:opacity-60">
                          {detecting ? <Spinner size="xs" /> : <MapPinIcon className="h-4 w-4 mr-2" />} {detecting ? 'Detecting…' : 'Detect Location'}
                       </button>
                       <button type="button" onClick={() => setMapOpen(true)} className="px-4 py-2.5 bg-white border border-amber-300 hover:bg-amber-50 text-amber-800 font-extrabold rounded-xl transition-colors text-sm">
                          Adjust on map
                       </button>
                     </div>
                   </div>
                   {shopPin && (
                     <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm font-semibold text-emerald-800 flex items-start gap-2">
                       <MapPinIcon className="h-4 w-4 mt-0.5 shrink-0" />
                       <span>
                         <span className="block text-[10px] font-black uppercase tracking-widest text-emerald-700">Shop location pinned</span>
                         {shopPin.address || 'Pinned location'}
                       </span>
                     </motion.div>
                   )}
                   <LocationPickerModal
                     open={mapOpen}
                     onClose={() => setMapOpen(false)}
                     onSelect={applyPlace}
                     initialPlace={shopPin}
                     title="Pin Your Shop"
                   />

                   <div className="grid md:grid-cols-2 gap-3 sm:gap-6 bg-secondary-50 border border-secondary-100 rounded-2xl p-4 sm:p-6 shadow-inner">
                      <div className="col-span-1 md:col-span-2">
                        <label className="block text-[10px] font-extrabold text-secondary-500 uppercase tracking-widest mb-2">Street Address <span className="text-red-500">*</span></label>
                        <input type="text" {...register('address.street', { required: 'Street required' })} className={`input-field bg-white ${errors.address?.street ? 'border-red-500' : ''}`} placeholder="Street No and Block" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold text-secondary-500 uppercase tracking-widest mb-2">City <span className="text-red-500">*</span></label>
                        <input type="text" {...register('address.city', { required: 'City required' })} className={`input-field bg-white ${errors.address?.city ? 'border-red-500' : ''}`} placeholder="City Limits" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold text-secondary-500 uppercase tracking-widest mb-2">State / Province <span className="text-red-500">*</span></label>
                        <input type="text" {...register('address.state', { required: 'State required' })} className={`input-field bg-white ${errors.address?.state ? 'border-red-500' : ''}`} placeholder="Regional State" />
                      </div>
                      <div className="col-span-1 md:col-span-2">
                        <label className="block text-[10px] font-extrabold text-secondary-500 uppercase tracking-widest mb-2">Postal Routing Zone (Pincode) <span className="text-red-500">*</span></label>
                        <input type="text" {...register('address.pincode', { required: 'Pincode required', pattern: { value: /^[1-9][0-9]{5}$/, message: 'Valid 6-digit Pincode needed' } })} className={`input-field bg-white font-mono font-bold w-full md:w-1/2 ${errors.address?.pincode ? 'border-red-500' : ''}`} placeholder="000000" />
                        {errors.address?.pincode && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.address?.pincode.message}</p>}
                      </div>
                   </div>
                 </div>
              </div>

              {/* 4. Bureaucratic/Legal Identity */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-primary-500 to-fuchsia-600 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-primary-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <ShieldCheckIcon className="h-6 w-6 text-primary-600" />
                   </div>
                   Bureaucratic Identity
                 </h2>
                 <div className="space-y-4 sm:space-y-6 pt-2 pl-1 lg:pl-4">
                    
                    <div className="bg-primary-50/50 p-4 sm:p-6 rounded-2xl border border-primary-100">
                      <label className="block text-xs font-extrabold text-primary-900 uppercase tracking-widest mb-2">
                        Federal GST Identifier <span className="text-secondary-400 font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <DocumentTextIcon className="absolute left-4 top-3.5 h-5 w-5 text-primary-400" />
                        <input
                          type="text"
                          {...register('gstNumber', {
                            pattern: { value: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, message: 'Requires standard 15-char alphanumeric format' }
                          })}
                          className={`input-field bg-white border-primary-200 focus:border-primary-500 font-mono font-extrabold text-primary-900 pl-12 uppercase ${errors.gstNumber ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                          placeholder="27AAPFU1234F1ZV"
                        />
                      </div>
                      {errors.gstNumber && <p className="mt-2 text-xs font-bold text-red-600 bg-red-50 inline-block px-2 py-1 rounded">{errors.gstNumber.message}</p>}
                    </div>

                    <div className="bg-secondary-50 p-4 sm:p-6 rounded-2xl border border-secondary-100">
                      <label className="block text-xs font-extrabold text-secondary-700 uppercase tracking-widest mb-1.5">
                        Government Documentation Scan <span className="text-red-500">*</span>
                      </label>
                      <p className="text-xs text-secondary-500 mb-5 font-medium">Attach Aadhaar, PAN, or Municipal Shop Registry proof.</p>

                      <div className="flex items-center justify-center w-full">
                        <label className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-2xl cursor-pointer hover:bg-white transition-colors relative overflow-hidden ${governmentIdFile ? 'border-emerald-400 bg-emerald-50/50' : 'border-secondary-300 bg-secondary-50'}`}>
                          {governmentIdPreview && (
                             <img src={governmentIdPreview} alt="Gov ID" className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none blur-sm" />
                          )}
                          <div className="flex flex-col items-center justify-center pt-5 pb-6 relative z-10">
                            <IdentificationIcon className={`h-10 w-10 mb-3 ${governmentIdFile ? 'text-emerald-500 drop-shadow-sm' : 'text-secondary-400'}`} />
                            {governmentIdFile ? (
                              <>
                                <p className="text-sm font-black text-emerald-700 px-4 py-1.5 bg-emerald-100 border border-emerald-200 rounded-lg shadow-sm">{governmentIdFile.name}</p>
                                <p className="text-[10px] font-bold text-emerald-600 mt-2 uppercase tracking-widest">Click to overwrite</p>
                              </>
                            ) : (
                              <>
                                <p className="text-sm font-bold text-secondary-700">Select Identity File</p>
                                <p className="text-[10px] font-bold text-secondary-400 mt-1 uppercase tracking-widest">Any image format or PDF · Max 5 MB</p>
                              </>
                            )}
                          </div>
                          <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => {
                            const file = e.target.files[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) return toast.error('File size must be < 5MB');
                              setGovernmentIdFile(file);
                              if (file.type.startsWith('image')) {
                                const reader = new FileReader();
                                reader.onloadend = () => setGovernmentIdPreview(reader.result);
                                reader.readAsDataURL(file);
                              } else {
                                setGovernmentIdPreview(null);
                              }
                            }
                          }} />
                        </label>
                      </div>

                      <AnimatePresence>
                        {governmentIdPreview && (
                          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="mt-4 relative inline-block p-1 bg-white border border-secondary-200 rounded-xl shadow-md">
                            <img src={governmentIdPreview} alt="Preview" className="w-48 h-32 object-cover rounded-lg" />
                            <button type="button" onClick={() => { setGovernmentIdFile(null); setGovernmentIdPreview(null); }} className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-1.5 shadow-lg border-2 border-white hover:bg-red-600 transition-transform hover:scale-110">
                              <XMarkIcon className="h-4 w-4" />
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      {!governmentIdFile && <p className="mt-3 text-[10px] font-black text-red-500 uppercase tracking-widest">* Identity clearance is mandatory</p>}
                    </div>

                 </div>
              </div>

              {/* 5. Operating Routine */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-teal-400 to-cyan-500 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-teal-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <ClockIcon className="h-6 w-6 text-teal-600" />
                   </div>
                   Operating Routine
                 </h2>
                 <div className="pt-2 pl-1 lg:pl-4">
                   <div className="bg-secondary-50 border border-secondary-100 rounded-2xl p-4 md:p-6 shadow-inner space-y-3">
                     {Object.entries(businessHours).map(([day, hours]) => (
                       <div key={day} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-all ${hours.closed ? 'bg-white/50 border-secondary-200 opacity-60' : 'bg-white border-teal-100 shadow-sm'}`}>
                         <div className="flex items-center justify-between sm:w-36">
                           <span className={`font-extrabold capitalize text-sm ${hours.closed ? 'text-secondary-500' : 'text-secondary-900'}`}>{day}</span>
                         </div>
                         <label className="relative inline-flex items-center cursor-pointer shrink-0">
                           <input type="checkbox" checked={!hours.closed} onChange={(e) => handleHoursChange(day, 'closed', !e.target.checked)} className="sr-only peer" />
                           <div className="w-12 h-6 bg-secondary-200 rounded-full peer peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6 border border-secondary-300 peer-checked:border-teal-600 shadow-inner"></div>
                           <span className={`ml-3 text-xs font-bold uppercase tracking-widest w-16 ${hours.closed ? 'text-red-500' : 'text-teal-600'}`}>{hours.closed ? 'Closed' : 'Active'}</span>
                         </label>
                         {!hours.closed && (
                           <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 flex-1 bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                             <input type="time" value={hours.open} onChange={(e) => handleHoursChange(day, 'open', e.target.value)} className="bg-transparent font-bold text-secondary-900 outline-none w-24 cursor-pointer" />
                             <span className="text-[10px] font-black text-secondary-400 uppercase">to</span>
                             <input type="time" value={hours.close} onChange={(e) => handleHoursChange(day, 'close', e.target.value)} className="bg-transparent font-bold text-secondary-900 outline-none w-24 cursor-pointer" />
                           </motion.div>
                         )}
                       </div>
                     ))}
                   </div>
                 </div>
              </div>

              {/* 5.5. Delivery Configuration */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-emerald-400 to-green-500 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-emerald-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <TruckIcon className="h-6 w-6 text-emerald-600" />
                   </div>
                   Delivery Configuration
                 </h2>
                 <div className="pt-2 pl-1 lg:pl-4 space-y-4 sm:space-y-6">
                   {/* Delivery Toggle */}
                   <div className="flex items-center justify-between bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl px-6 py-4 shadow-inner">
                     <div>
                       <p className="font-extrabold text-emerald-900 text-sm flex items-center">
                         <TruckIcon className="h-5 w-5 mr-2 text-emerald-500" />
                         Delivery Service Availability
                       </p>
                       <p className="text-xs font-medium text-emerald-600/80 mt-1">Does your establishment fulfill localized product dispatches?</p>
                     </div>
                     <label className="relative inline-flex items-center cursor-pointer ml-4">
                       <input type="checkbox" {...register('isDeliveryAvailable')} className="sr-only peer" />
                       <div className="w-14 h-7 bg-emerald-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all shadow-inner border border-emerald-300 peer-checked:border-emerald-700"></div>
                     </label>
                   </div>

                   {watch('isDeliveryAvailable') && (
                     <motion.div
                       initial={{ opacity: 0, height: 0 }}
                       animate={{ opacity: 1, height: 'auto' }}
                       className="bg-secondary-50 border border-secondary-100 rounded-2xl p-4 sm:p-6 shadow-inner"
                     >
                       <div className="grid md:grid-cols-3 gap-3 sm:gap-6">
                         <div>
                           <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                             Delivery Area Radius (km) <span className="text-red-500">*</span>
                           </label>
                           <input
                             type="number"
                             step="0.5"
                             {...register('deliveryRadius', {
                               min: { value: 1, message: 'Radius must be at least 1 km' },
                               max: { value: 25, message: 'Radius cannot exceed 25 km' },
                             })}
                             defaultValue={5}
                             className={`input-field bg-white font-bold ${errors.deliveryRadius ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                             placeholder="e.g. 10"
                           />
                           {errors.deliveryRadius && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.deliveryRadius.message}</p>}
                           <p className="mt-1.5 text-xs text-secondary-500">Customers farther than this from your shop can only choose pickup.</p>
                         </div>
                         <div>
                           <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                             Delivery Charge (₹)
                           </label>
                           <input
                             type="number"
                             {...register('deliveryCharge', {
                               min: { value: 0, message: 'Charge cannot be negative' },
                             })}
                             defaultValue={0}
                             className={`input-field bg-white font-bold ${errors.deliveryCharge ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                             placeholder="e.g. 30"
                           />
                           {errors.deliveryCharge && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.deliveryCharge.message}</p>}
                         </div>
                         <div>
                           <label className="block text-xs font-extrabold text-secondary-500 uppercase tracking-widest mb-2">
                             Minimum Order Amount (₹)
                           </label>
                           <input
                             type="number"
                             {...register('minOrderAmount', {
                               min: { value: 0, message: 'Amount cannot be negative' },
                             })}
                             defaultValue={0}
                             className={`input-field bg-white font-bold ${errors.minOrderAmount ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                             placeholder="e.g. 200"
                           />
                           {errors.minOrderAmount && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.minOrderAmount.message}</p>}
                         </div>
                       </div>
                     </motion.div>
                   )}
                 </div>
              </div>

              {/* 6. Visual Merchandising */}
              <div className="relative pl-6">
                 <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-rose-400 to-pink-500 rounded-full"></div>
                 <h2 className="text-2xl font-extrabold text-secondary-900 mb-6 flex items-center">
                   <div className="bg-rose-100 p-2.5 rounded-xl mr-4 shadow-inner">
                     <PhotoIcon className="h-6 w-6 text-rose-600" />
                   </div>
                   Visual Merchandising
                 </h2>
                 <div className="pt-2 pl-1 lg:pl-4">
                   <div className="bg-secondary-50 p-4 sm:p-6 rounded-2xl border border-secondary-100">
                     <label className="block text-xs font-extrabold text-secondary-700 uppercase tracking-widest mb-1.5">
                       Storefront Assets (Max 5)
                     </label>
                     <p className="text-xs text-secondary-500 mb-3 font-medium">Clear, bright photos of your exterior and interior boost customer trust significantly.</p>

                     {/* Upload guidelines */}
                     <div className="flex flex-wrap gap-2 mb-5">
                       {[
                         { label: 'Recommended', value: '1280 × 720 or wider', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                         { label: 'Formats', value: 'JPG, JPEG, PNG, WEBP, HEIC, AVIF, GIF, BMP, SVG…', color: 'bg-primary-50 text-primary-700 border-primary-200' },
                         { label: 'Max size', value: '5 MB / image', color: 'bg-secondary-50 text-secondary-600 border-secondary-200' },
                       ].map((spec) => (
                         <span key={spec.label} className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border ${spec.color}`}>
                           <span className="opacity-60">{spec.label}:</span>
                           <span>{spec.value}</span>
                         </span>
                       ))}
                     </div>

                     <div className="flex items-center justify-center w-full mb-6">
                       <label className="flex flex-col items-center justify-center w-full h-44 border-2 border-dashed border-rose-300 bg-white rounded-2xl cursor-pointer hover:border-rose-500 hover:bg-rose-50 transition-colors shadow-sm relative overflow-hidden group">
                         <div className="flex flex-col items-center justify-center pt-5 pb-6 relative z-10 group-hover:-translate-y-1 transition-transform">
                           <div className="p-4 bg-rose-100 rounded-full mb-3 shadow-inner group-hover:bg-rose-200 transition-colors">
                             <PhotoIcon className="h-8 w-8 text-rose-600" />
                           </div>
                           <p className="text-sm font-black text-secondary-800">Add Shop Photos</p>
                           <p className="text-[10px] font-semibold text-secondary-400 mt-1">Any image format · 5 MB max each</p>
                         </div>
                         <input type="file" multiple accept="image/*" onChange={handleImageChange} className="hidden" />
                       </label>
                     </div>

                     {/* Previews */}
                     {imagePreviews.length > 0 && (
                       <div>
                         <p className="text-[11px] text-secondary-500 font-semibold mb-3 uppercase tracking-wide">
                           {imagePreviews.length} / 5 photos — preview shown in slider ratio (4:3)
                         </p>
                         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                           <AnimatePresence>
                             {imagePreviews.map((preview, index) => (
                               <motion.div
                                 key={preview}
                                 initial={{ opacity: 0, scale: 0.9 }}
                                 animate={{ opacity: 1, scale: 1 }}
                                 exit={{ opacity: 0, scale: 0.9 }}
                                 className="relative group bg-secondary-900 rounded-xl shadow-sm hover:shadow-md transition-all overflow-hidden border border-secondary-200"
                               >
                                 {/* 4:3 aspect ratio container — matches the shop slider */}
                                 <SmartImage
                                   src={preview}
                                   alt={`Shop photo ${index + 1}`}
                                   fallback={PLACEHOLDERS.shop}
                                   background="bg-secondary-900"
                                   className="aspect-[4/3] w-full"
                                 />
                                 {index === 0 && (
                                   <span className="absolute top-2 left-2 bg-primary-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg shadow">
                                     Cover
                                   </span>
                                 )}
                                 <button
                                   type="button"
                                   onClick={() => removeImage(index)}
                                   className="absolute top-2 right-2 bg-black/60 backdrop-blur text-white rounded-full p-1.5 shadow hover:bg-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                 >
                                   <XMarkIcon className="h-3.5 w-3.5" />
                                 </button>
                                 <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent px-3 py-2">
                                   <span className="text-white text-[11px] font-semibold">Photo {index + 1}</span>
                                 </div>
                               </motion.div>
                             ))}
                           </AnimatePresence>
                         </div>
                       </div>
                     )}
                   </div>
                 </div>
              </div>

              {/* Submit Dock */}
              <div className="pt-8 border-t border-secondary-200 flex flex-col sm:flex-row items-center justify-end space-y-4 sm:space-y-0 sm:space-x-4">
                <button type="button" onClick={() => navigate(-1)} className="w-full sm:w-auto px-8 py-4 bg-white border-2 border-secondary-200 text-secondary-600 font-extrabold rounded-2xl hover:bg-secondary-50 transition-colors shadow-sm text-sm">
                  Abandon Registry
                </button>
                <button type="submit" disabled={loading || !shopPin} className="w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-extrabold rounded-2xl hover:shadow-xl hover:shadow-primary-500/30 hover:-translate-y-0.5 transition-all text-sm disabled:opacity-50 disabled:cursor-not-allowed border border-primary-500">
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <Spinner size="sm" className="mr-3" />
                      Executing Protocol...
                    </div>
                  ) : (
                    'Finalize Registration Dossier'
                  )}
                </button>
              </div>

            </form>
          </motion.div>
          
        </div>
      </div>
    </div>
  );
};

export default CreateShop;