// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  CheckCircleIcon,
  XCircleIcon,
  EyeIcon,
  MapPinIcon,
  BuildingStorefrontIcon,
  ClockIcon,
  NoSymbolIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  PhoneIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';

function AdminShops() {
  const [selectedShop, setSelectedShop] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">Pending Review</span>;
      case 'approved':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Approved</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-700 border border-red-200">Rejected</span>;
      case 'suspended':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800 border border-orange-200">Suspended</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-secondary-100 text-secondary-800 border border-secondary-200">{status}</span>;
    }
  };

  const filteredShops = data?.shops?.filter(shop => {
    const searchString = `${shop.name} ${shop.ownerId?.email} ${shop.businessDetails?.category}`.toLowerCase();
    return searchString.includes(searchQuery.toLowerCase());
  });

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="h-16 bg-secondary-200 rounded-xl"></div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-10">
      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-secondary-900 mb-2">Shop Management</h1>
        <p className="text-secondary-500 text-sm">
          Overview, verify, and filter registered shops across the platform.
        </p>
      </motion.div>

      {/* Filters & Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/80 backdrop-blur-xl shadow-sm rounded-2xl p-4 border border-secondary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap gap-2">
          {['pending', 'approved', 'rejected'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors capitalize ${
                filter === f
                  ? f === 'pending' ? 'bg-amber-100 text-amber-800' 
                    : f === 'approved' ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-800'
                  : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              {f} {f === 'pending' ? `(${data?.pendingCount || 0})` : ''}
            </button>
          ))}
        </div>

        <div className="relative">
           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
             <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
           </div>
           <input
             type="text"
             placeholder="Search shops..."
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             className="block w-full pl-10 pr-3 py-2 border border-secondary-200 rounded-lg leading-5 bg-white placeholder-secondary-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-shadow"
           />
        </div>
      </motion.div>

      {/* Shops List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-4"
      >
        {filteredShops?.length === 0 ? (
          <div className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center">
            <BuildingStorefrontIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-secondary-900 mb-2">No Shops Found</h3>
            <p className="text-secondary-500">
              We couldn't find any shops matching your current filters and search criteria.
            </p>
          </div>
        ) : (
          filteredShops?.map((shop, index) => (
            <motion.div
              key={shop._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden group"
            >
              <div className="p-3.5 sm:p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
                <div className="flex items-start sm:items-center flex-1 space-x-5">
                  <div className="flex-shrink-0">
                    <div className="h-14 w-14 rounded-2xl bg-primary-50 border border-primary-100 flex items-center justify-center text-primary-600 text-xl font-bold uppercase">
                      {shop.name[0]}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-1">
                      <h3 className="text-lg font-bold text-secondary-900 truncate group-hover:text-primary-600 transition-colors">
                        {shop.name}
                      </h3>
                      {getStatusBadge(shop.status)}
                    </div>
                    <div className="flex items-center text-sm text-secondary-500">
                      <MapPinIcon className="h-4 w-4 mr-1 text-secondary-400 shrink-0" />
                      <span className="truncate">
                        {shop.address?.city}, {shop.address?.state}
                      </span>
                    </div>
                    
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                       <div className="flex items-center text-secondary-600">
                         <span className="font-semibold mr-1 uppercase tracking-wider text-[10px] text-secondary-400">Owner:</span>
                         <span className="truncate">{shop.ownerId?.email}</span>
                       </div>
                       <div className="flex items-center text-secondary-600">
                         <span className="font-semibold mr-1 uppercase tracking-wider text-[10px] text-secondary-400">Category:</span>
                         <span className="capitalize w-max">{shop.businessDetails?.category}</span>
                       </div>
                       <div className="flex items-center text-secondary-600">
                         <span className="font-semibold mr-1 uppercase tracking-wider text-[10px] text-secondary-400">Reg:</span>
                         <span>{format(new Date(shop.createdAt), 'MMM dd, yyyy')}</span>
                       </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 sm:pl-6 sm:border-l border-secondary-100 shrink-0">
                   <button
                     onClick={() => setSelectedShop(shop)}
                     className="flex items-center px-4 py-2 bg-primary-50 text-primary-700 font-semibold text-sm rounded-xl hover:bg-primary-600 hover:text-white transition-colors"
                   >
                     <EyeIcon className="h-4 w-4 mr-1.5" />
                     View Details
                   </button>
                </div>
              </div>

              {/* Quick action buttons for pending shops inline (optional representation) */}
              {shop.status === 'pending' && (
                <div className="bg-amber-50/50 px-6 py-3 border-t border-amber-100 flex items-center justify-end space-x-3">
                  <span className="text-xs font-semibold text-amber-600 mr-auto uppercase tracking-wider flex items-center">
                     <ClockIcon className="h-4 w-4 mr-1" /> Needs Verification
                  </span>
                  <button
                    onClick={() => {
                      const reason = window.prompt('Please provide rejection reason (required):');
                      if (reason?.trim()) {
                        verifyShopMutation.mutate({ shopId: shop._id, status: 'rejected', reason });
                      } else if (reason !== null) {
                         toast.error('Rejection reason is required.');
                      }
                    }}
                    className="inline-flex items-center px-3 py-1.5 border border-red-200 text-xs font-bold rounded-lg text-red-700 bg-white hover:bg-red-50 transition-colors"
                  >
                    <XCircleIcon className="h-4 w-4 mr-1" /> Reject
                  </button>
                  <button
                    onClick={() => {
                        if(window.confirm(`Are you sure you want to approve ${shop.name}?`)) {
                           verifyShopMutation.mutate({ shopId: shop._id, status: 'approved', reason: 'Approved by admin' });
                        }
                    }}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-bold rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    <CheckCircleIcon className="h-4 w-4 mr-1" /> Approve
                  </button>
                </div>
              )}
            </motion.div>
          ))
        )}
      </motion.div>

      {/* Shop Details Modal */}
      <AnimatePresence>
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
      </AnimatePresence>
    </div>
  );
}

// Shop Details Modal
function ShopDetailsModal({ shop, onClose, onVerify }) {
  const [reason, setReason] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         exit={{ opacity: 0 }}
         className="absolute inset-0 bg-secondary-900/40 backdrop-blur-sm" 
         onClick={onClose} 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative z-10 shadow-xl"
      >
        <div className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-secondary-100 px-6 py-4 flex justify-between items-center z-20">
          <div>
             <h3 className="text-xl font-bold text-secondary-900 flex items-center">
               <BuildingStorefrontIcon className="h-6 w-6 mr-2 text-primary-500" />
               Shop Overview
             </h3>
             <p className="text-sm font-medium text-secondary-500">{shop.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-secondary-400 hover:text-secondary-600 transition-colors p-1 bg-secondary-50 rounded-full hover:bg-secondary-100"
          >
            <XCircleIcon className="h-7 w-7" />
          </button>
        </div>

        <div className="px-8 py-6 space-y-5 sm:space-y-8">
          {/* Top Section Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
            <div className="space-y-4 sm:space-y-6">
               <div>
                  <h4 className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-2 border-b border-secondary-100 pb-1">Business Credentials</h4>
                  <div className="bg-secondary-50 rounded-xl p-3.5 sm:p-5 border border-secondary-100 space-y-4">
                    <div>
                      <p className="text-xs text-secondary-500 font-medium">Registered Name</p>
                      <p className="text-base font-semibold text-secondary-900">{shop.name}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-secondary-500 font-medium">Category</p>
                        <p className="text-sm font-semibold text-secondary-900 capitalize px-2 py-0.5 bg-white border border-secondary-200 rounded inline-block">{shop.businessDetails?.category}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary-500 font-medium">Status</p>
                        <span className={`inline-block mt-0.5 px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${
                           shop.status === 'approved' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                           shop.status === 'pending' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                           'bg-red-100 text-red-800 border border-red-200'
                        }`}>
                           {shop.status}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-secondary-500 font-medium flex items-center"><DocumentTextIcon className="h-3.5 w-3.5 mr-1"/>GSTIN</p>
                        <p className="text-sm font-mono font-medium text-secondary-900">{shop.businessDetails?.gstNumber || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-secondary-500 font-medium flex items-center"><DocumentTextIcon className="h-3.5 w-3.5 mr-1"/>PAN</p>
                        <p className="text-sm font-mono font-medium text-secondary-900">{shop.businessDetails?.panNumber || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
               </div>

               <div>
                 <h4 className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-2 border-b border-secondary-100 pb-1">Owner Profile</h4>
                 <div className="bg-primary-50/50 rounded-xl p-3.5 sm:p-5 border border-primary-100/50">
                    <p className="text-base font-bold text-secondary-900 mb-3">
                       {shop.ownerId?.profile?.firstName} {shop.ownerId?.profile?.lastName}
                    </p>
                    <div className="space-y-2">
                       <p className="text-sm font-medium text-secondary-700 flex items-center">
                          <EnvelopeIcon className="h-4 w-4 mr-2 text-primary-500" />
                          {shop.ownerId?.email}
                       </p>
                       <p className="text-sm font-medium text-secondary-700 flex items-center">
                          <PhoneIcon className="h-4 w-4 mr-2 text-primary-500" />
                          {shop.ownerId?.profile?.phone || 'Not Provided'}
                       </p>
                       <p className="text-xs text-secondary-500 mt-2 block pt-2 border-t border-primary-100">
                          Joined on {format(new Date(shop.ownerId?.createdAt || Date.now()), 'MMM dd, yyyy')}
                       </p>
                    </div>
                 </div>
               </div>
            </div>

            <div className="space-y-4 sm:space-y-6">
               <div>
                  <h4 className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-2 border-b border-secondary-100 pb-1">Primary Location</h4>
                  <div className="bg-white rounded-xl p-3.5 sm:p-5 border border-secondary-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-5">
                       <MapPinIcon className="h-24 w-24" />
                    </div>
                    <div className="relative z-10 space-y-1">
                       <p className="text-secondary-900 font-medium leading-relaxed">
                         {shop.address?.street}
                       </p>
                       {shop.address?.landmark && (
                         <p className="text-secondary-600 text-sm">Landmark: {shop.address.landmark}</p>
                       )}
                       <p className="text-secondary-900 font-semibold">
                         {shop.address?.city}, {shop.address?.state} {shop.address?.zipCode}
                       </p>
                       <p className="text-secondary-500 text-sm mt-2 font-medium">{shop.address?.country}</p>
                    </div>
                  </div>
               </div>

               <div>
                  <h4 className="text-xs font-bold text-secondary-400 uppercase tracking-wider mb-2 border-b border-secondary-100 pb-1">Public Contact Info</h4>
                  <div className="bg-secondary-50 rounded-xl p-3.5 sm:p-5 border border-secondary-100 grid grid-cols-2 gap-4">
                     <div>
                        <p className="text-xs text-secondary-500 font-medium uppercase tracking-wider">Phone</p>
                        <p className="text-sm font-semibold text-secondary-900">{shop.contact?.phone}</p>
                     </div>
                     <div>
                        <p className="text-xs text-secondary-500 font-medium uppercase tracking-wider">Email</p>
                        <p className="text-sm font-semibold text-secondary-900">{shop.contact?.email || 'N/A'}</p>
                     </div>
                     {shop.contact?.website && (
                       <div className="col-span-2">
                          <p className="text-xs text-secondary-500 font-medium uppercase tracking-wider">Website</p>
                          <a href={shop.contact.website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary-600 hover:underline">
                            {shop.contact.website}
                          </a>
                       </div>
                     )}
                  </div>
               </div>
            </div>
          </div>

          {/* Verification Timeline / History */}
          {shop.statusHistory && shop.statusHistory.length > 0 && (
            <div className="mt-8 pt-8 border-t border-secondary-100">
              <h4 className="text-base font-bold text-secondary-900 mb-6">Status History Timeline</h4>
              <div className="flow-root">
                <ul className="-mb-8">
                  {shop.statusHistory.map((event, idx) => (
                    <li key={idx}>
                      <div className="relative pb-8">
                        {idx !== shop.statusHistory.length - 1 && (
                          <span
                            className="absolute top-5 left-5 -ml-px h-full w-0.5 bg-secondary-200"
                            aria-hidden="true"
                          />
                        )}
                        <div className="relative flex items-start space-x-4">
                          <div className="relative">
                            <span className={`h-10 w-10 rounded-full flex items-center justify-center ring-8 ring-white shadow-sm ${
                              event.status === 'approved' ? 'bg-emerald-100' :
                              event.status === 'rejected' ? 'bg-red-100' :
                              'bg-amber-100'
                            }`}>
                              {event.status === 'approved' ? (
                                <CheckCircleIcon className="h-6 w-6 text-emerald-600" />
                              ) : event.status === 'rejected' ? (
                                <XCircleIcon className="h-6 w-6 text-red-600" />
                              ) : (
                                <ClockIcon className="h-6 w-6 text-amber-600" />
                              )}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 py-1.5 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-white border border-secondary-100 p-4 rounded-xl shadow-sm">
                            <div className="mb-2 sm:mb-0">
                              <p className="text-sm font-bold text-secondary-900 capitalize">
                                Application {event.status}
                              </p>
                              {event.reason && (
                                <p className="text-sm text-secondary-600 mt-1">
                                  <span className="font-medium text-secondary-500 mr-1">Reason:</span>
                                  {event.reason}
                                </p>
                              )}
                            </div>
                            <div className="text-left sm:text-right text-xs font-semibold text-secondary-400 whitespace-nowrap bg-secondary-50 px-2.5 py-1 rounded inline-block">
                              <time dateTime={event.timestamp}>
                                {format(new Date(event.timestamp), 'MMM dd, yyyy • hh:mm a')}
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

        {/* Action Buttons for Pending Shops */}
        {shop.status === 'pending' && (
          <div className="sticky bottom-0 bg-white/95 backdrop-blur-xl border-t border-secondary-200 px-6 py-5 z-20">
            <h4 className="text-sm font-bold text-secondary-900 mb-3 uppercase tracking-wider flex items-center">
              <ShieldCheckIcon className="h-5 w-5 mr-1.5 text-primary-500" /> Admin Action Required
            </h4>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Include a reason (required for rejection)..."
                  className="block w-full rounded-xl border-secondary-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm py-3 px-4 transition-shadow bg-secondary-50"
                />
              </div>
              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => {
                    if (!reason.trim()) {
                      toast.error('Please provide a specific rejection reason in the input field above.');
                      return;
                    }
                    onVerify('rejected', reason);
                  }}
                  className="flex items-center justify-center px-6 py-3 border border-red-200 text-sm font-bold rounded-xl text-red-600 hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm bg-white"
                >
                  <NoSymbolIcon className="h-5 w-5 mr-2" />
                  Decline
                </button>
                <button
                  onClick={() => onVerify('approved', reason || 'Verified and approved by admin')}
                  className="flex items-center justify-center px-8 py-3 border border-transparent text-sm font-bold rounded-xl shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-emerald-600/20"
                >
                  <CheckCircleIcon className="h-5 w-5 mr-2" />
                  Approve Registration
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default AdminShops;

