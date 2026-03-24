import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  UserCircleIcon,
  NoSymbolIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { adminApi } from '../../api/admin';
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
  const [statusFilter, setStatusFilter] = useState('pending');

  useEffect(() => {
    fetchShops();
  }, [statusFilter]);

  const fetchShops = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getAllShops({ status: statusFilter });
      setShops(response.data.shops);
    } catch (error) {
      toast.error('Failed to load shops');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (shopId) => {
    try {
      await shopsApi.verifyShop(shopId, { status: SHOP_STATUS.APPROVED });
      toast.success('Shop approved successfully');
      fetchShops();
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
      fetchShops();
      setShowRejectModal(false);
      setShowDetailsModal(false);
      setRejectReason('');
    } catch (error) {
      toast.error('Failed to reject shop');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="h-24 bg-secondary-200 rounded-2xl"></div>
             <div className="h-24 bg-secondary-200 rounded-2xl"></div>
             <div className="h-24 bg-secondary-200 rounded-2xl"></div>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">Shop Management</h1>
        <p className="text-secondary-500 text-sm mb-6">
          Review, verify, and manage all business registrations across the platform.
        </p>

        {/* Tabs */}
        <div className="flex space-x-2 border-b border-secondary-200 mb-8 overflow-x-auto custom-scrollbar">
          {['pending', 'approved', 'rejected', 'all'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-6 py-3 text-sm font-bold capitalize transition-all border-b-2 whitespace-nowrap ${
                statusFilter === tab
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-secondary-500 hover:text-secondary-700 hover:border-secondary-300'
              }`}
            >
              {tab} Shops
            </button>
          ))}
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-secondary-500 mb-1">Pending Review</p>
            <p className="text-3xl font-bold text-amber-600">{shops.length}</p>
          </div>
          <div className="bg-amber-100 p-3 rounded-xl border border-amber-200">
             <ClockIcon className="h-6 w-6 text-amber-600" />
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-center justify-between opacity-50">
          <div>
            <p className="text-sm font-medium text-secondary-500 mb-1">Approved Today</p>
            <p className="text-3xl font-bold text-emerald-600">0</p>
          </div>
          <div className="bg-emerald-100 p-3 rounded-xl border border-emerald-200">
             <CheckCircleIcon className="h-6 w-6 text-emerald-600" />
          </div>
        </div>
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-center justify-between opacity-50">
          <div>
            <p className="text-sm font-medium text-secondary-500 mb-1">Rejected Today</p>
            <p className="text-3xl font-bold text-red-600">0</p>
          </div>
          <div className="bg-red-100 p-3 rounded-xl border border-red-200">
             <XCircleIcon className="h-6 w-6 text-red-600" />
          </div>
        </div>
      </motion.div>

      {/* Shops List */}
      <h2 className="text-xl font-semibold text-secondary-900 mt-8 mb-4 capitalize">{statusFilter} Shops</h2>
      
      {shops.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
        >
          <div className="bg-emerald-50 p-6 rounded-full border-4 border-emerald-100 mb-6">
            <CheckCircleIcon className="h-16 w-16 text-emerald-500" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900 mb-2">No Shops Found</h3>
          <p className="text-secondary-500 max-w-sm">
            There are no shops matching the current status filter.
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
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 group"
            >
              <div className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  {/* Shop Info Container */}
                  <div className="flex items-start sm:items-center space-x-5 flex-1">
                    <img
                      src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                      alt={shop.name}
                      className="w-20 h-20 sm:w-16 sm:h-16 object-cover rounded-xl border border-secondary-200 flex-shrink-0"
                    />
                    <div>
                      <h3 className="font-bold text-lg text-secondary-900 group-hover:text-primary-600 transition-colors">{shop.name}</h3>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5">
                        <p className="text-sm font-medium text-secondary-600 flex items-center">
                          <MapPinIcon className="h-4 w-4 mr-1 text-secondary-400" />
                          {shop.address?.city}, {shop.address?.state}
                        </p>
                        <span className="hidden sm:inline text-secondary-300">•</span>
                        <p className="text-sm text-secondary-500 flex items-center">
                          <UserCircleIcon className="h-4 w-4 mr-1 text-secondary-400" />
                          {shop.owner?.fullName}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Status Container */}
                  <div className="flex items-center space-x-4 lg:pl-6 lg:border-l border-secondary-100">
                    {shop.status === 'pending' && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                        <ClockIcon className="h-4 w-4 mr-1.5" />
                        Pending Review
                      </span>
                    )}
                    {shop.status === 'approved' && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                        <CheckCircleIcon className="h-4 w-4 mr-1.5" />
                        Approved
                      </span>
                    )}
                    {shop.status === 'rejected' && (
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-red-100 text-red-800 border border-red-200 shrink-0">
                        <XCircleIcon className="h-4 w-4 mr-1.5" />
                        Rejected
                      </span>
                    )}
                    <button
                      onClick={() => {
                        setSelectedShop(shop);
                        setShowDetailsModal(true);
                      }}
                      className="px-5 py-2.5 bg-primary-50 text-primary-700 font-semibold rounded-xl hover:bg-primary-600 hover:text-white transition-colors flex items-center shrink-0"
                    >
                      <EyeIcon className="h-5 w-5 mr-1.5" />
                      Review Details
                    </button>
                  </div>
                </div>

                {/* Quick Info Bar */}
                <div className="mt-6 pt-4 border-t border-secondary-100 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
                  <div>
                    <p className="text-secondary-400 uppercase tracking-wider text-xs font-semibold mb-1">Business Category</p>
                    <p className="font-semibold text-secondary-900 capitalize">{shop.businessCategory}</p>
                  </div>
                  <div>
                    <p className="text-secondary-400 uppercase tracking-wider text-xs font-semibold mb-1">GST Number</p>
                    <p className="font-semibold text-secondary-900">{shop.gstNumber || 'Not provided'}</p>
                  </div>
                  <div>
                    <p className="text-secondary-400 uppercase tracking-wider text-xs font-semibold mb-1">Contact Phone</p>
                    <p className="font-semibold text-secondary-900 flex items-center">
                      {shop.contactNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-secondary-400 uppercase tracking-wider text-xs font-semibold mb-1">Registered On</p>
                    <p className="font-semibold text-secondary-900">{formatDate(shop.createdAt, 'MMM dd, yyyy')}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Shop Details Modal */}
      <AnimatePresence>
        {showDetailsModal && selectedShop && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-secondary-900/40 backdrop-blur-sm" 
               onClick={() => setShowDetailsModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative z-10 shadow-xl"
            >
              {/* Modal Header */}
              <div className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-secondary-100 px-8 py-5 flex justify-between items-center z-20">
                <div>
                  <h2 className="text-2xl font-bold text-secondary-900 mb-1">Application Review</h2>
                  <p className="text-sm text-secondary-500 font-medium">{selectedShop.name}</p>
                </div>
                <div className="flex items-center space-x-4">
                   {selectedShop?.status === 'pending' && (
                     <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-wider">
                       Pending
                     </span>
                   )}
                   {selectedShop?.status === 'approved' && (
                     <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
                       Approved
                     </span>
                   )}
                   {selectedShop?.status === 'rejected' && (
                     <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200 uppercase tracking-wider">
                       Rejected
                     </span>
                   )}
                   <button
                     onClick={() => setShowDetailsModal(false)}
                     className="text-secondary-400 hover:text-secondary-700 transition-colors p-2 hover:bg-secondary-50 rounded-full"
                   >
                     <XCircleIcon className="h-7 w-7" />
                   </button>
                </div>
              </div>

              <div className="p-8 space-y-8">
                {/* Shop Images */}
                {selectedShop.images && selectedShop.images.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold text-secondary-900 uppercase tracking-wider mb-4 flex items-center">
                       <DocumentTextIcon className="h-5 w-5 mr-2 text-primary-500" />
                       Verification Images
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {selectedShop.images.map((img, idx) => (
                        <div key={idx} className="relative aspect-video group rounded-xl overflow-hidden border border-secondary-200">
                           <img
                             src={img.url}
                             alt={`Proof ${idx + 1}`}
                             className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                           />
                           <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                             <span className="text-xs text-white font-medium">Image {idx + 1}</span>
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-8">
                   {/* Left Column */}
                   <div className="space-y-8">
                     {/* Basic Information */}
                     <div className="bg-secondary-50 p-6 rounded-xl border border-secondary-100">
                       <h3 className="text-sm font-bold text-secondary-900 uppercase tracking-wider mb-4 flex items-center border-b border-secondary-200 pb-3">
                         <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Business Details
                       </h3>
                       <div className="space-y-4">
                         <div>
                           <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Registered Shop Name</p>
                           <p className="text-base font-medium text-secondary-900 mt-1">{selectedShop.name}</p>
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Category</p>
                              <p className="text-base font-medium text-secondary-900 capitalize mt-1 border border-secondary-200 bg-white px-2 py-0.5 rounded inline-block">{selectedShop.businessCategory}</p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">GST Number</p>
                              <p className="text-base font-mono font-medium text-secondary-900 mt-1">{selectedShop.gstNumber || 'N/A'}</p>
                            </div>
                         </div>
                         {selectedShop.description && (
                           <div>
                             <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Description</p>
                             <p className="text-sm text-secondary-700 mt-1 bg-white p-3 rounded-lg border border-secondary-100 leading-relaxed">{selectedShop.description}</p>
                           </div>
                         )}
                       </div>
                     </div>

                     {/* Address */}
                     <div className="bg-secondary-50 p-6 rounded-xl border border-secondary-100">
                       <h3 className="text-sm font-bold text-secondary-900 uppercase tracking-wider mb-4 flex items-center border-b border-secondary-200 pb-3">
                         <MapPinIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Location
                       </h3>
                       <div className="bg-white p-4 rounded-lg border border-secondary-100">
                          <p className="text-sm font-medium text-secondary-800 leading-relaxed whitespace-pre-wrap">{selectedShop.address?.fullAddress}</p>
                          <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center justify-between text-xs text-secondary-500 font-medium">
                             <span>City: {selectedShop.address?.city}</span>
                             <span>State: {selectedShop.address?.state}</span>
                          </div>
                       </div>
                     </div>
                   </div>

                   {/* Right Column */}
                   <div className="space-y-8">
                     {/* Owner Information */}
                     <div className="bg-secondary-50 p-6 rounded-xl border border-secondary-100">
                       <h3 className="text-sm font-bold text-secondary-900 uppercase tracking-wider mb-4 flex items-center border-b border-secondary-200 pb-3">
                         <UserCircleIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Owner Credentials
                       </h3>
                       <div className="space-y-4">
                         <div>
                           <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Full Legal Name</p>
                           <p className="text-base font-medium text-secondary-900 mt-1">{selectedShop.owner?.fullName}</p>
                         </div>
                         <div className="grid grid-cols-1 gap-4">
                            <div>
                              <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Associated Email</p>
                              <p className="text-sm font-medium text-secondary-900 mt-1 flex items-center">
                                <EnvelopeIcon className="h-4 w-4 mr-2 text-secondary-400" />
                                {selectedShop.owner?.email}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Phone</p>
                              <p className="text-sm font-medium text-secondary-900 mt-1 flex items-center">
                                <PhoneIcon className="h-4 w-4 mr-2 text-secondary-400" />
                                {selectedShop.owner?.phone}
                              </p>
                            </div>
                         </div>
                       </div>
                     </div>

                     {/* Contact Information */}
                     <div className="bg-secondary-50 p-6 rounded-xl border border-secondary-100">
                       <h3 className="text-sm font-bold text-secondary-900 uppercase tracking-wider mb-4 flex items-center border-b border-secondary-200 pb-3">
                         <PhoneIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Public Contact Details
                       </h3>
                       <div className="space-y-4">
                         <div className="grid grid-cols-2 gap-4">
                           <div>
                             <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Primary Phone</p>
                             <p className="text-sm font-medium text-secondary-900 mt-1">{selectedShop.contactNumber}</p>
                           </div>
                           {selectedShop.alternateNumber && (
                             <div>
                               <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Alt Phone</p>
                               <p className="text-sm font-medium text-secondary-900 mt-1">{selectedShop.alternateNumber}</p>
                             </div>
                           )}
                         </div>
                         {selectedShop.email && (
                           <div>
                             <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Public Email</p>
                             <p className="text-sm font-medium text-secondary-900 mt-1">{selectedShop.email}</p>
                           </div>
                         )}
                       </div>
                     </div>
                   </div>
                </div>
              </div>

              {/* Action Buttons - Sticky Footer */}
              {selectedShop.status === 'pending' ? (
                <div className="sticky bottom-0 bg-secondary-50/90 backdrop-blur-xl border-t border-secondary-200 px-8 py-5 flex items-center justify-end space-x-4 z-20">
                  <button
                    onClick={() => {
                      setShowDetailsModal(false);
                      setShowRejectModal(true);
                    }}
                    className="px-6 py-2.5 bg-white border border-red-200 text-red-600 font-semibold rounded-xl hover:bg-red-50 hover:border-red-300 transition-colors flex items-center shadow-sm"
                  >
                    <XCircleIcon className="h-5 w-5 mr-2" />
                    Reject Application
                  </button>
                  <button
                    onClick={() => handleApprove(selectedShop._id)}
                    className="px-8 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-600/20 flex items-center"
                  >
                    <CheckCircleIcon className="h-5 w-5 mr-2" />
                    Approve Application
                  </button>
                </div>
              ) : (
                <div className="sticky bottom-0 bg-secondary-50/90 backdrop-blur-xl border-t border-secondary-200 px-8 py-5 flex items-center justify-end space-x-4 z-20">
                  <span className="text-secondary-500 text-sm font-medium mr-4">Status is already finalized.</span>
                  {selectedShop.status === 'rejected' && selectedShop.statusReason && (
                    <div className="mr-auto text-sm bg-white p-2 rounded border border-red-200 text-red-700">
                      <strong>Reason:</strong> {selectedShop.statusReason}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm" 
               onClick={() => {
                 setShowRejectModal(false);
                 setRejectReason('');
               }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl max-w-md w-full relative z-10 shadow-2xl overflow-hidden"
            >
              <div className="p-6">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                  <NoSymbolIcon className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-center text-secondary-900 mb-2">Reject Application</h3>
                <p className="text-secondary-500 text-center text-sm mb-6">
                  You are about to reject the registration for <span className="font-semibold text-secondary-700">{selectedShop?.name}</span>. This action cannot be undone.
                </p>
                
                <div>
                  <label className="block text-sm font-semibold text-secondary-900 mb-2">
                    Reason for Rejection <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows="4"
                    className="w-full text-sm p-3 border border-secondary-300 rounded-xl focus:ring-1 focus:ring-red-500 focus:border-red-500 transition-shadow resize-none"
                    placeholder="Provide specific feedback on why this application does not meet the requirements..."
                    required
                  />
                  <p className="text-xs text-secondary-400 mt-2">This reason will be included in the email sent to the applicant.</p>
                </div>
              </div>
              
              <div className="bg-secondary-50 px-6 py-4 border-t border-secondary-100 flex items-center justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason('');
                  }}
                  className="px-4 py-2 text-sm font-semibold text-secondary-700 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 shadow-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReject(selectedShop?._id)}
                  disabled={!rejectReason.trim()}
                  className="px-4 py-2 text-sm font-bold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  Confirm Rejection
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ShopsVerification;