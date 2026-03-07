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
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { BUSINESS_CATEGORIES, SHOP_STATUS } from '../../utils/constants';
import { useLocation } from '../../context/LocationContext';
import { useAuth } from '../../context/AuthContext';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';

const EditShop = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { location: userLocation, getCurrentLocation } = useLocation();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [shop, setShop] = useState(null);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [useNewLocation, setUseNewLocation] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm();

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
        navigate('/my-shops');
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

    } catch (error) {
      toast.error('Failed to load shop details');
      navigate('/my-shops');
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
    getCurrentLocation();
    setUseNewLocation(true);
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
        } else {
          formData.append(key, data[key]);
        }
      });

      // Append location if using new location
      if (useNewLocation && userLocation) {
        formData.append('location[lat]', userLocation.lat);
        formData.append('location[lng]', userLocation.lng);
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

      await shopsApi.updateShop(id, formData);
      
      toast.success('Shop updated successfully!');
      navigate(`/shops/${id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update shop');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto">
            <div className="card p-8">
              <div className="animate-pulse space-y-6">
                <div className="h-8 bg-secondary-200 rounded w-1/3 mx-auto"></div>
                <div className="h-4 bg-secondary-200 rounded w-2/3 mx-auto"></div>
                <div className="space-y-4">
                  <div className="h-12 bg-secondary-200 rounded"></div>
                  <div className="h-12 bg-secondary-200 rounded"></div>
                  <div className="h-12 bg-secondary-200 rounded"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!shop) return null;

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <BuildingStorefrontIcon className="h-10 w-10 text-primary-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2">Edit Shop</h1>
              <p className="text-secondary-600">
                Update your shop information
              </p>
              
              {/* Status Badge */}
              <div className="mt-4 flex justify-center">
                {getStatusBadge(shop.status)}
                {shop.statusReason && (
                  <p className="mt-2 text-sm text-secondary-600">
                    Reason: {shop.statusReason}
                  </p>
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
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Information */}
              <div className="border-b pb-6">
                <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
                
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
              <div className="border-b pb-6">
                <h2 className="text-xl font-semibold mb-4">Contact Information</h2>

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
              <div className="border-b pb-6">
                <h2 className="text-xl font-semibold mb-4">Shop Location</h2>

                {/* Current Location Display */}
                {!useNewLocation && shop.location && (
                  <div className="mb-4 p-4 bg-secondary-50 rounded-lg">
                    <p className="text-sm font-medium mb-2">Current Location:</p>
                    <p className="text-sm text-secondary-600">
                      Lat: {shop.location.coordinates[1]}, Lng: {shop.location.coordinates[0]}
                    </p>
                  </div>
                )}

                {/* Location Detection */}
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={handleLocationDetect}
                    className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                  >
                    <MapPinIcon className="h-5 w-5" />
                    <span>Update Shop Location</span>
                  </button>
                  {useNewLocation && userLocation && (
                    <p className="mt-2 text-sm text-green-600">
                      ✓ New location detected: {userLocation.lat}, {userLocation.lng}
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
              <div className="border-b pb-6">
                <h2 className="text-xl font-semibold mb-4">GST Information</h2>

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
                </div>
              </div>

              {/* Delivery Settings */}
              <div className="border-b pb-6">
                <h2 className="text-xl font-semibold mb-4">Delivery Settings</h2>

                {/* Delivery Availability */}
                <div className="mb-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      {...register('isDeliveryAvailable')}
                      className="rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-secondary-700">
                      I offer delivery service
                    </span>
                  </label>
                </div>

                {watch('isDeliveryAvailable') && (
                  <>
                    {/* Delivery Radius */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Delivery Radius (km)
                      </label>
                      <input
                        type="number"
                        {...register('deliveryRadius', {
                          min: { value: 1, message: 'Radius must be at least 1 km' },
                          max: { value: 50, message: 'Radius cannot exceed 50 km' },
                        })}
                        className={`input-field ${errors.deliveryRadius ? 'border-red-500' : ''}`}
                        placeholder="Enter delivery radius"
                      />
                    </div>

                    {/* Minimum Order Amount */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Minimum Order Amount (₹)
                      </label>
                      <input
                        type="number"
                        {...register('minOrderAmount', {
                          min: { value: 0, message: 'Amount cannot be negative' },
                        })}
                        className={`input-field ${errors.minOrderAmount ? 'border-red-500' : ''}`}
                        placeholder="Enter minimum order amount"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Shop Images */}
              <div>
                <h2 className="text-xl font-semibold mb-4">Shop Images</h2>

                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Current Images
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {existingImages.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={image.url}
                            alt={`Shop ${index + 1}`}
                            className="w-full h-24 object-cover rounded-lg"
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
                          PNG, JPG up to 5MB each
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
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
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
              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 btn-primary"
                >
                  {submitting ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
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
              className="mt-6 card p-6 border-red-200"
            >
              <h3 className="text-lg font-semibold text-red-600 mb-2">Danger Zone</h3>
              <p className="text-sm text-secondary-600 mb-4">
                Once you delete your shop, all associated data will be permanently removed.
                This action cannot be undone.
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete this shop?')) {
                    shopsApi.deleteShop(id)
                      .then(() => {
                        toast.success('Shop deleted successfully');
                        navigate('/my-shops');
                      })
                      .catch(() => toast.error('Failed to delete shop'));
                  }
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete Shop
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditShop;