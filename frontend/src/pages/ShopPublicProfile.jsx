import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/@tanstack/react-query';
import api from '../services/api';
import { format } from 'date-fns';
import {
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  ClockIcon,
  StarIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

function ShopPublicProfile() {
  const { shopId } = useParams();
  const navigate = useNavigate();

  const { data: shop, isLoading } = useQuery({
    queryKey: ['public-shop', shopId],
    queryFn: async () => {
      const response = await api.get(`/shops/${shopId}`);
      return response.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Shop not found</p>
      </div>
    );
  }

  // Get today's operating hours
  const today = new Date().toLocaleString('en-us', { weekday: 'long' }).toLowerCase();
  const todayHours = shop.operatingHours?.find(h => h.day === today);

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Cover Image */}
      <div className="h-48 bg-gradient-to-r from-blue-500 to-blue-700 rounded-t-lg"></div>

      {/* Shop Header */}
      <div className="bg-white shadow rounded-lg -mt-12 relative z-10">
        <div className="px-6 py-8">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <div className="h-24 w-24 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-bold border-4 border-white">
                {shop.name[0]}
              </div>
            </div>
            <div className="ml-6 flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">{shop.name}</h1>
                  <p className="mt-1 text-sm text-gray-500">{shop.businessDetails.category}</p>
                </div>
                {shop.rating?.average > 0 && (
                  <div className="flex items-center bg-green-100 px-3 py-1 rounded-full">
                    <StarIcon className="h-5 w-5 text-yellow-400" />
                    <span className="ml-1 text-sm font-medium text-gray-900">
                      {shop.rating.average.toFixed(1)} ({shop.rating.count} reviews)
                    </span>
                  </div>
                )}
              </div>

              <p className="mt-4 text-gray-600">{shop.description}</p>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center text-sm text-gray-500">
                  <MapPinIcon className="h-5 w-5 text-gray-400 mr-2" />
                  {shop.address.street}, {shop.address.city}, {shop.address.state} - {shop.address.zipCode}
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <PhoneIcon className="h-5 w-5 text-gray-400 mr-2" />
                  <a href={`tel:${shop.contact.phone}`} className="hover:text-blue-600">
                    {shop.contact.phone}
                  </a>
                </div>
                {shop.contact.email && (
                  <div className="flex items-center text-sm text-gray-500">
                    <EnvelopeIcon className="h-5 w-5 text-gray-400 mr-2" />
                    <a href={`mailto:${shop.contact.email}`} className="hover:text-blue-600">
                      {shop.contact.email}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shop Details */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Business Hours */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 flex items-center mb-4">
              <ClockIcon className="h-5 w-5 mr-2 text-gray-400" />
              Business Hours
            </h2>
            <div className="space-y-2">
              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                const hours = shop.operatingHours?.find(h => h.day === day);
                return (
                  <div key={day} className="flex justify-between text-sm">
                    <span className="capitalize text-gray-600">{day}</span>
                    {hours?.isOpen ? (
                      <span className="text-gray-900">
                        {hours.open} - {hours.close}
                      </span>
                    ) : (
                      <span className="text-red-600">Closed</span>
                    )}
                  </div>
                );
              })}
            </div>
            {todayHours?.isOpen ? (
              <p className="mt-4 text-sm text-green-600 font-medium">
                Open today until {todayHours.close}
              </p>
            ) : (
              <p className="mt-4 text-sm text-red-600 font-medium">Closed today</p>
            )}
          </div>

          {/* Delivery Information */}
          {shop.deliveryConfig?.offersDelivery && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Delivery Info</h2>
              <div className="space-y-2 text-sm">
                <p>
                  <span className="font-medium">Radius:</span> {shop.deliveryConfig.deliveryRadius} km
                </p>
                <p>
                  <span className="font-medium">Delivery Fee:</span> ₹{shop.deliveryConfig.deliveryFee}
                </p>
                {shop.deliveryConfig.minOrderAmount > 0 && (
                  <p>
                    <span className="font-medium">Minimum Order:</span> ₹{shop.deliveryConfig.minOrderAmount}
                  </p>
                )}
                <p>
                  <span className="font-medium">Est. Time:</span> {shop.deliveryConfig.estimatedDeliveryTime}
                </p>
              </div>
            </div>
          )}

          {/* Business Details */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Business Details</h2>
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-medium">GST:</span> {shop.businessDetails.gstNumber || 'Not provided'}
              </p>
              <p>
                <span className="font-medium">Category:</span> {shop.businessDetails.category}
              </p>
              {shop.businessDetails.subCategories?.length > 0 && (
                <p>
                  <span className="font-medium">Sub Categories:</span>{' '}
                  {shop.businessDetails.subCategories.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Products */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">Products</h2>
              <button
                onClick={() => navigate(`/search?shop=${shopId}`)}
                className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
              >
                View All
                <ChevronRightIcon className="h-4 w-4 ml-1" />
              </button>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {shop.categories?.map((category) => (
                  <button
                    key={category}
                    onClick={() => navigate(`/search?shop=${shopId}&category=${category}`)}
                    className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition-all text-left"
                  >
                    <h3 className="font-medium text-gray-900">{category}</h3>
                    <p className="text-sm text-gray-500 mt-1">Browse products</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div className="mt-6 bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Customer Reviews</h2>
            </div>
            <div className="p-6">
              {shop.recentReviews?.length > 0 ? (
                <div className="space-y-4">
                  {shop.recentReviews.map((review) => (
                    <div key={review._id} className="border-b border-gray-100 last:border-0 pb-4 last:pb-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <StarIcon
                                key={i}
                                className={`h-4 w-4 ${
                                  i < review.rating ? 'text-yellow-400' : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="ml-2 text-sm font-medium text-gray-900">
                            {review.userName}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-gray-600">{review.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500">No reviews yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShopPublicProfile;