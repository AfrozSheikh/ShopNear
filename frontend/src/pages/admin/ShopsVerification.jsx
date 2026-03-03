import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BuildingStorefrontIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  EyeIcon,
  PhoneIcon,
  MapPinIcon,
  DocumentTextIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { SHOP_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';

const ShopsVerification = () => {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedShop, setSelectedShop] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    fetchPendingShops();
  }, []);

  const fetchPendingShops = async () => {
    try {
      setLoading(true);
      const response = await shopsApi.getPendingShops();
      setShops(response.data.shops);
    } catch (error) {
      toast.error('Failed to load pending shops');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (shopId) => {
    try {
      await shopsApi.verifyShop(shopId, { status: SHOP_STATUS.APPROVED });
      toast.success('Shop approved successfully');
      fetchPendingShops();
      setShowDetailsModal(false);
    } catch (error) {
      toast.error('Failed to approve shop');
    }
  };

  const handleReject = async (shopId) => {
    if (!rejectReason) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    try {
      await shopsApi.verifyShop(shopId, {
        status: SHOP_STATUS.REJECTED,
        reason: rejectReason,
      });
      toast.success('Shop rejected');
      fetchPendingShops();
      setShowRejectModal(false);
      setShowDetailsModal(false);
      setRejectReason('');
    } catch (error) {
      toast.error('Failed to reject shop');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-secondary-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">Shop Verification</h1>
            <p className="text-secondary-600">
              Review and verify new shop registrations
            </p>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8"
          >
            <div className="card p-4">
              <p className="text-sm text-secondary-600 mb-1">Pending Verification</p>
              <p className="text-2xl font-bold text-yellow-600">{shops.length}</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-secondary-600 mb-1">Approved Today</p>
              <p className="text-2xl font-bold text-green-600">0</p>
            </div>
            <div className="card p-4">
              <p className="text-sm text-secondary-600 mb-1">Rejected Today</p>
              <p className="text-2xl font-bold text-red-600">0</p>
            </div>
          </motion.div>

          {/* Shops List */}
          {shops.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card p-12 text-center"
            >
              <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">All Caught Up!</h3>
              <p className="text-secondary-600">
                No shops pending verification at the moment.
              </p>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {shops.map((shop, index) => (
                <motion.div
                  key={shop._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="card p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    {/* Shop Info */}
                    <div className="flex items-center space-x-4">
                      <img
                        src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                        alt={shop.name}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div>
                        <h3 className="font-semibold text-lg">{shop.name}</h3>
                        <p className="text-sm text-secondary-600">
                          {shop.address?.city}, {shop.address?.state}
                        </p>
                        <p className="text-xs text-secondary-500 mt-1">
                          Owner: {shop.owner?.fullName}
                        </p>
                      </div>
                    </div>

                    {/* Status & Actions */}
                    <div className="flex items-center space-x-3">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        Pending
                      </span>
                      <button
                        onClick={() => {
                          setSelectedShop(shop);
                          setShowDetailsModal(true);
                        }}
                        className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                      >
                        Review
                      </button>
                    </div>
                  </div>

                  {/* Quick Info */}
                  <div className="mt-4 pt-4 border-t grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-secondary-500">Category</p>
                      <p className="font-medium capitalize">{shop.businessCategory}</p>
                    </div>
                    <div>
                      <p className="text-secondary-500">GST</p>
                      <p className="font-medium">{shop.gstNumber}</p>
                    </div>
                    <div>
                      <p className="text-secondary-500">Phone</p>
                      <p className="font-medium">{shop.contactNumber}</p>
                    </div>
                    <div>
                      <p className="text-secondary-500">Registered</p>
                      <p className="font-medium">{formatDate(shop.createdAt, 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Shop Details Modal */}
      {showDetailsModal && selectedShop && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-2xl font-bold">Shop Details</h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-secondary-400 hover:text-secondary-600"
                >
                  <XCircleIcon className="h-6 w-6" />
                </button>
              </div>

              {/* Shop Images */}
              {selectedShop.images && selectedShop.images.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-semibold mb-3">Shop Images</h3>
                  <div className="grid grid-cols-4 gap-4">
                    {selectedShop.images.map((img, idx) => (
                      <img
                        key={idx}
                        src={img.url}
                        alt={`Shop ${idx + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Shop Information */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-secondary-500">Shop Name</p>
                      <p className="font-medium">{selectedShop.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Category</p>
                      <p className="font-medium capitalize">{selectedShop.businessCategory}</p>
                    </div>
                    {selectedShop.description && (
                      <div className="col-span-2">
                        <p className="text-sm text-secondary-500">Description</p>
                        <p className="text-secondary-700">{selectedShop.description}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Owner Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-secondary-500">Name</p>
                      <p className="font-medium">{selectedShop.owner?.fullName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Email</p>
                      <p className="font-medium">{selectedShop.owner?.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Phone</p>
                      <p className="font-medium">{selectedShop.owner?.phone}</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Contact Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-secondary-500">Phone</p>
                      <p className="font-medium">{selectedShop.contactNumber}</p>
                    </div>
                    {selectedShop.alternateNumber && (
                      <div>
                        <p className="text-sm text-secondary-500">Alternate Phone</p>
                        <p className="font-medium">{selectedShop.alternateNumber}</p>
                      </div>
                    )}
                    {selectedShop.email && (
                      <div>
                        <p className="text-sm text-secondary-500">Email</p>
                        <p className="font-medium">{selectedShop.email}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Address</h3>
                  <p className="text-secondary-700">{selectedShop.address?.fullAddress}</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Business Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-secondary-500">GST Number</p>
                      <p className="font-medium">{selectedShop.gstNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-secondary-500">Registration Date</p>
                      <p className="font-medium">{formatDate(selectedShop.createdAt, 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4 mt-8 pt-6 border-t">
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    setShowRejectModal(true);
                  }}
                  className="flex-1 px-4 py-2 border-2 border-red-600 text-red-600 rounded-lg hover:bg-red-50"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApprove(selectedShop._id)}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Approve
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-md w-full p-6"
          >
            <h3 className="text-xl font-bold mb-4">Reject Shop</h3>
            <p className="text-secondary-600 mb-4">
              Please provide a reason for rejecting this shop:
            </p>
            
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows="4"
              className="input-field mb-4"
              placeholder="Enter rejection reason..."
            />

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                }}
                className="flex-1 btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(selectedShop._id)}
                disabled={!rejectReason}
                className="flex-1 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                Confirm Reject
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ShopsVerification;