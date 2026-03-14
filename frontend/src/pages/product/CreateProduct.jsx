import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  PhotoIcon,
  XMarkIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { productsApi } from '../../api/products';
import { PRODUCT_UNITS } from '../../utils/constants';
import toast from 'react-hot-toast';

const CreateProduct = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm();

  const watchPrice = watch('price', 0);
  const watchMrp = watch('mrp', 0);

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

  const onSubmit = async (data) => {
    try {
      setLoading(true);

      const formData = new FormData();
      
      // Append form fields
      Object.keys(data).forEach(key => {
        formData.append(key, data[key]);
      });

      // Append images
      images.forEach(image => {
        formData.append('images', image);
      });

      await productsApi.createProduct(shopId, formData);
      
      toast.success('Product created successfully!');
      navigate(`/dashboard/shop/${shopId}/products`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8"
          >
            {/* Header */}
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold mb-2">Add New Product</h1>
              <p className="text-secondary-600">
                Fill in the details below to add a new product to your catalog
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Product Name */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Product Name *
                </label>
                <input
                  type="text"
                  {...register('name', {
                    required: 'Product name is required',
                    minLength: {
                      value: 2,
                      message: 'Name must be at least 2 characters',
                    },
                  })}
                  className={`input-field ${errors.name ? 'border-red-500' : ''}`}
                  placeholder="Enter product name"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Description
                </label>
                <textarea
                  {...register('description')}
                  rows="4"
                  className="input-field"
                  placeholder="Describe your product..."
                ></textarea>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Category *
                </label>
                <input
                  type="text"
                  {...register('category', {
                    required: 'Category is required',
                  })}
                  className={`input-field ${errors.category ? 'border-red-500' : ''}`}
                  placeholder="e.g., Electronics, Grocery, Fashion"
                />
                {errors.category && (
                  <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
                )}
              </div>

              {/* Pricing */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('price', {
                      required: 'Price is required',
                      min: {
                        value: 0.01,
                        message: 'Price must be greater than 0',
                      },
                    })}
                    className={`input-field ${errors.price ? 'border-red-500' : ''}`}
                    placeholder="0.00"
                  />
                  {errors.price && (
                    <p className="mt-1 text-sm text-red-600">{errors.price.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('mrp', {
                      min: {
                        value: 0,
                        message: 'MRP must be positive',
                      },
                      validate: value => 
                        !value || parseFloat(value) >= parseFloat(watchPrice) || 
                        'MRP should be greater than or equal to selling price'
                    })}
                    className={`input-field ${errors.mrp ? 'border-red-500' : ''}`}
                    placeholder="0.00"
                  />
                  {errors.mrp && (
                    <p className="mt-1 text-sm text-red-600">{errors.mrp.message}</p>
                  )}
                </div>
              </div>

              {/* Unit & Quantity */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Unit *
                  </label>
                  <select
                    {...register('unit', {
                      required: 'Unit is required',
                    })}
                    className={`input-field ${errors.unit ? 'border-red-500' : ''}`}
                  >
                    <option value="">Select unit</option>
                    {PRODUCT_UNITS.map(unit => (
                      <option key={unit.value} value={unit.value}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
                  {errors.unit && (
                    <p className="mt-1 text-sm text-red-600">{errors.unit.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Quantity per Unit *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('quantity', {
                      required: 'Quantity is required',
                      min: {
                        value: 0.01,
                        message: 'Quantity must be greater than 0',
                      },
                    })}
                    className={`input-field ${errors.quantity ? 'border-red-500' : ''}`}
                    placeholder="1"
                  />
                  {errors.quantity && (
                    <p className="mt-1 text-sm text-red-600">{errors.quantity.message}</p>
                  )}
                </div>
              </div>
              {/* Initial Stock */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Initial Stock Quantity *
                </label>
                <input
                  type="number"
                  {...register('stock', {
                    required: 'Initial stock is required',
                    min: {
                      value: 0,
                      message: 'Stock cannot be negative',
                    },
                  })}
                  className={`input-field ${errors.stock ? 'border-red-500' : ''}`}
                  placeholder="0"
                />
                {errors.stock && (
                  <p className="mt-1 text-sm text-red-600">{errors.stock.message}</p>
                )}
              </div>

              {/* SKU & Brand */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    SKU (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('sku')}
                    className="input-field"
                    placeholder="Enter SKU"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Brand (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('brand')}
                    className="input-field"
                    placeholder="Enter brand name"
                  />
                </div>
              </div>

              {/* Tax & HSN */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Tax Rate (%) (Optional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('taxRate', {
                      min: { value: 0, message: 'Tax rate cannot be negative' },
                      max: { value: 100, message: 'Tax rate cannot exceed 100%' },
                    })}
                    className={`input-field ${errors.taxRate ? 'border-red-500' : ''}`}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    HSN Code (Optional)
                  </label>
                  <input
                    type="text"
                    {...register('hsnCode')}
                    className="input-field"
                    placeholder="Enter HSN code"
                  />
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Tags (Optional)
                </label>
                <input
                  type="text"
                  {...register('tags')}
                  className="input-field"
                  placeholder="Enter tags separated by commas"
                />
                <p className="mt-1 text-xs text-secondary-500">
                  e.g., organic, fresh, premium
                </p>
              </div>

              {/* Product Images */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Product Images (Max 5)
                </label>
                
                {/* Image Upload */}
                <div className="mb-4">
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:bg-secondary-50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <PhotoIcon className="h-8 w-8 text-secondary-400 mb-2" />
                        <p className="text-sm text-secondary-500">
                          Click to upload product images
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
                  <div className="grid grid-cols-3 gap-4 mt-4">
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

              {/* Submit Buttons */}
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
                  disabled={loading}
                  className="flex-1 btn-primary"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Creating...
                    </div>
                  ) : (
                    'Create Product'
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

export default CreateProduct;