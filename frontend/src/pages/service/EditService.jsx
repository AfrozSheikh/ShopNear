import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import { servicesApi } from '../../api/services';
import SmartImage from '../../components/ui/SmartImage';
import { PLACEHOLDERS } from '../../utils/imageUrl';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import ServiceItemsEditor, {
  validateServiceItems, serializeServiceItems, toEditableItems,
} from '../../components/service/ServiceItemsEditor';
import BookingClosedDatesEditor, {
  serializeClosedDates, toEditableClosedDates,
} from '../../components/service/BookingClosedDatesEditor';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_IMAGE_BYTES = 12 * 1024 * 1024;

const DEFAULT_HOURS = DAYS.reduce((acc, day) => {
  acc[day] = { open: '09:00', close: '18:00', closed: day === 'sunday' };
  return acc;
}, {});

const EditServiceSkeleton = () => (
  <SkeletonScreen label="Loading service">
    <div className="p-4 sm:p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-5 space-y-2 sm:mb-8">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3.5 w-56" />
      </div>
      <div className="space-y-4 sm:space-y-6">
        {[3, 2, 1, 2].map((fields, i) => (
          <div key={i} className="space-y-4 rounded-2xl border border-secondary-100 bg-white p-4 sm:p-6">
            <Skeleton className="h-4 w-32" />
            {i === 0 && (
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton rounded="rounded-xl" className="h-20 w-full" />
              </div>
            )}
            <div className={fields > 1 ? 'grid grid-cols-2 gap-4' : ''}>
              {Array.from({ length: Math.min(fields, 2) }).map((__, f) => (
                <div key={f} className="space-y-1.5">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton rounded="rounded-xl" className="h-11 w-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="flex gap-4">
          <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
          <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

const EditService = () => {
  const { shopId, serviceId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [newImages, setNewImages] = useState([]); // [{ id, file, preview }]
  const newImagesRef = useRef(newImages);
  newImagesRef.current = newImages;
  const [existingImageCount, setExistingImageCount] = useState(0);
  const [phone, setPhone] = useState('');
  const [phoneDialCode, setPhoneDialCode] = useState('91');
  const [phoneError, setPhoneError] = useState('');
  const [availabilityHours, setAvailabilityHours] = useState(DEFAULT_HOURS);
  const [serviceItems, setServiceItems] = useState([]);
  const [closedDates, setClosedDates] = useState([]);
  const hasMenu = serviceItems.length > 0;

  const { register, handleSubmit, watch, reset, getValues, formState: { errors } } = useForm();

  useEffect(() => {
    const initData = async () => {
      try {
        setFetchLoading(true);
        const [catRes, svcRes] = await Promise.all([
          servicesApi.getCategories(),
          servicesApi.getService(serviceId)
        ]);
        const s = svcRes.data.service;

        // Keep the service's current category selectable even if an admin has
        // since deactivated it, so saving never silently changes it.
        const active = catRes.data.categories || [];
        const current = s.category && !active.some((c) => c.slug === s.category)
          ? [{ slug: s.category, name: s.categoryDetails?.name || s.category }]
          : [];
        setCategories([...current, ...active]);

        setExistingImageCount(s.images?.length || 0);
        setServiceItems(toEditableItems(s.items));
        setClosedDates(toEditableClosedDates(s.bookingClosedDates));
        setPhone(s.contactNumber || '');
        setAvailabilityHours(
          DAYS.reduce((acc, day) => {
            const h = s.availabilityHours?.[day];
            acc[day] = {
              open: h?.open || DEFAULT_HOURS[day].open,
              close: h?.close || DEFAULT_HOURS[day].close,
              closed: typeof h?.closed === 'boolean' ? h.closed : DEFAULT_HOURS[day].closed,
            };
            return acc;
          }, {})
        );
        reset({
          name: s.name,
          description: s.description || '',
          category: s.category,
          durationMinutes: s.durationMinutes,
          basePrice: s.basePrice,
          discountPrice: s.discountPrice ?? '',
          serviceType: s.serviceType,
          isActive: s.isActive,
          email: s.email || '',
          address: {
            street: s.address?.street || '',
            city: s.address?.city || '',
            state: s.address?.state || '',
            pincode: s.address?.pincode || '',
          },
        });
      } catch {
        toast.error('Failed to load service details');
        navigate(-1);
      } finally {
        setFetchLoading(false);
      }
    };
    initData();
  }, [serviceId]);

  // Revoke preview URLs when leaving the page.
  useEffect(() => () => newImagesRef.current.forEach((img) => URL.revokeObjectURL(img.preview)), []);

  const validatePhone = (value, dialCode = phoneDialCode) => {
    const digits = (value || '').replace(/\D/g, '');
    const national = dialCode && digits.startsWith(dialCode) ? digits.slice(dialCode.length) : digits;
    if (!national) return ''; // optional
    if (national.length < 10) return 'Enter a complete phone number (at least 10 digits)';
    if (digits.length > 15) return 'Phone number is too long';
    return '';
  };

  const handleHoursChange = (day, field, value) => {
    setAvailabilityHours((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length + newImages.length > MAX_IMAGES) {
      toast.error(`Maximum ${MAX_IMAGES} images allowed`);
      return;
    }
    let total = newImages.reduce((sum, img) => sum + img.file.size, 0);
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
    if (added.length) setNewImages((prev) => [...prev, ...added]);
  };

  const removeImage = (id) => {
    setNewImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((img) => img.id !== id);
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
      // With a menu, duration and price are derived from its options.
      const skip = new Set(['address', 'discountPrice', 'email', ...(hasMenu ? ['durationMinutes', 'basePrice'] : [])]);
      Object.keys(data).forEach((key) => {
        if (!skip.has(key) && data[key] !== '') formData.append(key, data[key]);
      });
      // Always sent, even when empty: an empty value clears it on the server.
      if (!hasMenu) formData.append('discountPrice', data.discountPrice ?? '');
      formData.append('items', hasMenu ? serializeServiceItems(serviceItems) : '');
      formData.append('bookingClosedDates', serializeClosedDates(closedDates));
      formData.append('email', (data.email || '').trim());
      const cleanPhone = phone.replace(/\D/g, '');
      formData.append('contactNumber', cleanPhone.length > phoneDialCode.length ? cleanPhone : '');

      const addr = data.address || {};
      ['street', 'city', 'state', 'pincode'].forEach((k) => {
        formData.append(`address[${k}]`, (addr[k] || '').trim());
      });

      DAYS.forEach((day) => {
        formData.append(`availabilityHours[${day}][open]`, availabilityHours[day].open);
        formData.append(`availabilityHours[${day}][close]`, availabilityHours[day].close);
        formData.append(`availabilityHours[${day}][closed]`, availabilityHours[day].closed);
      });

      newImages.forEach((img) => formData.append('images', img.file));
      await servicesApi.updateService(serviceId, formData);
      toast.success('Service updated!');
      navigate(shopId ? `/dashboard/shop/${shopId}/services` : '/dashboard/my-services');
    } catch {
      // error toast handled by axios interceptor
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return <EditServiceSkeleton />;

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-5 sm:mb-8">
        <h1 className="text-2xl font-bold text-secondary-900">Edit Service</h1>
        <p className="text-secondary-500 text-sm mt-1">Update the details of your service</p>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 sm:space-y-6"
      >
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-5">
          <h2 className="font-semibold text-secondary-800">Service Details</h2>
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Service Name *</label>
            <input
              {...register('name', {
                required: 'Required',
                minLength: { value: 3, message: 'At least 3 characters' },
                maxLength: { value: 100, message: 'At most 100 characters' },
              })}
              maxLength={100}
              className={`input-field ${errors.name ? 'border-red-500' : ''}`}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Description</label>
            <textarea
              {...register('description', { maxLength: { value: 500, message: 'At most 500 characters' } })}
              rows="3"
              maxLength={500}
              className="input-field"
            />
            <p className="mt-1 text-right text-xs text-secondary-400">{(watch('description') || '').length}/500</p>
          </div>
          <div className={`grid gap-4 ${hasMenu ? '' : 'grid-cols-2'}`}>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Category *</label>
              <select {...register('category', { required: 'Required' })} className={`input-field ${errors.category ? 'border-red-500' : ''}`}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>
            {!hasMenu && <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Duration (minutes) *</label>
              <input
                type="number"
                {...register('durationMinutes', {
                  required: hasMenu ? false : 'Required',
                  min: { value: 5, message: 'Min 5 minutes' },
                  max: { value: 480, message: 'Max 480 minutes' },
                })}
                className={`input-field ${errors.durationMinutes ? 'border-red-500' : ''}`}
                min="5"
                max="480"
              />
              {errors.durationMinutes && <p className="text-red-500 text-xs mt-1">{errors.durationMinutes.message}</p>}
            </div>}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="font-semibold text-secondary-800">Multiple Services</h2>
            <p className="text-xs text-secondary-500 mt-1">
              Optional — offer several related services in this listing. Customers can pick one or more and book them together.
            </p>
          </div>
          <ServiceItemsEditor items={serviceItems} onChange={setServiceItems} />
        </div>

        {!hasMenu && <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">Pricing</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Base Price (₹) *</label>
              <input type="number" {...register('basePrice', { required: hasMenu ? false : 'Required', min: 0 })} className="input-field" min="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Discount Price (₹)</label>
              <input
                type="number"
                {...register('discountPrice', {
                  min: { value: 0, message: 'Cannot be negative' },
                  validate: (v) => {
                    if (v === '' || v === undefined || v === null) return true;
                    const base = Number(getValues('basePrice'));
                    return Number.isNaN(base) || Number(v) < base || 'Must be less than the base price';
                  },
                })}
                className={`input-field ${errors.discountPrice ? 'border-red-500' : ''}`}
                placeholder="Leave blank if no discount"
                min="0"
              />
              {errors.discountPrice && <p className="text-red-500 text-xs mt-1">{errors.discountPrice.message}</p>}
            </div>
          </div>
        </div>}

        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">Service Type</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: 'visit_shop', label: 'Visit Shop' },
              { value: 'home_service', label: 'Home Service' },
              { value: 'both', label: 'Both' },
            ].map((t) => {
              const selected = watch('serviceType') === t.value;
              return (
                <label key={t.value} className={`cursor-pointer rounded-xl border-2 p-3 text-center transition-all ${selected ? 'border-primary-500 bg-primary-50' : 'border-secondary-200'}`}>
                  <input type="radio" value={t.value} {...register('serviceType')} className="sr-only" />
                  <div className="text-sm font-medium">{t.label}</div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Contact */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">Contact Information</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Contact Number</label>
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
                inputClass="!w-full !h-11 !pl-12 !rounded-xl"
                buttonClass="!rounded-l-xl"
              />
              {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Email</label>
              <input
                type="email"
                {...register('email', {
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
                })}
                className={`input-field ${errors.email ? 'border-red-500' : ''}`}
                placeholder="you@example.com"
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">Service Address</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Street Address</label>
              <input {...register('address.street')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">City</label>
              <input {...register('address.city')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">State</label>
              <input {...register('address.state')} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Pincode</label>
              <input
                {...register('address.pincode', {
                  pattern: { value: /^[1-9][0-9]{5}$/, message: 'Enter a valid 6-digit pincode' },
                })}
                maxLength={6}
                className={`input-field font-mono ${errors.address?.pincode ? 'border-red-500' : ''}`}
              />
              {errors.address?.pincode && <p className="text-red-500 text-xs mt-1">{errors.address.pincode.message}</p>}
            </div>
          </div>
        </div>

        {/* Availability hours */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-3">
          <h2 className="font-semibold text-secondary-800">Availability Hours</h2>
          {DAYS.map((day) => {
            const hours = availabilityHours[day];
            return (
              <div key={day} className="flex flex-wrap items-center gap-3">
                <span className={`capitalize text-sm font-medium w-24 ${hours.closed ? 'text-secondary-400' : 'text-secondary-800'}`}>{day}</span>
                <label className="inline-flex items-center gap-2 text-xs text-secondary-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!hours.closed}
                    onChange={(e) => handleHoursChange(day, 'closed', !e.target.checked)}
                  />
                  {hours.closed ? 'Closed' : 'Open'}
                </label>
                {!hours.closed && (
                  <div className="flex items-center gap-2">
                    <input type="time" value={hours.open} onChange={(e) => handleHoursChange(day, 'open', e.target.value)} className="input-field !py-1.5 !w-auto" />
                    <span className="text-xs text-secondary-400">to</span>
                    <input type="time" value={hours.close} onChange={(e) => handleHoursChange(day, 'close', e.target.value)} className="input-field !py-1.5 !w-auto" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Days with bookings closed */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6 space-y-3">
          <div>
            <h2 className="font-semibold text-secondary-800">Close Bookings on Specific Days</h2>
            <p className="text-xs text-secondary-500 mt-1">
              You stay open as usual, but customers can&apos;t book this service on these days.
            </p>
          </div>
          <BookingClosedDatesEditor dates={closedDates} onChange={setClosedDates} />
        </div>

        {/* New Images */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-4 sm:p-6">
          <h2 className="font-semibold text-secondary-800 mb-1">Update Images <span className="text-secondary-400 font-normal text-sm">(replaces existing)</span></h2>
          <p className="text-xs text-secondary-500 mb-4">
            {existingImageCount > 0
              ? `This service has ${existingImageCount} image${existingImageCount > 1 ? 's' : ''}. Adding new ones replaces all of them.`
              : 'This service has no images yet.'}
          </p>
          <div className="flex flex-wrap gap-3">
            {newImages.map((img) => (
              <div key={img.id} className="relative w-24 h-24 rounded-xl overflow-hidden border">
                <SmartImage src={img.preview} alt="" fallback={PLACEHOLDERS.service} backdrop={false} className="absolute inset-0" />
                <button type="button" onClick={() => removeImage(img.id)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5">
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
            {newImages.length < MAX_IMAGES && (
              <label className="w-24 h-24 rounded-xl border-2 border-dashed border-secondary-300 flex flex-col items-center justify-center cursor-pointer">
                <PhotoIcon className="h-6 w-6 text-secondary-400" />
                <span className="text-xs text-secondary-400 mt-1">Add</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={handleImageChange} />
              </label>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5">
          <div>
            <p className="font-medium text-secondary-800">Active</p>
            <p className="text-xs text-secondary-500">Visible to customers once approved by admin</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" {...register('isActive')} className="sr-only peer" />
            <div className="w-11 h-6 bg-secondary-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
          </label>
        </div>

        <div className="flex gap-4">
          <button type="button" onClick={() => navigate(-1)} className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium">Cancel</button>
          <button type="submit" disabled={loading} className="flex-1 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 font-medium disabled:opacity-60">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </motion.form>
    </div>
  );
};

export default EditService;
