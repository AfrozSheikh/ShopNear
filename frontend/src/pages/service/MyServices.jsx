import React, { useState, useEffect } from 'react';
import { localDateString } from '../../utils/bookingHelpers';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import { servicesApi } from '../../api/services';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonText, SkeletonScreen } from '../../components/ui/Skeleton';
import SmartImage from '../../components/ui/SmartImage';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench,
} from 'react-icons/fa6';

const CATEGORY_ICONS = {
  salon: FaScissors, repair: FaWrench, tailoring: FaShirt, electrical: FaBolt,
  plumbing: FaDroplet, cleaning: FaBroom, tutoring: FaBook, healthcare: FaHeartPulse,
  fitness: FaDumbbell, photography: FaCamera, other: FaScrewdriverWrench,
};

const ServiceTileSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-secondary-100 bg-white shadow-sm">
      <Skeleton rounded="rounded-none" className="h-36 w-full" />
    <div className="p-3.5 sm:p-5">
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Skeleton rounded="rounded-xl" className="h-10 w-10 shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton rounded="rounded-full" className="h-6 w-14" />
      </div>
      <SkeletonText lines={2} className="mb-3" />
      <div className="flex items-center justify-between border-t border-secondary-100 pt-3">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="flex gap-2">
          <Skeleton rounded="rounded-lg" className="h-8 w-8" />
          <Skeleton rounded="rounded-lg" className="h-8 w-8" />
        </div>
      </div>
    </div>
  </div>
);

const ServicesSkeleton = () => (
  <SkeletonScreen label="Loading your services">
    <div>
      <div className="mb-5 flex items-center justify-between sm:mb-8">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-3.5 w-56 max-w-full" />
        </div>
        <Skeleton rounded="rounded-xl" className="h-10 w-20 sm:w-36" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => <ServiceTileSkeleton key={i} />)}
      </div>
    </div>
  </SkeletonScreen>
);

const MyServices = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await servicesApi.getMyServices({ limit: 100 });
      setServices(res.data.services || []);
    } catch {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (serviceId) => {
    if (!window.confirm('Delete this service? This cannot be undone.')) return;
    try {
      setDeletingId(serviceId);
      await servicesApi.deleteService(serviceId);
      setServices((prev) => prev.filter((s) => s._id !== serviceId));
      toast.success('Service deleted');
    } catch {
      toast.error('Failed to delete service');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <ServicesSkeleton />;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-5 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">My Services</h1>
          <p className="text-secondary-500 text-sm mt-1">
            {services.length} service{services.length !== 1 ? 's' : ''} — manage what you offer to customers
          </p>
        </div>
        <Link
          to="/dashboard/create-service"
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary-600 to-pink-600 text-white rounded-xl hover:opacity-90 font-semibold shadow-sm shadow-primary-500/20 transition-all"
        >
          <PlusIcon className="h-5 w-5" />
          <span className="hidden sm:inline">Add Service</span>
          <span className="sm:hidden">Add</span>
        </Link>
      </div>

      {services.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-24 bg-white rounded-2xl border border-secondary-100"
        >
          <div className="flex items-center justify-center mb-4 text-secondary-300">
            <FaScrewdriverWrench size={52} />
          </div>
          <h3 className="text-xl font-semibold text-secondary-700 mb-2">No Services Yet</h3>
          <p className="text-secondary-500 mb-6 max-w-sm mx-auto">
            Add the services you offer — salon, repair, tutoring, cleaning, and more. No shop needed.
          </p>
          <Link
            to="/dashboard/create-service"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-pink-600 text-white rounded-xl hover:opacity-90 font-semibold"
          >
            <PlusIcon className="h-5 w-5" />
            Add Your First Service
          </Link>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {services.map((service) => {
            const Icon = CATEGORY_ICONS[service.categoryDetails?.icon || service.category] || FaScrewdriverWrench;
            const price = service.discountPrice && service.discountPrice < service.basePrice
              ? service.discountPrice
              : service.basePrice;
            return (
              <motion.div
                key={service._id}
                whileHover={{ y: -2 }}
                className="bg-white border border-secondary-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                {/* Image banner */}
                {service.images?.[0]?.url && (
                  <SmartImage
                    src={resolveImageUrl(service.images[0].url)}
                    alt={service.name}
                    fallback={PLACEHOLDERS.service}
                    background="bg-secondary-100"
                    className="w-full h-36"
                  />
                )}
                <div className="p-3.5 sm:p-5">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center text-primary-500 shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-secondary-900">{service.name}</h3>
                      <span className="text-xs text-secondary-500">
                        {service.categoryDetails?.name || service.category} •{' '}
                        {service.items?.length ? `${service.items.length} services` : `${service.durationMinutes} min`}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${service.isActive ? 'bg-green-100 text-green-700' : 'bg-secondary-100 text-secondary-500'}`}>
                      {service.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {service.status === 'unverified' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-700 whitespace-nowrap">
                        Pending Review
                      </span>
                    )}
                    {service.status === 'rejected' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-red-100 text-red-700 whitespace-nowrap">
                        Rejected
                      </span>
                    )}
                    {service.status === 'suspended' && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-red-100 text-red-700 whitespace-nowrap">
                        Suspended
                      </span>
                    )}
                  </div>
                </div>

                {service.description && (
                  <p className="text-sm text-secondary-500 mb-3 line-clamp-2">{service.description}</p>
                )}

                {service.status === 'rejected' && service.statusReason && (
                  <div className="bg-red-50 p-2.5 rounded-xl border border-red-100 mb-3">
                    <span className="text-[9px] font-extrabold text-red-500 uppercase tracking-widest block mb-0.5">Rejection Reason</span>
                    <p className="text-xs font-semibold text-red-800 leading-tight">{service.statusReason}</p>
                  </div>
                )}

                {(() => {
                  const today = localDateString();
                  const upcoming = (service.bookingClosedDates || []).filter((d) => d.date >= today);
                  if (!upcoming.length) return null;
                  const closedToday = upcoming.some((d) => d.date === today);
                  return (
                    <p className="mb-3 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700">
                      {closedToday ? 'Bookings closed today' : 'Bookings closed'}
                      {upcoming.length > (closedToday ? 1 : 0) &&
                        ` · ${upcoming.length} upcoming day${upcoming.length > 1 ? 's' : ''}`}
                    </p>
                  );
                })()}

                {/* Shop tag or Standalone badge */}
                <div className="mb-3">
                  {service.shop ? (
                    <span className="inline-flex items-center gap-1 text-xs bg-primary-50 text-primary-600 px-2 py-0.5 rounded-full font-medium">
                      🏪 {service.shop.name}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs bg-primary-50 text-primary-600 px-2 py-0.5 rounded-full font-medium">
                      ✦ Standalone
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-secondary-100">
                  <div>
                    <span className="font-bold text-primary-600">
                      {service.items?.length > 1 && <span className="text-xs font-semibold">from </span>}₹{price.toLocaleString('en-IN')}
                    </span>
                    {service.discountPrice && service.discountPrice < service.basePrice && (
                      <span className="text-xs text-secondary-400 line-through ml-2">
                        ₹{service.basePrice.toLocaleString('en-IN')}
                      </span>
                    )}
                    <p className="text-xs text-secondary-400 mt-0.5">{service.totalBookings} bookings</p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/dashboard/edit-service/${service._id}`}
                      className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(service._id)}
                      disabled={deletingId === service._id}
                      className="p-2 text-secondary-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyServices;
