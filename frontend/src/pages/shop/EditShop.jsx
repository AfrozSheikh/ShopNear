import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  DocumentTextIcon,
  PhotoIcon,
  XMarkIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  ShieldCheckIcon,
  TruckIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import SmartImage from '../../components/ui/SmartImage';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import { BUSINESS_CATEGORIES, SHOP_STATUS } from '../../utils/constants';
import { useAddressPin } from '../../hooks/useAddressPin';
import LocationPickerModal from '../../components/location/LocationPickerModal';
import { useAuth } from '../../context/AuthContext';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen, FormSkeleton } from '../../components/ui/Skeleton';
import { Spinner } from '../../components/ui/Loader';

const EditShopSkeleton = () => (
  <SkeletonScreen label="Loading shop">
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <div className="rounded-[2rem] border border-secondary-100 bg-white/90 p-4 shadow-xl sm:p-10">
            <div className="mb-10 flex flex-col items-center gap-3 text-center">
              <Skeleton rounded="rounded-2xl" className="mb-1 h-24 w-24" />
              <Skeleton className="h-9 w-48" />
              <Skeleton className="h-4 w-80 max-w-full" />
              <Skeleton rounded="rounded-full" className="mt-3 h-7 w-28" />
            </div>
            <div className="space-y-5 sm:space-y-8">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-6">
                  <Skeleton className="h-6 w-48" />
                  <FormSkeleton sections={1} fields={i === 2 ? 4 : 2} columns={2} />
                </div>
              ))}
              <div className="flex gap-4 pt-4">
                <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
                <Skeleton rounded="rounded-xl" className="h-12 flex-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

const EditShop = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [shop, setShop] = useState(null);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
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
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm();

  // A new pin for the shop, only sent when the owner detects or re-pins it;
  // either way the address fields below are filled from it.
  const { pin: newPin, detecting, detect, applyPlace } = useAddressPin({
    fillField: (name, value) => setValue(`address.${name}`, value, { shouldValidate: true, shouldDirty: true }),
  });
  const useNewLocation = Boolean(newPin);

  useEffect(() => {
    fetchShopDetails();
  }, [id]);

  const fetchShopDetails = async () => {
    try {
      setLoading(true);
      const response = await shopsApi.getShopById(id);
      const shopData = response.data.shop;
      
      // Check ownership - owner may be a populated object or a raw ID string
      const ownerId = typeof shopData.owner === 'object' ? shopData.owner._id : shopData.owner;
      if (String(ownerId) !== String(user?._id) && user?.role !== 'admin') {
        toast.error('You do not have permission to edit this shop');
        navigate('/dashboard/my-shops');
        return;
      }

      setShop(shopData);
      
      // Set form values
      reset({
        name: shopData.name,
        description: shopData.description || '',
        businessCategory: shopData.businessCategory,
        email: shopData.email || '',
        address: {
          street: shopData.address?.street || '',
          city: shopData.address?.city || '',
          state: shopData.address?.state || '',
          pincode: shopData.address?.pincode || '',
        },
        gstNumber: shopData.gstNumber,
        isDeliveryAvailable: shopData.isDeliveryAvailable || false,
        deliveryRadius: shopData.deliveryRadius || 5,
        deliveryCharge: shopData.deliveryCharge || 0,
        minOrderAmount: shopData.minOrderAmount || 0,
      });

      // Set phone numbers
      setPhone(shopData.contactNumber);
      if (shopData.alternateNumber) {
        setAlternatePhone(shopData.alternateNumber);
      }

      // Set existing images
      if (shopData.images) {
        setExistingImages(shopData.images);
      }

      // Set business hours
      if (shopData.businessHours) {
        const loadedHours = {};
        const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        dayNames.forEach(day => {
          if (shopData.businessHours[day]) {
            loadedHours[day] = {
              open: shopData.businessHours[day].open || '09:00',
              close: shopData.businessHours[day].close || '21:00',
              closed: shopData.businessHours[day].closed || false,
            };
          } else {
            loadedHours[day] = { open: '09:00', close: '21:00', closed: day === 'sunday' };
          }
        });
        setBusinessHours(loadedHours);
      }

    } catch (error) {
      toast.error('Failed to load shop details');
      navigate('/dashboard/my-shops');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length + existingImages.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }

    setImages([...images, ...files]);

    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeExistingImage = (index) => {
    setExistingImages(existingImages.filter((_, i) => i !== index));
  };

  const removeNewImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleLocationDetect = () => {
    detect();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case SHOP_STATUS.APPROVED:
        return <span className="badge-success">Approved</span>;
      case SHOP_STATUS.PENDING:
        return <span className="badge-warning">Pending Verification</span>;
      case SHOP_STATUS.REJECTED:
        return <span className="badge-danger">Rejected</span>;
      case SHOP_STATUS.SUSPENDED:
        return <span className="badge-danger">Suspended</span>;
      default:
        return null;
    }
  };

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);

      const formData = new FormData();
      
      // Append form fields
      Object.keys(data).forEach(key => {
        if (key === 'address') {
          Object.keys(data.address).forEach(addressKey => {
            formData.append(`address[${addressKey}]`, data.address[addressKey]);
          });
        } else if (key === 'gstNumber' && !data[key]) {
          // skip — optional field, don't send empty string
        } else {
          formData.append(key, data[key]);
        }
      });

      // Append location if using new location
      if (newPin) {
        formData.append('location[lat]', newPin.lat);
        formData.append('location[lng]', newPin.lng);
      }

      // Append phone numbers
      formData.append('contactNumber', phone);
      if (alternatePhone) {
        formData.append('alternateNumber', alternatePhone);
      }

      // Append existing image IDs to keep
      existingImages.forEach((img, index) => {
        formData.append(`existingImages[${index}]`, img._id);
      });

      // Append new images
      images.forEach(image => {
        formData.append('images', image);
      });

      // Append business hours
      Object.keys(businessHours).forEach(day => {
        formData.append(`businessHours[${day}][open]`, businessHours[day].open);
        formData.append(`businessHours[${day}][close]`, businessHours[day].close);
        formData.append(`businessHours[${day}][closed]`, businessHours[day].closed);
      });

      await shopsApi.updateShop(id, formData);
      
      toast.success('Shop updated successfully!');
      navigate(`/dashboard/shop/${id}/details`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update shop');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <EditShopSkeleton />;

  if (!shop) return null;

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/90 backdrop-blur-2xl p-4 sm:p-6 sm:p-10 rounded-[2rem] shadow-xl border border-secondary-100 relative overflow-hidden"
          >
            {/* Decorative Background Blob */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-primary-100/50 rounded-full blur-3xl -z-10"></div>
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-primary-100/50 rounded-full blur-3xl -z-10"></div>

            {/* Header */}
            <div className="text-center mb-10">
              <div className="relative inline-block mb-4 group">
                <div className="absolute inset-0 bg-primary-200 rounded-2xl rotate-6 transition-transform group-hover:rotate-12"></div>
                <div className="bg-gradient-to-br from-white to-primary-50 w-24 h-24 rounded-2xl flex items-center justify-center relative shadow-sm border border-primary-100">
                  <BuildingStorefrontIcon className="h-12 w-12 text-primary-600" />
                </div>
              </div>
              <h1 className="text-4xl font-extrabold text-secondary-900 mb-3 tracking-tight">Edit Shop</h1>
              <p className="text-secondary-500 text-lg max-w-xl mx-auto mb-6">
                Update your shop information and keep your customers informed.
              </p>
              
              {/* Status Badge */}
              <div className="flex justify-center flex-col items-center gap-3">
                {getStatusBadge(shop.status)}
                {shop.statusReason && (
                  <p className="text-sm font-medium text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-100 inline-block">
                    <span className="font-bold mr-1">Reason:</span> {shop.statusReason}
                  </p>
                )}
                {shop.businessType && (
                  <div className="flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold uppercase tracking-widest
                    bg-secondary-50 border-secondary-200 text-secondary-600">
                    {shop.businessType === 'retail_store' ? '🛍 Retail Store' : shop.businessType === 'service_center' ? '🔧 Service Center' : '🏪 Hybrid'}
                    <span className="font-normal normal-case tracking-normal text-secondary-400 ml-1">— cannot be changed</span>
                  </div>
                )}
              </div>
            </div>

            {/* Verification Info */}
            {shop.verifiedBy && (
              <div className="mb-6 p-4 bg-green-50 rounded-lg flex items-start space-x-3">
                <CheckCircleIcon className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <p className="text-sm text-green-800">
                    Verified on {new Date(shop.verifiedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 sm:space-y-8">
              {/* Basic Information */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-primary-100 p-2 rounded-xl mr-3">
                    <InformationCircleIcon className="h-5 w-5 text-primary-700" />
                  </div>
                  Basic Information
                </h2>
                
                {/* Shop Name */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Shop Name *
                  </label>
                  <input
                    type="text"
                    {...register('name', {
                      required: 'Shop name is required',
                      minLength: {
                        value: 3,
                        message: 'Shop name must be at least 3 characters',
                      },
                    })}
                    className={`input-field ${errors.name ? 'border-red-500' : ''}`}
                    placeholder="Enter your shop name"
                  />
                  {errors.name && (
                    <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                  )}
                </div>

                {/* Description */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Description
                  </label>
                  <textarea
                    {...register('description')}
                    rows="4"
                    className="input-field"
                    placeholder="Describe your shop, products, and services..."
                  ></textarea>
                </div>

                {/* Business Category */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Business Category *
                  </label>
                  <select
                    {...register('businessCategory', {
                      required: 'Please select a category',
                    })}
                    className={`input-field ${errors.businessCategory ? 'border-red-500' : ''}`}
                  >
                    <option value="">Select a category</option>
                    {BUSINESS_CATEGORIES.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  {errors.businessCategory && (
                    <p className="mt-1 text-sm text-red-600">{errors.businessCategory.message}</p>
                  )}
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-emerald-100 p-2 rounded-xl mr-3">
                    <PhoneIcon className="h-5 w-5 text-emerald-700" />
                  </div>
                  Contact Information
                </h2>

                {/* Phone Number */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Phone Number *
                  </label>
                  <PhoneInput
                    country={'in'}
                    value={phone}
                    onChange={setPhone}
                    inputProps={{
                      required: true,
                    }}
                    containerClass="w-full"
                    inputClass="!w-full !h-12 !pl-12 !border-secondary-300 !rounded-lg focus:!border-primary-500 focus:!ring-1 focus:!ring-primary-500"
                    buttonClass="!border-secondary-300 !rounded-l-lg"
                    dropdownClass="!rounded-lg"
                  />
                  {!phone && (
                    <p className="mt-1 text-sm text-red-600">Phone number is required</p>
                  )}
                </div>

                {/* Alternate Phone */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Alternate Phone (Optional)
                  </label>
                  <PhoneInput
                    country={'in'}
                    value={alternatePhone}
                    onChange={setAlternatePhone}
                    containerClass="w-full"
                    inputClass="!w-full !h-12 !pl-12 !border-secondary-300 !rounded-lg focus:!border-primary-500 focus:!ring-1 focus:!ring-primary-500"
                    buttonClass="!border-secondary-300 !rounded-l-lg"
                    dropdownClass="!rounded-lg"
                  />
                </div>

                {/* Email */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Email Address (Optional)
                  </label>
                  <div className="relative">
                    <EnvelopeIcon className="absolute left-3 top-3 h-5 w-5 text-secondary-400" />
                    <input
                      type="email"
                      {...register('email')}
                      className="input-field pl-10"
                      placeholder="Enter email address"
                    />
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-amber-100 p-2 rounded-xl mr-3">
                    <MapPinIcon className="h-5 w-5 text-amber-700" />
                  </div>
                  Shop Location
                </h2>

                {/* Current Location Display */}
                {!useNewLocation && shop.location && (
                  <div className="mb-4 p-4 bg-secondary-50 rounded-lg">
                    <p className="text-sm font-medium mb-2">Current Location:</p>
                    <p className="text-sm text-secondary-600">
                      {[shop.address?.street, shop.address?.city, shop.address?.state, shop.address?.pincode]
                        .filter(Boolean)
                        .join(', ') || 'Pinned on the map'}
                    </p>
                  </div>
                )}

                {/* Location Detection */}
                <div className="mb-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button
                      type="button"
                      onClick={handleLocationDetect}
                      disabled={detecting}
                      className="flex items-center space-x-2 text-primary-600 hover:text-primary-700 disabled:opacity-60"
                    >
                      {detecting ? <Spinner size="xs" /> : <MapPinIcon className="h-5 w-5" />}
                      <span>{detecting ? 'Detecting…' : 'Detect Current Location'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapOpen(true)}
                      className="text-sm font-semibold text-primary-600 hover:text-primary-700"
                    >
                      Pick on map
                    </button>
                  </div>
                  {newPin && (
                    <p className="mt-2 text-sm text-green-700">
                      New location: {newPin.address || 'Pinned location'}
                    </p>
                  )}
                  <LocationPickerModal
                    open={mapOpen}
                    onClose={() => setMapOpen(false)}
                    onSelect={applyPlace}
                    initialPlace={
                      newPin
                      || (shop.location?.coordinates?.length === 2
                        ? {
                          lat: shop.location.coordinates[1],
                          lng: shop.location.coordinates[0],
                          address: [shop.address?.street, shop.address?.city].filter(Boolean).join(', '),
                        }
                        : null)
                    }
                    title="Pin Your Shop"
                  />
                </div>

                {/* Address Fields */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      {...register('address.street', {
                        required: 'Street address is required',
                      })}
                      className={`input-field ${errors.address?.street ? 'border-red-500' : ''}`}
                      placeholder="Enter street address"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      {...register('address.city', {
                        required: 'City is required',
                      })}
                      className={`input-field ${errors.address?.city ? 'border-red-500' : ''}`}
                      placeholder="Enter city"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      {...register('address.state', {
                        required: 'State is required',
                      })}
                      className={`input-field ${errors.address?.state ? 'border-red-500' : ''}`}
                      placeholder="Enter state"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Pincode *
                    </label>
                    <input
                      type="text"
                      {...register('address.pincode', {
                        required: 'Pincode is required',
                        pattern: {
                          value: /^[1-9][0-9]{5}$/,
                          message: 'Enter a valid 6-digit pincode',
                        },
                      })}
                      className={`input-field ${errors.address?.pincode ? 'border-red-500' : ''}`}
                      placeholder="Enter pincode"
                    />
                  </div>
                </div>
              </div>

              {/* GST Information */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-primary-100 p-2 rounded-xl mr-3">
                    <ShieldCheckIcon className="h-5 w-5 text-primary-700" />
                  </div>
                  GST Information
                </h2>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    GST Number <span className="text-secondary-400 font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <DocumentTextIcon className="absolute left-3 top-3 h-5 w-5 text-secondary-400" />
                    <input
                      type="text"
                      {...register('gstNumber', {
                        pattern: {
                          value: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
                          message: 'Enter a valid GST number',
                        },
                      })}
                      className={`input-field pl-10 ${errors.gstNumber ? 'border-red-500' : ''}`}
                      placeholder="Enter GST number"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Configuration — retail stores only */}
              {shop.businessType !== 'service_center' && <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-emerald-100 p-2 rounded-xl mr-3">
                    <TruckIcon className="h-5 w-5 text-emerald-700" />
                  </div>
                  Delivery Configuration
                </h2>

                {/* Delivery Toggle */}
                <div className="flex items-center justify-between bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl px-6 py-4 shadow-inner mb-6">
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
                  <div className="bg-secondary-50 border border-secondary-100 rounded-2xl p-4 sm:p-6 shadow-inner">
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
                          className={`input-field bg-white font-bold ${errors.minOrderAmount ? 'border-red-500 ring-1 ring-red-500' : ''}`}
                          placeholder="e.g. 200"
                        />
                        {errors.minOrderAmount && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.minOrderAmount.message}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </div>}

              {/* Operating Routine */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-teal-100 p-2 rounded-xl mr-3">
                    <ClockIcon className="h-5 w-5 text-teal-700" />
                  </div>
                  Operating Routine
                </h2>

                <div className="space-y-3">
                  {Object.entries(businessHours).map(([day, hours]) => (
                    <div
                      key={day}
                      className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-all ${
                        hours.closed
                          ? 'bg-white/50 border-secondary-200 opacity-60'
                          : 'bg-white border-teal-100 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between sm:w-36">
                        <span className={`font-extrabold capitalize text-sm ${hours.closed ? 'text-secondary-500' : 'text-secondary-900'}`}>
                          {day}
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={!hours.closed}
                          onChange={(e) => handleHoursChange(day, 'closed', !e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6 bg-secondary-200 rounded-full peer peer-checked:bg-teal-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6 border border-secondary-300 peer-checked:border-teal-600 shadow-inner" />
                        <span className={`ml-3 text-xs font-bold uppercase tracking-widest w-16 ${hours.closed ? 'text-red-500' : 'text-teal-600'}`}>
                          {hours.closed ? 'Closed' : 'Active'}
                        </span>
                      </label>
                      {!hours.closed && (
                        <div className="flex items-center gap-3 flex-1 bg-secondary-50 px-3 py-1.5 rounded-lg border border-secondary-100">
                          <input
                            type="time"
                            value={hours.open}
                            onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                            className="bg-transparent font-bold text-secondary-900 outline-none w-24 cursor-pointer"
                          />
                          <span className="text-[10px] font-black text-secondary-400 uppercase">to</span>
                          <input
                            type="time"
                            value={hours.close}
                            onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                            className="bg-transparent font-bold text-secondary-900 outline-none w-24 cursor-pointer"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Shop Images */}
              <div className="bg-secondary-50/50 p-4 sm:p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-rose-100 p-2 rounded-xl mr-3">
                    <PhotoIcon className="h-5 w-5 text-rose-700" />
                  </div>
                  Shop Images
                </h2>

                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Current Images
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {existingImages.map((image, index) => (
                        <div key={index} className="relative">
                          <SmartImage
                            src={resolveImageUrl(image.url)}
                            alt={`Shop ${index + 1}`}
                            fallback={PLACEHOLDERS.shop}
                            backdrop={false}
                            className="w-full h-24 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => removeExistingImage(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                          >
                            <XMarkIcon className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Image Upload */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Add New Photos (Max {5 - existingImages.length - images.length} remaining)
                  </label>
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:bg-secondary-50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <PhotoIcon className="h-8 w-8 text-secondary-400 mb-2" />
                        <p className="text-sm text-secondary-500">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-secondary-400 mt-1">
                          Any image format · Up to 5 MB each
                        </p>
                      </div>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                        disabled={existingImages.length + images.length >= 5}
                      />
                    </label>
                  </div>
                </div>

                {/* New Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <SmartImage
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          fallback={PLACEHOLDERS.shop}
                          backdrop={false}
                          className="w-full h-24 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeNewImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex-1 py-3 px-6 bg-white border border-secondary-200 text-secondary-700 rounded-xl font-bold hover:bg-secondary-50 transition-colors shadow-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 px-6 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <div className="flex items-center justify-center">
                      <Spinner size="sm" className="mr-2" />
                      Updating...
                    </div>
                  ) : (
                    'Update Shop'
                  )}
                </button>
              </div>
            </form>
          </motion.div>

          {/* Danger Zone - Delete Shop */}
          {shop.status !== 'approved' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 bg-white/80 backdrop-blur-xl p-4 sm:p-6 sm:p-8 rounded-2xl border border-red-200 shadow-sm relative overflow-hidden group"
            >
              <div className="absolute top-0 right-0 -mr-10 -mt-10 w-32 h-32 bg-red-100/50 rounded-full blur-2xl -z-10 group-hover:bg-red-200/50 transition-colors duration-500"></div>
              
              <h3 className="text-xl font-bold text-red-700 mb-3 flex items-center">
                <svg className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Danger Zone
              </h3>
              <p className="text-secondary-600 mb-5 max-w-2xl leading-relaxed">
                Once you delete your shop, all associated data, including products, inventory, and order history will be permanently removed.
                <span className="font-bold text-red-600 ml-1">This action cannot be undone.</span>
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Are you absolutely sure you want to delete this shop?')) {
                    shopsApi.deleteShop(id)
                      .then(() => {
                        toast.success('Shop deleted successfully');
                        navigate('/dashboard/my-shops');
                      })
                      .catch(() => toast.error('Failed to delete shop'));
                  }
                }}
                className="px-6 py-2.5 bg-red-600 text-white font-bold tracking-wide rounded-xl hover:bg-red-700 transition-colors shadow-sm shadow-red-600/20"
              >
                Delete Shop Permanently
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditShop;