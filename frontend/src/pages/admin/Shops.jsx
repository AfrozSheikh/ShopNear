import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';

function AdminShops() {
  const [selectedShop, setSelectedShop] = useState(null);
  const [filter, setFilter] = useState('pending');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shops', filter],
    queryFn: async () => {
      const response = await api.get(`/admin/shops?status=${filter}`);
      return response.data;
    },
  });

  const verifyShopMutation = useMutation({
    mutationFn: async ({ shopId, status, reason }) => {
      const response = await api.post(`/admin/shops/${shopId}/verify`, { status, reason });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-shops'] });
      toast.success('Shop status updated');
      setSelectedShop(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update shop');
    },
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'suspended':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Shop Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          Verify and manage shop registrations
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'pending'
                ? 'bg-yellow-100 text-yellow-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Pending ({data?.pendingCount || 0})
          </button>
          <button
            onClick={() => setFilter('approved')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'approved'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Approved
          </button>
          <button
            onClick={() => setFilter('rejected')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'rejected'
                ? 'bg-red-100 text-red-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Rejected
          </button>
        </div>
      </div>

      {/* Shops List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {data?.shops?.map((shop) => (
            <li key={shop._id} className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center flex-1">
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 rounded-full bg-blue-600 flex items-center justify-center text-white text-lg font-bold">
                      {shop.name[0]}
                    </div>
                  </div>
                  <div className="ml-4 flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{shop.name}</p>
                        <div className="flex items-center mt-1">
                          <MapPinIcon className="h-4 w-4 text-gray-400" />
                          <span className="ml-1 text-xs text-gray-500">
                            {shop.address.city}, {shop.address.state}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(shop.status)}`}>
                          {shop.status.toUpperCase()}
                        </span>
                        <button
                          onClick={() => setSelectedShop(shop)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <EyeIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-4 text-xs text-gray-500">
                      <div>
                        <span className="font-medium">Owner:</span> {shop.ownerId?.email}
                      </div>
                      <div>
                        <span className="font-medium">Category:</span> {shop.businessDetails.category}
                      </div>
                      <div>
                        <span className="font-medium">Registered:</span> {format(new Date(shop.createdAt), 'MMM dd, yyyy')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick action buttons for pending shops */}
              {shop.status === 'pending' && (
                <div className="mt-4 flex space-x-2">
                  <button
                    onClick={() => verifyShopMutation.mutate({ shopId: shop._id, status: 'approved' })}
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircleIcon className="h-4 w-4 mr-1" />
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      const reason = window.prompt('Please provide rejection reason:');
                      if (reason) {
                        verifyShopMutation.mutate({
                          shopId: shop._id,
                          status: 'rejected',
                          reason,
                        });
                      }
                    }}
                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                    >
                      <XCircleIcon className="h-4 w-4 mr-1" />
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
  
        {/* Shop Details Modal */}
        {selectedShop && (
          <ShopDetailsModal
            shop={selectedShop}
            onClose={() => setSelectedShop(null)}
            onVerify={(status, reason) => 
              verifyShopMutation.mutate({ 
                shopId: selectedShop._id, 
                status, 
                reason 
              })
            }
          />
        )}
      </div>
    );
  }
  
  // Shop Details Modal
  function ShopDetailsModal({ shop, onClose, onVerify }) {
    const [reason, setReason] = useState('');
  
    return (
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">
              Shop Details: {shop.name}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              ×
            </button>
          </div>
  
          <div className="px-6 py-4">
            {/* Shop Information */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Basic Information</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Name:</span> {shop.name}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Category:</span> {shop.businessDetails.category}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">GST Number:</span> {shop.businessDetails.gstNumber || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">PAN Number:</span> {shop.businessDetails.panNumber || 'N/A'}
                  </p>
                </div>
              </div>
  
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Contact Information</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Phone:</span> {shop.contact.phone}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Email:</span> {shop.contact.email || 'N/A'}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Website:</span> {shop.contact.website || 'N/A'}
                  </p>
                </div>
              </div>
            </div>
  
            {/* Address */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Address</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm">
                  {shop.address.street}, {shop.address.landmark && `${shop.address.landmark}, `}
                  {shop.address.city}, {shop.address.state} - {shop.address.zipCode}
                </p>
                <p className="text-sm text-gray-500 mt-1">Country: {shop.address.country}</p>
              </div>
            </div>
  
            {/* Owner Information */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Owner Information</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm">
                  <span className="font-medium">Name:</span> {shop.ownerId?.profile?.firstName} {shop.ownerId?.profile?.lastName}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Email:</span> {shop.ownerId?.email}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Phone:</span> {shop.ownerId?.profile?.phone || 'N/A'}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Joined:</span> {format(new Date(shop.ownerId?.createdAt), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
  
            {/* Documents */}
            {(shop.businessDetails.gstNumber || shop.businessDetails.panNumber) && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Business Documents</h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  {shop.businessDetails.gstNumber && (
                    <p className="text-sm mb-1">
                      <span className="font-medium">GST Certificate:</span>{' '}
                      <a href="#" className="text-blue-600 hover:text-blue-800">View Document</a>
                    </p>
                  )}
                  {shop.businessDetails.panNumber && (
                    <p className="text-sm">
                      <span className="font-medium">PAN Card:</span>{' '}
                      <a href="#" className="text-blue-600 hover:text-blue-800">View Document</a>
                    </p>
                  )}
                </div>
              </div>
            )}
  
            {/* Action Buttons for Pending Shops */}
            {shop.status === 'pending' && (
              <div className="border-t border-gray-200 pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Verification Action</h4>
                <div className="flex space-x-4">
                  <button
                    onClick={() => onVerify('approved')}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                    Approve Shop
                  </button>
                  <div className="flex-1">
                    <input
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Rejection reason (required)"
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                    />
                  </div>
                  <button
                    onClick={() => {
                      if (!reason) {
                        toast.error('Please provide a rejection reason');
                        return;
                      }
                      onVerify('rejected', reason);
                    }}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700"
                  >
                    <XCircleIcon className="h-4 w-4 mr-2" />
                    Reject
                  </button>
                </div>
              </div>
            )}
  
            {/* Status History */}
            {shop.statusHistory && shop.statusHistory.length > 0 && (
              <div className="mt-6 border-t border-gray-200 pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Status History</h4>
                <div className="flow-root">
                  <ul className="-mb-8">
                    {shop.statusHistory.map((event, idx) => (
                      <li key={idx}>
                        <div className="relative pb-8">
                          {idx !== shop.statusHistory.length - 1 && (
                            <span
                              className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                              aria-hidden="true"
                            />
                          )}
                          <div className="relative flex space-x-3">
                            <div>
                              <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                                event.status === 'approved' ? 'bg-green-500' :
                                event.status === 'rejected' ? 'bg-red-500' :
                                'bg-yellow-500'
                              }`}>
                                {event.status === 'approved' ? (
                                  <CheckCircleIcon className="h-5 w-5 text-white" />
                                ) : event.status === 'rejected' ? (
                                  <XCircleIcon className="h-5 w-5 text-white" />
                                ) : (
                                  <ClockIcon className="h-5 w-5 text-white" />
                                )}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                              <div>
                                <p className="text-sm text-gray-500">
                                  {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                                  {event.reason && (
                                    <span className="font-medium text-gray-700">
                                      {' '} - {event.reason}
                                    </span>
                                  )}
                                </p>
                              </div>
                              <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                <time dateTime={event.timestamp}>
                                  {format(new Date(event.timestamp), 'MMM dd, yyyy')}
                                </time>
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
  
  export default AdminShops;