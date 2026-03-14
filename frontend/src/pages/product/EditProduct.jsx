import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  PhotoIcon,
  XMarkIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { productsApi } from '../../api/products';
import { PRODUCT_UNITS } from '../../utils/constants';
import toast from 'react-hot-toast';

const EditProduct = () => {
  const { shopId, productId } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm();

  const watchPrice = watch('price', 0);

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await productsApi.getProductById(productId);
      const productData = response.data.product;
      setProduct(productData);

      // Set form values
      reset({
        name: productData.name,
        description: productData.description || '',
        category: productData.category,
        price: productData.price,
        mrp: productData.mrp || '',
        unit: productData.unit,
        quantity: productData.quantity,
        sku: productData.sku || '',
        brand: productData.brand || '',
        taxRate: productData.taxRate || '',
        hsnCode: productData.hsnCode || '',
        tags: productData.tags?.join(', ') || '',
      });

      // Set existing images
      if (productData.images) {
        setExistingImages(productData.images);
      }
    } catch (error) {
      toast.error('Failed to load product');
      navigate(`/dashboard/shop/${shopId}/products`);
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

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);

      // Parse tags
      const tags = data.tags ? data.tags.split(',').map(tag => tag.trim()) : [];

      const formData = new FormData();
      
      // Append form fields
      Object.keys(data).forEach(key => {
        if (key !== 'tags') {
          formData.append(key, data[key]);
        }
      });
      
      formData.append('tags', JSON.stringify(tags));

      // Append existing image IDs to keep
      existingImages.forEach((img, index) => {
        formData.append(`existingImages[${index}]`, img._id);
      });

      // Append new images
      images.forEach(image => {
        formData.append('images', image);
      });

      await productsApi.updateProduct(productId, formData);
      
      toast.success('Product updated successfully!');
      navigate(`/dashboard/shop/${shopId}/products`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update product');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      await productsApi.deleteProduct(productId);
      toast.success('Product deleted successfully');
      navigate(`/dashboard/shop/${shopId}/products`);
    } catch (error) {
      toast.error('Failed to delete product');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/3 mx-auto"></div>
              <div className="space-y-4">
                <div className="h-12 bg-secondary-200 rounded"></div>
                <div className="h-12 bg-secondary-200 rounded"></div>
                <div className="h-12 bg-secondary-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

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
              <h1 className="text-3xl font-bold mb-2">Edit Product</h1>
              <p className="text-secondary-600">
                Update your product information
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
                  })}
                  className={`input-field ${errors.name ? 'border-red-500' : ''}`}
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
                />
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
                      min: { value: 0.01, message: 'Price must be greater than 0' },
                    })}
                    className={`input-field ${errors.price ? 'border-red-500' : ''}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    MRP (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('mrp', {
                      validate: value => 
                        !value || parseFloat(value) >= parseFloat(watchPrice) || 
                        'MRP should be greater than or equal to selling price'
                    })}
                    className={`input-field ${errors.mrp ? 'border-red-500' : ''}`}
                  />
                </div>
              </div>

              {/* Unit & Quantity */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Unit *
                  </label>
                  <select
                    {...register('unit', { required: 'Unit is required' })}
                    className={`input-field ${errors.unit ? 'border-red-500' : ''}`}
                  >
                    {PRODUCT_UNITS.map(unit => (
                      <option key={unit.value} value={unit.value}>
                        {unit.label}
                      </option>
                    ))}
                  </select>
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
                      min: { value: 0.01, message: 'Quantity must be greater than 0' },
                    })}
                    className={`input-field ${errors.quantity ? 'border-red-500' : ''}`}
                  />
                </div>
              </div>

              {/* SKU & Brand */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    SKU
                  </label>
                  <input
                    type="text"
                    {...register('sku')}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Brand
                  </label>
                  <input
                    type="text"
                    {...register('brand')}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Tax & HSN */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('taxRate')}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 mb-2">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    {...register('hsnCode')}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Tags
                </label>
                <input
                  type="text"
                  {...register('tags')}
                  className="input-field"
                  placeholder="Separate tags with commas"
                />
              </div>

              {/* Product Images */}
              <div>
                <label className="block text-sm font-medium text-secondary-700 mb-2">
                  Product Images
                </label>

                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm text-secondary-600 mb-2">Current Images:</p>
                    <div className="grid grid-cols-3 gap-4">
                      {existingImages.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={image.url}
                            alt={`Product ${index + 1}`}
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
                  <div className="flex items-center justify-center w-full">
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-secondary-300 rounded-lg cursor-pointer hover:bg-secondary-50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <PhotoIcon className="h-8 w-8 text-secondary-400 mb-2" />
                        <p className="text-sm text-secondary-500">
                          Click to add more images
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

                {/* New Image Previews */}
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
                    'Update Product'
                  )}
                </button>
              </div>
            </form>

            {/* Delete Button */}
            <div className="mt-6 pt-6 border-t">
              <button
                onClick={handleDelete}
                className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center space-x-2"
              >
                <TrashIcon className="h-5 w-5" />
                <span>Delete Product</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default EditProduct;