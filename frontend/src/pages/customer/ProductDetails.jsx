import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  MapPinIcon,
  CurrencyRupeeIcon,
  ShoppingBagIcon,
  StarIcon,
  ClockIcon,
  PhoneIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const response = await api.get(`/products/${id}`);
      return response.data;
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData) => {
      const response = await api.post('/orders', orderData);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Order created successfully!');
      navigate(`/checkout/${data.order._id}`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to create order');
    },
  });

  const handleAddToCart = () => {
    if (!user) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }

    if (user.role !== 'customer') {
      toast.error('Only customers can place orders');
      return;
    }

    createOrderMutation.mutate({
      shopId: product.shop.id,
      items: [
        {
          productId: product._id,
          quantity: quantity,
        },
      ],
      delivery: {
        type: 'delivery',
      },
      payment: {
        method: 'online',
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Product not found</p>
      </div>
    );
  }

  const primaryImage = product.images?.find(img => img.isPrimary) || product.images?.[0];
  const allImages = product.images?.length ? product.images : [primaryImage].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 lg:items-start">
        {/* Image gallery */}
        <div className="flex flex-col">
          <div className="aspect-w-1 aspect-h-1 bg-gray-200 rounded-lg overflow-hidden">
            <img
              src={allImages[selectedImage]?.url || 'https://via.placeholder.com/600'}
              alt={product.name}
              className="w-full h-full object-center object-cover"
            />
          </div>
          {allImages.length > 1 && (
            <div className="grid grid-cols-4 gap-2 mt-4">
              {allImages.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImage(index)}
                  className={`aspect-w-1 aspect-h-1 rounded-md overflow-hidden ${
                    selectedImage === index ? 'ring-2 ring-blue-500' : ''
                  }`}
                >
                  <img
                    src={image.url}
                    alt={`Product ${index + 1}`}
                    className="w-full h-full object-center object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="mt-10 px-4 sm:px-0 sm:mt-16 lg:mt-0">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
            {product.name}
          </h1>

          <div className="mt-3">
            <h2 className="sr-only">Product information</h2>
            <p className="text-3xl text-gray-900 flex items-center">
              <CurrencyRupeeIcon className="h-6 w-6 text-gray-400" />
              {product.price}
              {product.mrp && product.mrp > product.price && (
                <span className="ml-2 text-lg text-gray-500 line-through">
                  ₹{product.mrp}
                </span>
              )}
            </p>
          </div>

          {/* Shop info */}
          <div className="mt-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold">
                  {product.shop.name[0]}
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {product.shop.name}
                </h3>
                <div className="flex items-center mt-1">
                  <MapPinIcon className="h-4 w-4 text-gray-400" />
                  <span className="ml-1 text-sm text-gray-500">
                    {product.shop.distance?.toFixed(1)} km away • {product.shop.address.city}
                  </span>
                </div>
                {product.shop.rating?.average > 0 && (
                  <div className="flex items-center mt-1">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`h-4 w-4 ${
                            i < Math.floor(product.shop.rating.average)
                              ? 'text-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="ml-1 text-sm text-gray-500">
                      ({product.shop.rating.count} reviews)
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inventory status */}
          <div className="mt-6">
            <div className="flex items-center">
              <span
                className={`px-3 py-1 text-sm font-semibold rounded-full ${
                  product.inventory?.available > 0
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {product.inventory?.available > 0 ? 'In Stock' : 'Out of Stock'}
              </span>
              {product.inventory?.available > 0 && (
                <span className="ml-2 text-sm text-gray-500">
                  {product.inventory.available} available
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="mt-6">
            <h3 className="sr-only">Description</h3>
            <div className="text-base text-gray-700 space-y-6">
              <p>{product.description}</p>
            </div>
          </div>

          {/* Specifications */}
          <div className="mt-8 border-t border-gray-200 pt-8">
            <h3 className="text-sm font-medium text-gray-900">Specifications</h3>
            <div className="mt-4 prose prose-sm text-gray-500">
              <ul className="space-y-2">
                {product.category && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">Category:</span>
                    <span className="text-gray-700">{product.category}</span>
                  </li>
                )}
                {product.brand && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">Brand:</span>
                    <span className="text-gray-700">{product.brand}</span>
                  </li>
                )}
                {product.quantity && product.unit && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">Unit Size:</span>
                    <span className="text-gray-700">{product.quantity} {product.unit}</span>
                  </li>
                )}
                {product.sku && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">SKU:</span>
                    <span className="text-gray-700">{product.sku}</span>
                  </li>
                )}
                {product.hsnCode && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">HSN Code:</span>
                    <span className="text-gray-700">{product.hsnCode}</span>
                  </li>
                )}
                {product.taxRate > 0 && (
                  <li className="flex">
                    <span className="font-medium w-32 text-gray-900">Tax Rate:</span>
                    <span className="text-gray-700">{product.taxRate}%</span>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Quantity selector */}
          <div className="mt-8">
            <div className="flex items-center">
              <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mr-4">
                Quantity
              </label>
              <select
                id="quantity"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="block w-20 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                disabled={!product.inventory?.available}
              >
                {[...Array(Math.min(10, product.inventory?.available || 0))].map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-8 flex space-x-4">
            <button
              onClick={handleAddToCart}
              disabled={!product.inventory?.available || createOrderMutation.isPending}
              className="flex-1 bg-blue-600 border border-transparent rounded-md py-3 px-8 flex items-center justify-center text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingBagIcon className="h-5 w-5 mr-2" />
              {createOrderMutation.isPending ? 'Processing...' : 'Buy Now'}
            </button>
          </div>

          {/* Shop contact */}
          <div className="mt-8 border-t border-gray-200 pt-8">
            <h3 className="text-sm font-medium text-gray-900">Shop Contact</h3>
            <div className="mt-4 space-y-2">
              {product.shop.contact?.phone && (
                <div className="flex items-center text-sm text-gray-500">
                  <PhoneIcon className="h-4 w-4 mr-2 text-gray-400" />
                  <a href={`tel:${product.shop.contact.phone}`} className="hover:text-blue-600">
                    {product.shop.contact.phone}
                  </a>
                </div>
              )}
              {product.shop.contact?.email && (
                <div className="flex items-center text-sm text-gray-500">
                  <EnvelopeIcon className="h-4 w-4 mr-2 text-gray-400" />
                  <a href={`mailto:${product.shop.contact.email}`} className="hover:text-blue-600">
                    {product.shop.contact.email}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Delivery info */}
          {product.shop.deliveryConfig?.offersDelivery && (
            <div className="mt-6 bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-900 flex items-center">
                <ClockIcon className="h-4 w-4 mr-2 text-gray-400" />
                Delivery Information
              </h3>
              <div className="mt-2 text-sm text-gray-500 space-y-1">
                <p>Delivery available within {product.shop.deliveryConfig.deliveryRadius} km</p>
                {product.shop.deliveryConfig.deliveryFee > 0 ? (
                  <p>Delivery fee: ₹{product.shop.deliveryConfig.deliveryFee}</p>
                ) : (
                  <p>Free delivery</p>
                )}
                {product.shop.deliveryConfig.minOrderAmount > 0 && (
                  <p>Minimum order: ₹{product.shop.deliveryConfig.minOrderAmount}</p>
                )}
                {product.shop.deliveryConfig.estimatedDeliveryTime && (
                  <p>Estimated delivery: {product.shop.deliveryConfig.estimatedDeliveryTime}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;