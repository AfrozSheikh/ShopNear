// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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

const EditService = () => {
  const { shopId, serviceId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [newImages, setNewImages] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();

  useEffect(() => {
    fetchService();
  }, [serviceId]);

  const fetchService = async () => {
    try {
      const res = await servicesApi.getService(serviceId);
      const s = res.data.service;
      reset({
        name: s.name,
        description: s.description || '',
        category: s.category,
        durationMinutes: s.durationMinutes,
        basePrice: s.basePrice,
        discountPrice: s.discountPrice || '',
        serviceType: s.serviceType,
        isActive: s.isActive,
      });
    } catch {
      toast.error('Failed to load service');
      navigate(-1);
    } finally {
      setFetchLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + newImages.length > 3) {
      toast.error('Maximum 3 images allowed');
      return;
    }
    setNewImages((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => setNewPreviews((prev) => [...prev, reader.result]);
      reader.readAsDataURL(file);
    });
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const formData = new FormData();
      Object.keys(data).forEach((key) => {
        if (data[key] !== '') formData.append(key, data[key]);
      });
      newImages.forEach((img) => formData.append('images', img));
      await servicesApi.updateService(serviceId, formData);
      toast.success('Service updated!');
      navigate(shopId ? `/dashboard/shop/${shopId}/services` : '/dashboard/my-services');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update service');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return <div className="p-8"><div className="animate-pulse h-64 bg-secondary-200 rounded-2xl" /></div>;
  }

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary-900">Edit Service</h1>
        <p className="text-secondary-500 text-sm mt-1">Update the details of your service</p>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-5">
          <h2 className="font-semibold text-secondary-800">Service Details</h2>
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Service Name *</label>
            <input {...register('name', { required: 'Required' })} className={`input-field ${errors.name ? 'border-red-500' : ''}`} />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-secondary-700 mb-1.5">Description</label>
            <textarea {...register('description')} rows="3" className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Category *</label>
              <select {...register('category', { required: 'Required' })} className="input-field">
                {SERVICE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Duration (minutes) *</label>
              <input type="number" {...register('durationMinutes', { required: 'Required', min: 5 })} className="input-field" min="5" max="480" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-4">
          <h2 className="font-semibold text-secondary-800">Pricing</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Base Price (₹) *</label>
              <input type="number" {...register('basePrice', { required: 'Required', min: 0 })} className="input-field" min="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1.5">Discount Price (₹)</label>
              <input type="number" {...register('discountPrice')} className="input-field" min="0" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-secondary-100 p-6 space-y-4">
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

        {/* New Images */}
        <div className="bg-white rounded-2xl border border-secondary-100 p-6">
          <h2 className="font-semibold text-secondary-800 mb-4">Update Images <span className="text-secondary-400 font-normal text-sm">(replaces existing)</span></h2>
          <div className="flex flex-wrap gap-3">
            {newPreviews.map((src, i) => (
              <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border">
                <img src={src} className="w-full h-full object-cover" />
                <button type="button" onClick={() => { setNewImages((p) => p.filter((_, j) => j !== i)); setNewPreviews((p) => p.filter((_, j) => j !== i)); }} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5">
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </div>
            ))}
            {newPreviews.length < 3 && (
              <label className="w-24 h-24 rounded-xl border-2 border-dashed border-secondary-300 flex flex-col items-center justify-center cursor-pointer">
                <PhotoIcon className="h-6 w-6 text-secondary-400" />
                <span className="text-xs text-secondary-400 mt-1">Add</span>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={handleImageChange} />
              </label>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between bg-white rounded-2xl border border-secondary-100 p-5">
          <div>
            <p className="font-medium text-secondary-800">Active</p>
            <p className="text-xs text-secondary-500">Customers can see and book this service</p>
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

