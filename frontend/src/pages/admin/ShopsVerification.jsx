import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/Page';
import SmartImage from '../../components/ui/SmartImage';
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
  ShieldCheckIcon,
  TruckIcon,
  IdentificationIcon,
  WrenchScrewdriverIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { adminApi } from '../../api/admin';
import { SHOP_STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { getShopImage, handleImageError, PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';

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

  const handleDeleteShop = async (shopId) => {
    if (window.confirm("WARNING: Deleting this shop will permanently remove the shop and ALL associated products, inventory, orders, services, appointments, and credit accounts. This action CANNOT be undone. Are you sure you want to proceed?")) {
      try {
        await adminApi.deleteShop(shopId);
        toast.success('Shop deleted successfully');
        fetchShops();
        setShowDetailsModal(false);
      } catch (error) {
        toast.error(error.response?.data?.error || 'Failed to delete shop');
      }
    }
  };

  if (loading) return <ShopsVerificationSkeleton />;

  const filteredStats = {
     pending: shops.filter(s => s.status === 'pending').length,
     approved: shops.filter(s => s.status === 'approved').length,
     rejected: shops.filter(s => s.status === 'rejected').length
  };

  return (
    <div className="pb-8">
      <PageHeader title="Shop Verification" />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 custom-scrollbar sm:mx-0 sm:px-0">
        {['pending', 'approved', 'rejected', 'all'].map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-bold capitalize transition-colors ${
                  statusFilter === tab
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-secondary-200 bg-white text-secondary-600 hover:border-primary-300'
                }`}
          >
            {tab} Shops
          </button>
        ))}
      </div>

      <div className="space-y-4 sm:space-y-6">
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6"
        >
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Awaiting Review</p>
              <p className="text-4xl font-extrabold text-amber-600">{statusFilter === 'pending' || statusFilter === 'all' ? shops.filter(s => s.status === 'pending').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center border border-amber-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <ClockIcon className="h-7 w-7 text-amber-600" />
            </div>
          </div>
          
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Approved</p>
              <p className="text-4xl font-extrabold text-emerald-600">{statusFilter === 'approved' || statusFilter === 'all' ? shops.filter(s => s.status === 'approved').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center border border-emerald-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <CheckCircleIcon className="h-7 w-7 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-400 to-rose-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Rejected</p>
              <p className="text-4xl font-extrabold text-red-600">{statusFilter === 'rejected' || statusFilter === 'all' ? shops.filter(s => s.status === 'rejected').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center border border-red-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <XCircleIcon className="h-7 w-7 text-red-600" />
            </div>
          </div>
        </motion.div>

        <div className="pt-4 flex items-center justify-between">
           <h2 className="text-xl font-extrabold text-secondary-900 capitalize flex items-center">
             {statusFilter} Registrations
           </h2>
        </div>
        
        {shops.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-secondary-50 to-white rounded-full border border-secondary-100 flex items-center justify-center mb-6 shadow-inner">
              <BuildingStorefrontIcon className="h-10 w-10 text-secondary-300" />
            </div>
            <h3 className="text-2xl font-extrabold text-secondary-900 mb-2">No Shops Found</h3>
            <p className="text-secondary-500 font-medium">
              There are no shop registrations matching the "{statusFilter}" status at this time.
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
                className="bg-white rounded-2xl border border-secondary-200 shadow-sm hover:border-primary-300 hover:shadow-lg transition-all duration-300 group overflow-hidden"
              >
                <div className="p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-6">
                    
                    {/* Shop Info Container */}
                    <div className="flex items-start sm:items-center space-x-6 flex-1">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-secondary-100 group-hover:border-primary-200 transition-colors flex-shrink-0 shadow-sm relative group/img">
                        <SmartImage
                          src={getShopImage(shop)}
                          alt={shop.name}
                          fallback={PLACEHOLDERS.shop}
                          backdrop={false}
                          className="absolute inset-0"
                        />
                        <div className="absolute inset-0 bg-secondary-900/10 group-hover/img:bg-transparent transition-colors duration-300"></div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1.5">
                           <h3 className="font-extrabold text-xl text-secondary-900 group-hover:text-primary-700 transition-colors">{shop.name}</h3>
                           {shop.status === 'pending' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-amber-100 text-amber-800 uppercase tracking-wider">Pending</span>}
                           {shop.status === 'approved' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-emerald-100 text-emerald-800 uppercase tracking-wider">Approved</span>}
                           {shop.status === 'rejected' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-red-100 text-red-800 uppercase tracking-wider">Rejected</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-200">
                            <MapPinIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            {shop.address?.city}, {shop.address?.state}
                          </p>
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-200">
                            <UserCircleIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            {shop.owner?.fullName}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-3 shrink-0 lg:pl-6 lg:border-l border-secondary-100">
                      <button
                        onClick={() => {
                          setSelectedShop(shop);
                          setShowDetailsModal(true);
                        }}
                        className="w-full lg:w-auto px-6 py-3 bg-gradient-to-r from-primary-50 to-primary-50 hover:from-primary-600 hover:to-primary-600 text-primary-700 hover:text-white font-extrabold rounded-xl transition-all flex items-center justify-center shadow-sm"
                      >
                        <EyeIcon className="h-5 w-5 mr-2" />
                        Explore Application
                      </button>
                      <Link
                        to={`/admin/shops/${shop._id}`}
                        className="px-4 py-3 bg-violet-50 hover:bg-violet-600 text-violet-700 hover:text-white font-bold rounded-xl transition-all flex items-center gap-2 shadow-sm text-sm whitespace-nowrap"
                      >
                        <WrenchScrewdriverIcon className="h-4 w-4" />
                        Orders &amp; Services
                      </Link>
                    </div>
                  </div>

                  {/* Quick Info Bar */}
                  <div className="mt-6 pt-5 bg-secondary-50/50 rounded-xl px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 text-sm border border-secondary-100/50">
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <BuildingStorefrontIcon className="h-3 w-3 mr-1" /> Category
                      </p>
                      <p className="font-extrabold text-secondary-900 capitalize truncate">{shop.businessCategory}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <DocumentTextIcon className="h-3 w-3 mr-1" /> GST Identity
                      </p>
                      <p className="font-mono font-bold text-secondary-900 truncate">{shop.gstNumber || 'Unregistered'}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <PhoneIcon className="h-3 w-3 mr-1" /> Dedicated Line
                      </p>
                      <p className="font-extrabold text-secondary-900 truncate">{shop.contactNumber}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <ClockIcon className="h-3 w-3 mr-1" /> Application Date
                      </p>
                      <p className="font-extrabold text-secondary-900 truncate">{formatDate(shop.createdAt, 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {showDetailsModal && selectedShop && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 exit={{ opacity: 0 }}
                 className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm" 
                 onClick={() => setShowDetailsModal(false)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-secondary-50 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto relative z-10 shadow-2xl flex flex-col"
              >
                {/* Modal Header */}
                <div className="sticky top-0 bg-white/80 backdrop-blur-xl border-b border-secondary-200 px-8 py-6 flex justify-between items-center z-20 shadow-sm">
                  <div>
                    <h2 className="text-2xl font-extrabold text-secondary-900 mb-1 flex items-center">
                       <ShieldCheckIcon className="h-6 w-6 mr-2 text-primary-500" />
                       Application Dossier
                    </h2>
                    <p className="text-sm text-secondary-500 font-bold ml-8">{selectedShop.name}</p>
                  </div>
                  <div className="flex items-center space-x-4">
                     {selectedShop?.status === 'pending' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-widest shadow-sm">Pending Review</span>}
                     {selectedShop?.status === 'approved' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-widest shadow-sm">Approved</span>}
                     {selectedShop?.status === 'rejected' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-200 uppercase tracking-widest shadow-sm">Rejected</span>}
                     <button
                       onClick={() => setShowDetailsModal(false)}
                       className="w-10 h-10 bg-white hover:bg-secondary-100 border border-secondary-200 rounded-full flex items-center justify-center text-secondary-500 hover:text-secondary-900 transition-colors shadow-sm"
                     >
                       <XCircleIcon className="h-6 w-6" />
                     </button>
                  </div>
                </div>

                <div className="p-3.5 sm:p-5 sm:p-8 space-y-5 sm:space-y-8 flex-1">
                  
                  {/* Shop Images Gallery */}
                  {selectedShop.images && selectedShop.images.length > 0 && (
                    <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm">
                      <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-4 flex items-center">
                         <DocumentTextIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Storefront Verification Proofs
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {selectedShop.images.map((img, idx) => (
                          <div key={idx} className="relative aspect-video group rounded-xl overflow-hidden border-2 border-secondary-100 hover:border-primary-400 transition-colors shadow-sm">
                             <SmartImage
                               src={resolveImageUrl(img.url)}
                               alt={`Proof ${idx + 1}`}
                               fallback={PLACEHOLDERS.shop}
                               className="absolute inset-0"
                               imgClassName="group-hover:scale-105"
                             />
                             <div className="absolute inset-0 bg-gradient-to-t from-secondary-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 pointer-events-none">
                               <span className="text-xs text-white font-extrabold shadow-sm">Proof #{idx + 1}</span>
                             </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-4 sm:gap-8">
                     {/* Left Column - Business Info */}
                     <div className="space-y-4 sm:space-y-6">
                       
                       {/* Basic Information */}
                       <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary-500 to-primary-600"></div>
                         <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                           <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-primary-500" />
                           Business Enterprise Details
                         </h3>
                         <div className="space-y-5">
                           <div>
                             <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Registered Entity Name</p>
                             <p className="text-lg font-extrabold text-secondary-900">{selectedShop.name}</p>
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Sector Class</p>
                                <p className="text-sm font-extrabold text-secondary-900 capitalize">{selectedShop.businessCategory}</p>
                              </div>
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Fiscal ID (GST)</p>
                                <p className="text-sm font-mono font-extrabold text-secondary-900">{selectedShop.gstNumber || 'N/A'}</p>
                              </div>
                           </div>
                           {selectedShop.description && (
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Executive Summary</p>
                               <p className="text-sm font-semibold text-secondary-700 bg-secondary-50 p-4 rounded-xl border border-secondary-100 leading-relaxed">{selectedShop.description}</p>
                             </div>
                           )}
                           {selectedShop.businessType && (
                             <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Operating Format</p>
                               <p className="text-sm font-extrabold text-secondary-900 capitalize">{selectedShop.businessType?.replace(/_/g, ' ')}</p>
                             </div>
                           )}
                         </div>
                       </div>

                       {/* Address */}
                       <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-amber-500 to-orange-500"></div>
                         <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                           <MapPinIcon className="h-5 w-5 mr-2 text-amber-500" />
                           Operational Headquarters
                         </h3>
                         <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100/50">
                            <p className="text-sm font-bold text-secondary-900 leading-relaxed">
                              {selectedShop.address?.street && `${selectedShop.address.street}, `}
                              {selectedShop.address?.city}, {selectedShop.address?.state}
                              {selectedShop.address?.pincode && ` - ${selectedShop.address.pincode}`}
                            </p>
                            <div className="mt-4 pt-4 border-t border-amber-200/50 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-extrabold text-amber-900">
                               {selectedShop.address?.street && <div className="bg-white px-3 py-2 rounded-lg shadow-sm">Street: {selectedShop.address.street}</div>}
                               <div className="bg-white px-3 py-2 rounded-lg shadow-sm">City: {selectedShop.address?.city}</div>
                               <div className="bg-white px-3 py-2 rounded-lg shadow-sm">State: {selectedShop.address?.state}</div>
                               {selectedShop.address?.pincode && <div className="bg-white px-3 py-2 rounded-lg shadow-sm">Pincode: {selectedShop.address.pincode}</div>}
                            </div>
                            {selectedShop.location?.coordinates && (
                              <div className="mt-3 pt-3 border-t border-amber-200/50">
                                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1">Pinned Location</p>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${selectedShop.location.coordinates[1]},${selectedShop.location.coordinates[0]}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-bold text-amber-800 underline hover:text-amber-900"
                                >
                                  Open shop pin in Maps
                                </a>
                              </div>
                            )}
                         </div>
                       </div>
                     </div>

                     {/* Right Column - Owner Info */}
                     <div className="space-y-4 sm:space-y-6">
                       
                       {/* Owner Information */}
                       <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary-500 to-pink-600"></div>
                         <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                           <UserCircleIcon className="h-5 w-5 mr-2 text-primary-500" />
                           Proprietor Credentials
                         </h3>
                         <div className="space-y-5">
                           <div>
                             <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Authorized Signatory</p>
                             <div className="flex items-center space-x-3 bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-pink-500 flex items-center justify-center text-white font-extrabold shadow-inner">
                                   {selectedShop.owner?.fullName?.charAt(0) || '?'}
                                </div>
                                <p className="text-base font-extrabold text-secondary-900">{selectedShop.owner?.fullName}</p>
                             </div>
                           </div>
                           <div className="grid grid-cols-1 gap-3">
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 flex items-center pl-4">
                                <EnvelopeIcon className="h-5 w-5 mr-3 text-secondary-400" />
                                <div>
                                   <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Platform Account ID</p>
                                   <p className="text-sm font-extrabold text-secondary-900 truncate">{selectedShop.owner?.email}</p>
                                </div>
                              </div>
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 flex items-center pl-4">
                                <PhoneIcon className="h-5 w-5 mr-3 text-secondary-400" />
                                <div>
                                   <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Verified Mobile</p>
                                   <p className="text-sm font-extrabold text-secondary-900">{selectedShop.owner?.phone}</p>
                                </div>
                              </div>
                           </div>
                         </div>
                       </div>

                       {/* Contact Information */}
                       <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-400 to-teal-500"></div>
                         <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                           <PhoneIcon className="h-5 w-5 mr-2 text-emerald-500" />
                           Public Customer Directory
                         </h3>
                         <div className="space-y-4">
                           <div className="grid grid-cols-2 gap-4">
                             <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                               <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1.5">Direct Line</p>
                               <p className="text-sm font-extrabold text-secondary-900">{selectedShop.contactNumber}</p>
                             </div>
                             {selectedShop.alternateNumber && (
                               <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                                 <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1.5">Secondary Line</p>
                                 <p className="text-sm font-extrabold text-secondary-900">{selectedShop.alternateNumber}</p>
                               </div>
                             )}
                           </div>
                           {selectedShop.email && (
                             <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Business Care Email</p>
                               <p className="text-sm font-extrabold text-secondary-900">{selectedShop.email}</p>
                             </div>
                           )}
                         </div>
                       </div>

                       {/* Government ID */}
                       {selectedShop.governmentId && (
                         <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                           <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-rose-400 to-red-500"></div>
                           <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                             <IdentificationIcon className="h-5 w-5 mr-2 text-rose-500" />
                             Government Identity Document
                           </h3>
                           <div className="rounded-xl overflow-hidden border-2 border-secondary-100 hover:border-rose-300 transition-colors shadow-sm">
                             <img
                               src={resolveImageUrl(typeof selectedShop.governmentId === 'string' ? selectedShop.governmentId : (selectedShop.governmentId?.url || selectedShop.governmentId?.fileUrl), PLACEHOLDERS.product)}
                               alt="Government ID"
                               className="w-full h-48 object-contain bg-secondary-50"
                               onError={handleImageError()}
                             />
                           </div>
                         </div>
                       )}
                     </div>
                  </div>

                  {/* ─── Full-Width Sections Below ─── */}

                  {/* Delivery Configuration */}
                  <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-400 to-green-500"></div>
                    <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                      <TruckIcon className="h-5 w-5 mr-2 text-emerald-500" />
                      Delivery Configuration
                    </h3>
                    {selectedShop.isDeliveryAvailable === true || selectedShop.isDeliveryAvailable === 'true' ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Status</p>
                          <p className="text-sm font-extrabold text-emerald-800">Available</p>
                        </div>
                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Delivery Radius</p>
                          <p className="text-lg font-extrabold text-emerald-800">{selectedShop.deliveryRadius || 'N/A'} km</p>
                        </div>
                        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1">Min Order</p>
                          <p className="text-lg font-extrabold text-emerald-800">₹{selectedShop.minOrderAmount || 0}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-secondary-50 p-4 rounded-xl border border-secondary-100 text-center">
                        <p className="text-sm font-bold text-secondary-500">Delivery service not offered</p>
                      </div>
                    )}
                  </div>

                  {/* Business Hours */}
                  {selectedShop.businessHours && (
                    <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-teal-400 to-cyan-500"></div>
                      <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                        <ClockIcon className="h-5 w-5 mr-2 text-teal-500" />
                        Operating Routine
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                          const h = selectedShop.businessHours[day];
                          return (
                            <div key={day} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${h && !h.closed ? 'bg-teal-50/50 border-teal-100' : 'bg-secondary-50 border-secondary-100 opacity-60'}`}>
                              <span className="font-extrabold capitalize text-sm text-secondary-900">{day}</span>
                              {h && !h.closed ? (
                                <span className="text-sm font-bold text-teal-700">{h.open} – {h.close}</span>
                              ) : (
                                <span className="text-xs font-bold text-red-500 uppercase tracking-wider">Closed</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Home Service */}
                  {selectedShop.isHomeServiceAvailable && (
                    <div className="bg-gradient-to-r from-primary-50 to-primary-50 p-4 rounded-2xl border border-primary-100 flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
                        <WrenchScrewdriverIcon className="h-5 w-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-extrabold text-primary-900 text-sm">Home / Field Service Capability</p>
                        <p className="text-xs font-medium text-primary-600/80">This shop offers on-site service at customer locations</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons - Sticky Footer */}
                {selectedShop.status === 'pending' ? (
                  <div className="sticky bottom-0 bg-white/90 backdrop-blur-xl border-t border-secondary-200 p-4 sm:p-6 flex items-center justify-between z-20 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
                    <button
                      onClick={() => handleDeleteShop(selectedShop._id)}
                      className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl transition-all flex items-center shadow-sm"
                    >
                      <TrashIcon className="h-5 w-5 mr-2" />
                      Delete Shop
                    </button>
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => {
                          setShowDetailsModal(false);
                          setShowRejectModal(true);
                        }}
                        className="px-8 py-3 bg-white border-2 border-red-200 text-red-600 font-extrabold rounded-xl hover:bg-red-50 hover:border-red-300 transition-all flex items-center shadow-sm"
                      >
                        <XCircleIcon className="h-5 w-5 mr-2" />
                        Decline Registration
                      </button>
                      <button
                        onClick={() => handleApprove(selectedShop._id)}
                        className="px-10 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold rounded-xl hover:shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center"
                      >
                        <CheckCircleIcon className="h-5 w-5 mr-2" />
                        Approve & Publish Shop
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="sticky bottom-0 bg-secondary-50/90 backdrop-blur-xl border-t border-secondary-200 p-4 sm:p-6 flex items-center justify-between z-20">
                    <div className="flex items-center justify-between w-full">
                      <div className="text-secondary-500 text-sm font-extrabold mb-4 md:mb-0 flex items-center">
                        <ShieldCheckIcon className="h-5 w-5 inline mr-1 text-secondary-400" />
                        Status finalized on platform.
                      </div>
                      <div className="flex items-center space-x-4">
                        {selectedShop.status === 'rejected' && selectedShop.statusReason && (
                          <div className="text-sm font-bold bg-red-50 p-3 rounded-xl border border-red-200 text-red-800 shadow-inner max-w-lg">
                            <span className="text-[10px] uppercase tracking-widest text-red-500 block mb-1">Stated Reason</span>
                            {selectedShop.statusReason}
                          </div>
                        )}
                        <button
                          onClick={() => handleDeleteShop(selectedShop._id)}
                          className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl transition-all flex items-center shadow-sm"
                        >
                          <TrashIcon className="h-5 w-5 mr-2" />
                          Delete Shop
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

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
                <div className="p-3.5 sm:p-5 sm:p-8">
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-to-br from-red-50 to-rose-100 border border-red-200 shadow-inner mb-6">
                    <NoSymbolIcon className="h-8 w-8 text-red-600" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-center text-secondary-900 mb-2">Decline Application</h3>
                  <p className="text-secondary-500 font-medium text-center text-sm mb-5 sm:mb-8 leading-relaxed">
                    You are about to permanently reject the registration dossier for <span className="font-extrabold text-secondary-900">{selectedShop?.name}</span>.
                  </p>
                  
                  <div className="bg-secondary-50 p-3.5 sm:p-5 rounded-2xl border border-secondary-100 shadow-inner">
                    <label className="block text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-3">
                      Deficiency Report <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows="4"
                      className="w-full text-sm font-semibold p-4 bg-white border-2 border-secondary-200 rounded-xl focus:ring-0 focus:border-red-500 transition-colors resize-none placeholder-secondary-300"
                      placeholder="Detail specific non-compliance issues or missing credentials..."
                      required
                    />
                    <p className="text-[10px] font-bold text-secondary-400 mt-3 text-center uppercase tracking-widest shadow-sm">This transcript is forwarded to the applicant.</p>
                  </div>
                </div>
                
                <div className="bg-secondary-50 px-8 py-5 border-t border-secondary-200 flex items-center justify-end space-x-4">
                  <button
                    onClick={() => {
                      setShowRejectModal(false);
                      setRejectReason('');
                    }}
                    className="px-6 py-2.5 text-sm font-extrabold text-secondary-600 bg-white border border-secondary-200 rounded-xl hover:bg-secondary-100 transition-colors shadow-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleReject(selectedShop?._id)}
                    disabled={!rejectReason.trim()}
                    className="px-6 py-2.5 text-sm font-extrabold text-white bg-gradient-to-r from-red-500 to-rose-600 rounded-xl hover:shadow-lg hover:shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
                  >
                    Finalize Rejection
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const ShopsVerificationSkeleton = () => (
  <SkeletonScreen label="Loading shop registrations">
    <div className="pb-8">
      <PageHeader title="Shop Verification" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-hidden px-4 pb-1 sm:mx-0 sm:px-0">
        {['w-32', 'w-32', 'w-32', 'w-24'].map((w, i) => (
          <Skeleton key={i} rounded="rounded-full" className={`h-9 shrink-0 ${w}`} />
        ))}
      </div>
      <div className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="h-10 w-12" />
              </div>
              <Skeleton rounded="rounded-2xl" className="h-14 w-14 shrink-0" />
            </div>
          ))}
        </div>
        <div className="pt-4">
          <Skeleton className="h-6 w-52" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-secondary-200 shadow-sm p-4 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-6">
                <div className="flex items-start sm:items-center gap-6 flex-1">
                  <Skeleton rounded="rounded-2xl" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-6 w-48" />
                      <Skeleton className="h-5 w-16" />
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Skeleton rounded="rounded-lg" className="h-7 w-32" />
                      <Skeleton rounded="rounded-lg" className="h-7 w-28" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 lg:pl-6">
                    <Skeleton rounded="rounded-xl" className="h-12 w-full lg:w-48" />
                    <Skeleton rounded="rounded-xl" className="hidden h-12 w-40 lg:block" />
                </div>
              </div>
              <div className="mt-6 rounded-xl px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 bg-secondary-50/50 border border-secondary-100/50">
                {Array.from({ length: 4 }).map((__, j) => (
                  <div key={j} className="space-y-1.5">
                    <Skeleton className="h-2.5 w-20" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

export default ShopsVerification;