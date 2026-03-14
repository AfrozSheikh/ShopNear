import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  ClockIcon,
  ShieldCheckIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { useLocation } from '../../context/LocationContext';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';

const CreateShop = () => {
  const navigate = useNavigate();
  const { location: userLocation, getCurrentLocation } = useLocation();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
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
  } = useForm();

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 5) {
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

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
    setImagePreviews(imagePreviews.filter((_, i) => i !== index));
  };

  const handleLocationDetect = () => {
    getCurrentLocation();
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);

      // Validate location
      if (!userLocation) {
        toast.error('Please set your shop location');
        return;
      }

      const formData = new FormData();
      
      // Append form fields
      Object.keys(data).forEach(key => {
        if (key === 'address') {
          Object.keys(data[key]).forEach(addressKey => {
            formData.append(`address[${addressKey}]`, data[key][addressKey]);
          });
        } else {
          formData.append(key, data[key]);
        }
      });

      // Append location
      formData.append('location[lat]', userLocation.lat);
      formData.append('location[lng]', userLocation.lng);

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

      // Default businessType to retail_store if not set
      if (!data.businessType) {
        formData.append('businessType', 'retail_store');
      }

      const response = await shopsApi.createShop(formData);
      
      toast.success('Shop created successfully! Pending admin approval.');
      navigate(`/dashboard/my-shops`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create shop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/90 backdrop-blur-2xl p-6 sm:p-10 rounded-[2rem] shadow-xl border border-secondary-100 relative overflow-hidden"
          >
            {/* Decorative Background Blob */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-primary-100/50 rounded-full blur-3xl -z-10"></div>
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-blue-100/50 rounded-full blur-3xl -z-10"></div>

            {/* Header */}
            <div className="text-center mb-10">
              <div className="relative inline-block mb-4 group">
                <div className="absolute inset-0 bg-primary-200 rounded-3xl rotate-6 transition-transform group-hover:rotate-12"></div>
                <div className="bg-gradient-to-br from-white to-primary-50 w-24 h-24 rounded-3xl flex items-center justify-center relative shadow-sm border border-primary-100">
                  <BuildingStorefrontIcon className="h-12 w-12 text-primary-600" />
                </div>
              </div>
              <h1 className="text-4xl font-extrabold text-secondary-900 mb-3 tracking-tight">Register Your Shop</h1>
              <p className="text-secondary-500 text-lg max-w-xl mx-auto">
                Join ShopNear and start reaching more local customers today. Fill in your shop details below.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              {/* Basic Information */}
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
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

                {/* Business Type */}
                <div className="mb-2">
                  <label className="block text-sm font-medium text-secondary-700 mb-3">
                    Business Type *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { value: 'retail_store', icon: '🛍️', label: 'Retail Store', desc: 'Sell products only' },
                      { value: 'service_center', icon: '🔧', label: 'Service Center', desc: 'Provide services only' },
                      { value: 'hybrid', icon: '🏪', label: 'Hybrid Store', desc: 'Products & Services' },
                    ].map((type) => {
                      const selected = watch('businessType') === type.value;
                      return (
                        <label
                          key={type.value}
                          className={`cursor-pointer rounded-2xl border-2 p-4 flex flex-col items-center text-center transition-all ${
                            selected
                              ? 'border-primary-500 bg-primary-50'
                              : 'border-secondary-200 hover:border-primary-300'
                          }`}
                        >
                          <input
                            type="radio"
                            value={type.value}
                            {...register('businessType', { required: 'Please select business type' })}
                            className="sr-only"
                          />
                          <span className="text-3xl mb-2">{type.icon}</span>
                          <span className="font-semibold text-secondary-900 text-sm">{type.label}</span>
                          <span className="text-xs text-secondary-500 mt-1">{type.desc}</span>
                        </label>
                      );
                    })}
                  </div>
                  {errors.businessType && (
                    <p className="mt-1 text-sm text-red-600">{errors.businessType.message}</p>
                  )}
                </div>

                {/* Home Service Toggle */}
                {(watch('businessType') === 'service_center' || watch('businessType') === 'hybrid') && (
                  <div className="mt-4 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3">
                    <div>
                      <p className="font-medium text-secondary-800 text-sm">🏠 Home Service Available</p>
                      <p className="text-xs text-secondary-500">Can your team visit the customer's location?</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" {...register('isHomeServiceAvailable')} className="sr-only peer" />
                      <div className="w-11 h-6 bg-secondary-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-primary-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
                    </label>
                  </div>
                )}
              </div>

              {/* Contact Information */}
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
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
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-amber-100 p-2 rounded-xl mr-3">
                    <MapPinIcon className="h-5 w-5 text-amber-700" />
                  </div>
                  Shop Location
                </h2>

                {/* Location Detection */}
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={handleLocationDetect}
                    className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                  >
                    <MapPinIcon className="h-5 w-5" />
                    <span>Detect Current Location</span>
                  </button>
                  {userLocation && (
                    <p className="mt-2 text-sm text-green-600">
                      ✓ Location detected: {userLocation.lat}, {userLocation.lng}
                    </p>
                  )}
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
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-indigo-100 p-2 rounded-xl mr-3">
                    <ShieldCheckIcon className="h-5 w-5 text-indigo-700" />
                  </div>
                  GST Information
                </h2>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    GST Number *
                  </label>
                  <div className="relative">
                    <DocumentTextIcon className="absolute left-3 top-3 h-5 w-5 text-secondary-400" />
                    <input
                      type="text"
                      {...register('gstNumber', {
                        required: 'GST number is required',
                        pattern: {
                          value: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
                          message: 'Enter a valid GST number',
                        },
                      })}
                      className={`input-field pl-10 ${errors.gstNumber ? 'border-red-500' : ''}`}
                      placeholder="Enter GST number"
                    />
                  </div>
                  <p className="mt-1 text-xs text-secondary-500">
                    Format: 27AAPFU1234F1ZV (15 characters)
                  </p>
                </div>
              </div>

              {/* Business Hours */}
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-2 flex items-center">
                  <div className="bg-teal-100 p-2 rounded-xl mr-3">
                    <ClockIcon className="h-5 w-5 text-teal-700" />
                  </div>
                  Business Hours
                </h2>
                <p className="text-sm text-secondary-500 mb-4">
                  Set your shop's opening and closing hours for each day
                </p>
                <div className="space-y-3">
                  {Object.entries(businessHours).map(([day, hours]) => (
                    <div
                      key={day}
                      className={`flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border ${
                        hours.closed
                          ? 'bg-secondary-50 border-secondary-200'
                          : 'bg-white border-secondary-200'
                      }`}
                    >
                      <div className="flex items-center justify-between sm:w-36">
                        <span className="font-medium capitalize">{day}</span>
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!hours.closed}
                          onChange={(e) =>
                            handleHoursChange(day, 'closed', !e.target.checked)
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-secondary-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-secondary-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        <span className="ml-2 text-sm text-secondary-600">
                          {hours.closed ? 'Closed' : 'Open'}
                        </span>
                      </label>

                      {!hours.closed && (
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="time"
                            value={hours.open}
                            onChange={(e) =>
                              handleHoursChange(day, 'open', e.target.value)
                            }
                            className="input-field !py-1.5 !px-2 text-sm w-32"
                          />
                          <span className="text-secondary-400">to</span>
                          <input
                            type="time"
                            value={hours.close}
                            onChange={(e) =>
                              handleHoursChange(day, 'close', e.target.value)
                            }
                            className="input-field !py-1.5 !px-2 text-sm w-32"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Shop Images */}
              <div className="bg-secondary-50/50 p-6 sm:p-8 rounded-2xl border border-secondary-100">
                <h2 className="text-xl font-bold text-secondary-900 mb-6 flex items-center">
                  <div className="bg-rose-100 p-2 rounded-xl mr-3">
                    <PhotoIcon className="h-5 w-5 text-rose-700" />
                  </div>
                  Shop Images
                </h2>

                {/* Image Upload */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Upload Photos (Max 5)
                  </label>
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:bg-secondary-50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <PhotoIcon className="h-8 w-8 text-secondary-400 mb-2" />
                        <p className="text-sm text-secondary-500">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-secondary-400 mt-1">
                          PNG, JPG up to 5MB each
                        </p>
                      </div>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Image Previews */}
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Button */}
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
                  disabled={loading || !userLocation}
                  className="flex-1 py-3 px-6 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-sm shadow-primary-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Creating...
                    </div>
                  ) : (
                    'Register Shop'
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