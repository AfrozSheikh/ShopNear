import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHeader } from '../../components/ui/Page';
import SmartImage from '../../components/ui/SmartImage';
import {
  WrenchScrewdriverIcon,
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
  BuildingStorefrontIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { servicesApi } from '../../api/services';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
import { getServiceImage, PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';

const ServicesVerification = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('unverified');

  useEffect(() => {
    fetchServices();
  }, [statusFilter]);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getAllServices({ status: statusFilter });
      setServices(response.data.services);
    } catch (error) {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (serviceId) => {
    try {
      await servicesApi.verifyService(serviceId, { status: 'approved' });
      toast.success('Service approved successfully');
      fetchServices();
      setShowDetailsModal(false);
    } catch (error) {
      toast.error('Failed to approve service');
    }
  };

  const handleReject = async (serviceId) => {
    if (!rejectReason) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    try {
      await servicesApi.verifyService(serviceId, {
        status: 'rejected',
        reason: rejectReason,
      });
      toast.success('Service rejected successfully');
      fetchServices();
      setShowRejectModal(false);
      setShowDetailsModal(false);
      setRejectReason('');
    } catch (error) {
      toast.error('Failed to reject service');
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (window.confirm("WARNING: Deleting this service will permanently remove the service and ALL associated bookings/appointments. This action CANNOT be undone. Are you sure you want to proceed?")) {
      try {
        await adminApi.deleteService(serviceId);
        toast.success('Service deleted successfully');
        fetchServices();
        setShowDetailsModal(false);
      } catch (error) {
        toast.error(error.response?.data?.error || 'Failed to delete service');
      }
    }
  };

  if (loading) return <ServicesVerificationSkeleton />;

  return (
    <div className="pb-8">
      <PageHeader title="Service Verification" />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 custom-scrollbar sm:mx-0 sm:px-0">
        {[
          { id: 'unverified', label: 'Unverified' },
          { id: 'approved', label: 'Approved' },
          { id: 'rejected', label: 'Rejected' },
          { id: 'all', label: 'All Services' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-bold capitalize transition-colors ${
                  statusFilter === tab.id
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-secondary-200 bg-white text-secondary-600 hover:border-primary-300'
                }`}
          >
            {tab.label}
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
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Unverified (Awaiting Review)</p>
              <p className="text-4xl font-extrabold text-amber-600">{statusFilter === 'unverified' || statusFilter === 'all' ? services.filter(s => s.status === 'unverified').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center border border-amber-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <ClockIcon className="h-7 w-7 text-amber-600" />
            </div>
          </div>
          
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Approved</p>
              <p className="text-4xl font-extrabold text-emerald-600">{statusFilter === 'approved' || statusFilter === 'all' ? services.filter(s => s.status === 'approved').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 flex items-center justify-center border border-emerald-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <CheckCircleIcon className="h-7 w-7 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-100 shadow-sm flex items-start justify-between relative overflow-hidden group">
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red-400 to-rose-500 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></div>
            <div>
              <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Rejected</p>
              <p className="text-4xl font-extrabold text-red-600">{statusFilter === 'rejected' || statusFilter === 'all' ? services.filter(s => s.status === 'rejected').length : 0}</p>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-50 to-rose-100 flex items-center justify-center border border-red-200/50 shadow-inner group-hover:scale-110 transition-transform">
               <XCircleIcon className="h-7 w-7 text-red-600" />
            </div>
          </div>
        </motion.div>

        <div className="pt-4 flex items-center justify-between">
           <h2 className="text-xl font-extrabold text-secondary-900 capitalize flex items-center">
             {statusFilter === 'unverified' ? 'Unverified' : statusFilter} Services
           </h2>
        </div>
        
        {services.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-secondary-50 to-white rounded-full border border-secondary-100 flex items-center justify-center mb-6 shadow-inner">
              <WrenchScrewdriverIcon className="h-10 w-10 text-secondary-300" />
            </div>
            <h3 className="text-2xl font-extrabold text-secondary-900 mb-2">No Services Found</h3>
            <p className="text-secondary-500 font-medium">
              There are no services matching the "{statusFilter}" status at this time.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {services.map((service, index) => (
              <motion.div
                key={service._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl border border-secondary-200 shadow-sm hover:border-primary-300 hover:shadow-lg transition-all duration-300 group overflow-hidden"
              >
                <div className="p-4 sm:p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-6">
                    
                    {/* Service Info Container */}
                    <div className="flex items-start sm:items-center space-x-6 flex-1">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-secondary-100 group-hover:border-primary-200 transition-colors flex-shrink-0 shadow-sm relative group/img bg-secondary-55">
                        <SmartImage
                          src={getServiceImage(service)}
                          alt={service.name}
                          fallback={PLACEHOLDERS.service}
                          backdrop={false}
                          className="absolute inset-0"
                        />
                        <div className="absolute inset-0 bg-secondary-900/10 group-hover/img:bg-transparent transition-colors duration-300"></div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1.5">
                           <h3 className="font-extrabold text-xl text-secondary-900 group-hover:text-primary-700 transition-colors">{service.name}</h3>
                           {service.status === 'unverified' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-amber-100 text-amber-800 uppercase tracking-wider">Unverified</span>}
                           {service.status === 'approved' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-emerald-100 text-emerald-800 uppercase tracking-wider">Approved</span>}
                           {service.status === 'rejected' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-red-100 text-red-800 uppercase tracking-wider">Rejected</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-200">
                            <BriefcaseIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            {service.categoryDetails?.name || service.category}
                          </p>
                          <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-200">
                            <UserCircleIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                            {service.owner?.fullName}
                          </p>
                          {service.shop && (
                            <p className="text-sm font-bold text-secondary-600 flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-200">
                              <BuildingStorefrontIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                              Linked to Shop
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-4 shrink-0 lg:pl-6 lg:border-l border-secondary-100">
                      <button
                        onClick={() => {
                          setSelectedService(service);
                          setShowDetailsModal(true);
                        }}
                        className="w-full lg:w-auto px-6 py-3 bg-gradient-to-r from-primary-50 to-primary-50 hover:from-primary-600 hover:to-primary-600 text-primary-700 hover:text-white font-extrabold rounded-xl transition-all flex items-center justify-center shadow-sm"
                      >
                        <EyeIcon className="h-5 w-5 mr-2" />
                        Explore Application
                      </button>
                    </div>
                  </div>

                  {/* Quick Info Bar */}
                  <div className="mt-6 pt-5 bg-secondary-50/50 rounded-xl px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 text-sm border border-secondary-100/50">
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <WrenchScrewdriverIcon className="h-3 w-3 mr-1" /> Service Type
                      </p>
                      <p className="font-extrabold text-secondary-900 capitalize truncate">{service.serviceType?.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <DocumentTextIcon className="h-3 w-3 mr-1" /> {service.items?.length ? 'Price' : 'Base Price'}
                      </p>
                      <p className="font-extrabold text-secondary-900 truncate">
                        {service.items?.length ? `from ₹${service.basePrice} · ${service.items.length} services` : `₹${service.basePrice}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <ClockIcon className="h-3 w-3 mr-1" /> Duration
                      </p>
                      <p className="font-extrabold text-secondary-900 truncate">{service.durationMinutes} Mins</p>
                    </div>
                    <div>
                      <p className="text-secondary-400 uppercase tracking-widest text-[10px] font-bold mb-1 flex items-center">
                         <CalendarDaysIcon className="h-3 w-3 mr-1" /> Application Date
                      </p>
                      <p className="font-extrabold text-secondary-900 truncate">{formatDate(service.createdAt, 'MMM dd, yyyy')}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {showDetailsModal && selectedService && (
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
                       Service Application Dossier
                    </h2>
                    <p className="text-sm text-secondary-500 font-bold ml-8">{selectedService.name} ({selectedService.serviceCode})</p>
                  </div>
                  <div className="flex items-center space-x-4">
                     {selectedService?.status === 'unverified' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200 uppercase tracking-widest shadow-sm">Unverified</span>}
                     {selectedService?.status === 'approved' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 uppercase tracking-widest shadow-sm">Approved</span>}
                     {selectedService?.status === 'rejected' && <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 border border-red-200 uppercase tracking-widest shadow-sm">Rejected</span>}
                     <button
                       onClick={() => setShowDetailsModal(false)}
                       className="w-10 h-10 bg-white hover:bg-secondary-100 border border-secondary-200 rounded-full flex items-center justify-center text-secondary-500 hover:text-secondary-900 transition-colors shadow-sm"
                     >
                       <XCircleIcon className="h-6 w-6" />
                     </button>
                  </div>
                </div>

                <div className="p-3.5 sm:p-5 sm:p-8 space-y-5 sm:space-y-8 flex-1">
                  
                  {/* Service Images Gallery */}
                  {selectedService.images && selectedService.images.length > 0 && (
                    <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm">
                      <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-4 flex items-center">
                         <DocumentTextIcon className="h-5 w-5 mr-2 text-primary-500" />
                         Service Gallery Proofs
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {selectedService.images.map((img, idx) => (
                          <div key={idx} className="relative aspect-video group rounded-xl overflow-hidden border-2 border-secondary-100 hover:border-primary-400 transition-colors shadow-sm bg-secondary-100">
                             <SmartImage
                               src={resolveImageUrl(img.url)}
                               alt={`Proof ${idx + 1}`}
                               fallback={PLACEHOLDERS.service}
                               background="bg-secondary-100"
                               className="absolute inset-0"
                               imgClassName="group-hover:scale-105"
                             />
                             <div className="absolute inset-0 bg-gradient-to-t from-secondary-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 pointer-events-none">
                               <span className="text-xs text-white font-extrabold shadow-sm">Image #{idx + 1}</span>
                             </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-4 sm:gap-8">
                     {/* Left Column - Service details */}
                     <div className="space-y-4 sm:space-y-6">
                       
                       {/* Basic Information */}
                       <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                         <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary-500 to-primary-600"></div>
                         <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                           <WrenchScrewdriverIcon className="h-5 w-5 mr-2 text-primary-500" />
                           Service Specifications
                         </h3>
                         <div className="space-y-5">
                           <div>
                             <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Service Name</p>
                             <p className="text-lg font-extrabold text-secondary-900">{selectedService.name}</p>
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Category</p>
                                <p className="text-sm font-extrabold text-secondary-900">{selectedService.categoryDetails?.name || selectedService.category}</p>
                              </div>
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Service Format</p>
                                <p className="text-sm font-extrabold text-secondary-900 capitalize">{selectedService.serviceType?.replace(/_/g, ' ')}</p>
                              </div>
                           </div>
                           <div className="grid grid-cols-3 gap-3">
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 text-center">
                                <p className="text-[9px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Duration</p>
                                <p className="text-sm font-extrabold text-secondary-900">{selectedService.durationMinutes} Min</p>
                              </div>
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 text-center">
                                <p className="text-[9px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Base Price</p>
                                <p className="text-sm font-extrabold text-secondary-900">₹{selectedService.basePrice}</p>
                              </div>
                              <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 text-center">
                                <p className="text-[9px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Discount Price</p>
                                <p className="text-sm font-extrabold text-secondary-900">{selectedService.discountPrice ? `₹${selectedService.discountPrice}` : 'None'}</p>
                              </div>
                           </div>
                           {selectedService.items?.length > 0 && (
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">
                                 Services Offered ({selectedService.items.length}) — bookable together
                               </p>
                               <ul className="divide-y divide-secondary-100 rounded-xl border border-secondary-100 bg-secondary-50">
                                 {selectedService.items.map((it) => (
                                   <li key={it._id} className="flex items-start justify-between gap-3 px-4 py-2.5">
                                     <div className="min-w-0">
                                       <p className="text-sm font-bold text-secondary-900">{it.name}</p>
                                       {it.description && <p className="text-xs text-secondary-500">{it.description}</p>}
                                       <p className="text-xs text-secondary-400">{it.durationMinutes} min</p>
                                     </div>
                                     <p className="text-sm font-extrabold text-secondary-900 shrink-0">
                                       {it.discountPrice !== undefined && it.discountPrice !== null && it.discountPrice < it.basePrice ? (
                                         <>₹{it.discountPrice} <span className="text-xs font-semibold text-secondary-400 line-through">₹{it.basePrice}</span></>
                                       ) : `₹${it.basePrice}`}
                                     </p>
                                   </li>
                                 ))}
                               </ul>
                             </div>
                           )}
                           {selectedService.bookingClosedDates?.length > 0 && (
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Bookings Closed On</p>
                               <div className="flex flex-wrap gap-2">
                                 {selectedService.bookingClosedDates.map((d) => (
                                   <span key={d.date} className="bg-red-50 text-red-700 text-xs px-2.5 py-1 rounded-full font-bold border border-red-100">
                                     {d.date}{d.reason ? ` · ${d.reason}` : ''}
                                   </span>
                                 ))}
                               </div>
                             </div>
                           )}
                           {selectedService.description && (
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Description Summary</p>
                               <p className="text-sm font-semibold text-secondary-700 bg-secondary-50 p-4 rounded-xl border border-secondary-100 leading-relaxed">{selectedService.description}</p>
                             </div>
                           )}
                           {selectedService.tags?.length > 0 && (
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Search Tags</p>
                               <div className="flex flex-wrap gap-2">
                                 {selectedService.tags.map(t => (
                                   <span key={t} className="bg-primary-50 text-primary-700 text-xs px-2.5 py-1 rounded-full font-bold border border-primary-100">#{t}</span>
                                 ))}
                               </div>
                             </div>
                           )}
                         </div>
                       </div>

                       {/* Linked Shop Details */}
                       {selectedService.shop && (
                         <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                           <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-teal-400 to-cyan-500"></div>
                           <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                             <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-teal-500" />
                             Linked Storefront Details
                           </h3>
                           <div className="space-y-4">
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Shop Name</p>
                               <p className="text-base font-extrabold text-secondary-900">{selectedService.shop.name}</p>
                             </div>
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Shop Contact</p>
                               <p className="text-sm font-bold text-secondary-900">{selectedService.shop.contactNumber}</p>
                             </div>
                             <div>
                               <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Shop Address</p>
                               <p className="text-sm font-medium text-secondary-700">{selectedService.shop.address?.fullAddress || selectedService.shop.address?.street}</p>
                             </div>
                           </div>
                         </div>
                       )}
                     </div>

                     {/* Right Column - Owner & Contact Info */}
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
                                    {selectedService.owner?.fullName?.charAt(0) || '?'}
                                 </div>
                                 <p className="text-base font-extrabold text-secondary-900">{selectedService.owner?.fullName}</p>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 gap-3">
                               <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 flex items-center pl-4">
                                 <EnvelopeIcon className="h-5 w-5 mr-3 text-secondary-400" />
                                 <div>
                                    <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Platform Account ID</p>
                                    <p className="text-sm font-extrabold text-secondary-900 truncate">{selectedService.owner?.email}</p>
                                 </div>
                               </div>
                               {(selectedService.owner?.phone || selectedService.owner?.contactNumber) && (
                                 <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 flex items-center pl-4">
                                   <PhoneIcon className="h-5 w-5 mr-3 text-secondary-400" />
                                   <div>
                                      <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Verified Mobile</p>
                                      <p className="text-sm font-extrabold text-secondary-900">{selectedService.owner?.phone || selectedService.owner?.contactNumber}</p>
                                   </div>
                                 </div>
                               )}
                            </div>
                          </div>
                        </div>

                        {/* Standalone contact details (if no shop) */}
                        {(!selectedService.shop) && (
                          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-400 to-teal-500"></div>
                            <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                              <PhoneIcon className="h-5 w-5 mr-2 text-emerald-500" />
                              Standalone Contact & Headquarters
                            </h3>
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                {selectedService.contactNumber && (
                                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1.5">Direct Line</p>
                                    <p className="text-sm font-extrabold text-secondary-900">{selectedService.contactNumber}</p>
                                  </div>
                                )}
                                {selectedService.email && (
                                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1.5">Direct Email</p>
                                    <p className="text-sm font-extrabold text-secondary-900 truncate">{selectedService.email}</p>
                                  </div>
                                )}
                              </div>
                              {selectedService.address && (
                                <div className="bg-secondary-50 p-4 rounded-xl border border-secondary-100">
                                  <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1 flex items-center">
                                    <MapPinIcon className="h-3.5 w-3.5 mr-1" /> HQ Location Address
                                  </p>
                                  <p className="text-sm font-bold text-secondary-900">
                                    {selectedService.address.street && `${selectedService.address.street}, `}
                                    {selectedService.address.city}, {selectedService.address.state} - {selectedService.address.pincode}
                                  </p>
                                </div>
                              )}
                              {selectedService.location?.coordinates && (
                                <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100">
                                  <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Pinned Location</p>
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${selectedService.location.coordinates[1]},${selectedService.location.coordinates[0]}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-bold text-primary-700 underline hover:text-primary-800"
                                  >
                                    Open service pin in Maps
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Availability Hours */}
                        {selectedService.availabilityHours && (
                          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-secondary-200 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-indigo-400 to-blue-500"></div>
                            <h3 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-5 flex items-center border-b border-secondary-100 pb-3">
                              <ClockIcon className="h-5 w-5 mr-2 text-indigo-500" />
                              Custom Service Routine
                            </h3>
                            <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                              {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                                const h = selectedService.availabilityHours[day];
                                const isClosed = !h || h.closed || h.closed === 'true';
                                return (
                                  <div key={day} className={`flex items-center justify-between p-2 rounded-lg border text-xs transition-all ${!isClosed ? 'bg-indigo-50/50 border-indigo-100' : 'bg-secondary-50 border-secondary-100 opacity-60'}`}>
                                    <span className="font-extrabold capitalize text-secondary-900">{day}</span>
                                    {!isClosed ? (
                                      <span className="font-bold text-indigo-700">{h.open} – {h.close}</span>
                                    ) : (
                                      <span className="font-bold text-red-500 uppercase tracking-wider text-[10px]">Closed</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                     </div>
                  </div>
                </div>

                {/* Action Buttons - Sticky Footer */}
                {selectedService.status === 'unverified' ? (
                  <div className="sticky bottom-0 bg-white/90 backdrop-blur-xl border-t border-secondary-200 p-4 sm:p-6 flex items-center justify-between z-20 shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.05)]">
                    <button
                      onClick={() => handleDeleteService(selectedService._id)}
                      className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl transition-all flex items-center shadow-sm"
                    >
                      <TrashIcon className="h-5 w-5 mr-2" />
                      Delete Service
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
                        Decline Application
                      </button>
                      <button
                        onClick={() => handleApprove(selectedService._id)}
                        className="px-10 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-extrabold rounded-xl hover:shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center"
                      >
                        <CheckCircleIcon className="h-5 w-5 mr-2" />
                        Approve & Publish Service
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="sticky bottom-0 bg-secondary-50/90 backdrop-blur-xl border-t border-secondary-200 p-4 sm:p-6 flex items-center justify-between z-20">
                    <div className="flex items-center justify-between w-full">
                      <div className="text-secondary-500 text-sm font-extrabold mb-4 md:mb-0 flex items-center">
                        <ShieldCheckIcon className="h-5 w-5 inline mr-1 text-secondary-400" />
                        Verification status finalized on platform.
                      </div>
                      <div className="flex items-center space-x-4">
                        {selectedService.status === 'rejected' && selectedService.statusReason && (
                          <div className="text-sm font-bold bg-red-50 p-3 rounded-xl border border-red-200 text-red-800 shadow-inner max-w-lg">
                            <span className="text-[10px] uppercase tracking-widest text-red-500 block mb-1">Rejection Deficiency Reason</span>
                            {selectedService.statusReason}
                          </div>
                        )}
                        <button
                          onClick={() => handleDeleteService(selectedService._id)}
                          className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl transition-all flex items-center shadow-sm"
                        >
                          <TrashIcon className="h-5 w-5 mr-2" />
                          Delete Service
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
                  <h3 className="text-2xl font-extrabold text-center text-secondary-900 mb-2">Decline Service</h3>
                  <p className="text-secondary-500 font-medium text-center text-sm mb-5 sm:mb-8 leading-relaxed">
                    You are about to reject the service application for <span className="font-extrabold text-secondary-900">{selectedService?.name}</span>.
                  </p>
                  
                  <div className="bg-secondary-50 p-3.5 sm:p-5 rounded-2xl border border-secondary-100 shadow-inner">
                    <label className="block text-xs font-extrabold text-secondary-900 uppercase tracking-widest mb-3">
                      Deficiency Report / Reason <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows="4"
                      className="w-full rounded-xl border-secondary-200 focus:ring-red-500 focus:border-red-500 text-sm font-semibold text-secondary-800 placeholder-secondary-400 bg-white"
                      placeholder="Specify why this service is being rejected (e.g. invalid pricing, inappropriate description, incorrect contact data)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    ></textarea>
                  </div>
                </div>

                {/* Modal actions */}
                <div className="bg-secondary-50 px-8 py-5 border-t border-secondary-100 flex items-center justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowRejectModal(false);
                      setRejectReason('');
                    }}
                    className="px-5 py-2.5 bg-white border border-secondary-200 text-secondary-700 hover:text-secondary-900 font-extrabold text-sm rounded-xl transition-all shadow-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleReject(selectedService._id)}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm rounded-xl transition-all shadow-md shadow-red-500/10"
                  >
                    Confirm Rejection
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

const ServicesVerificationSkeleton = () => (
  <SkeletonScreen label="Loading services">
    <div className="pb-8">
      <PageHeader title="Service Verification" />
      <div className="-mx-4 mb-4 flex gap-2 overflow-hidden px-4 pb-1 sm:mx-0 sm:px-0">
        {['w-24', 'w-24', 'w-24', 'w-28'].map((w, i) => (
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

export default ServicesVerification;
