import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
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

const CreateService = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: { serviceType: 'visit_shop', isActive: true },
  });

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 3) {
      toast.error('Maximum 3 images allowed');
      return;
    }
    setImages((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreviews((prev) => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const formData = new FormData();
      Object.keys(data).forEach((key) => formData.append(key, data[key]));
      images.forEach((img) => formData.append('images', img));
      await servicesApi.createStandaloneService(formData);
      toast.success('Service created successfully!');
      navigate('/dashboard/my-services');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create service');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary-900">Add New Service</h1>
        <p className="text-secondary-500 text-sm mt-1">Fill in the details of the service you offer — no shop needed</p>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-5">
          <h2 className="font-semibold text-secondary-800">Service Details</h2>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Service Name *</label>
            <input
              {...register('name', { required: 'Service name is required', minLength: { value: 3, message: 'At least 3 characters' } })}
              className={`input-field ${errors.name ? 'border-red-500' : ''}`}
              placeholder="e.g. Men's Haircut, AC Repair, Math Tutoring"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Description</label>
            <textarea
              {...register('description')}
              rows="3"
              className="input-field"
              placeholder="Brief description of what this service includes..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Category *</label>
              <select
                {...register('category', { required: 'Category is required' })}
                className={`input-field ${errors.category ? 'border-red-500' : ''}`}
              >
                <option value="">Select category</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Duration (minutes) *</label>
              <input
                type="number"
                {...register('durationMinutes', { required: 'Duration is required', min: { value: 5, message: 'Min 5 minutes' } })}
                className={`input-field ${errors.durationMinutes ? 'border-red-500' : ''}`}
                placeholder="e.g. 30"
                min="5"
                max="480"
              />
              {errors.durationMinutes && <p className="text-red-500 text-xs mt-1">{errors.durationMinutes.message}</p>}
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-5">
          <h2 className="font-semibold text-secondary-800">Pricing</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Base Price (₹) *</label>
              <input
                type="number"
                {...register('basePrice', { required: 'Price is required', min: { value: 0, message: 'Cannot be negative' } })}
                className={`input-field ${errors.basePrice ? 'border-red-500' : ''}`}
                placeholder="0"
                min="0"
              />
              {errors.basePrice && <p className="text-red-500 text-xs mt-1">{errors.basePrice.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">
                Discount Price (₹) <span className="text-secondary-400 font-normal">optional</span>
              </label>
              <input
                type="number"
                {...register('discountPrice')}
                className="input-field"
                placeholder="Leave blank if no discount"
                min="0"
              />
            </div>
          </div>
        </div>

        {/* Service Type */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">How do you deliver this service?</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: 'visit_shop', label: 'Visit Me', desc: 'Customer comes to you' },
              { value: 'home_service', label: 'Home Visit', desc: 'You go to customer' },
              { value: 'both', label: 'Both', desc: 'Either way works' },
            ].map((t) => {
              const selected = watch('serviceType') === t.value;
              return (
                <label
                  key={t.value}
                  className={`cursor-pointer rounded-xl border-2 p-3 text-center transition-all ${selected ? 'border-purple-500 bg-purple-50' : 'border-secondary-200 hover:border-purple-300'}`}
                >
                  <input type="radio" value={t.value} {...register('serviceType')} className="sr-only" />
                  <div className={`text-sm font-semibold mb-0.5 ${selected ? 'text-purple-800' : 'text-secondary-800'}`}>{t.label}</div>
                  <div className="text-xs text-secondary-400">{t.desc}</div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Images */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-6">
          <h2 className="font-semibold text-secondary-800 mb-4">
            Service Images <span className="text-secondary-400 font-normal text-sm">(optional, max 3)</span>
          </h2>
          <div className="flex flex-wrap gap-3">
            {imagePreviews.map((src, i) => (
              <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border">
                <img src={src} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
            {imagePreviews.length < 3 && (
              <label className="w-24 h-24 rounded-xl border-2 border-dashed border-secondary-300 flex flex-col items-center justify-center cursor-pointer hover:border-purple-400 transition-colors">
                <PhotoIcon className="h-6 w-6 text-secondary-400" />
                <span className="text-xs text-secondary-400 mt-1">Add</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={handleImageChange} />
              </label>
            )}
          </div>
        </div>

        {/* Active toggle */}
        <div className="flex items-center justify-between bg-white rounded-2xl border border-secondary-100 p-5">
          <div>
            <p className="font-medium text-secondary-800">Make Active</p>
            <p className="text-xs text-secondary-500">Customers can see and book this service immediately</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" {...register('isActive')} defaultChecked className="sr-only peer" />
            <div className="w-11 h-6 bg-secondary-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-purple-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"></div>
          </label>
        </div>

        {/* Buttons */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate('/dashboard/my-services')}
            className="flex-1 py-3 border border-secondary-300 rounded-xl text-secondary-700 hover:bg-secondary-50 font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:opacity-90 font-medium disabled:opacity-60"
          >
            {loading ? 'Creating...' : 'Create Service'}
          </button>
        </div>
      </motion.form>
    </div>
  );
};

export default CreateService;
