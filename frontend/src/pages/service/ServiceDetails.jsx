import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeftIcon,
  ShareIcon,
  HeartIcon,
  StarIcon,
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
  CalendarDaysIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { servicesApi } from '../../api/services';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { calculateDistance } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom, FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench, FaWhatsapp } from 'react-icons/fa6';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23f3e8ff"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%239333ea">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return url;
};

const SERVICE_CATEGORY_ICONS = {
  salon: FaScissors, repair: FaWrench, tailoring: FaShirt, electrical: FaBolt,
  plumbing: FaDroplet, cleaning: FaBroom, tutoring: FaBook, healthcare: FaHeartPulse,
  fitness: FaDumbbell, photography: FaCamera, other: FaScrewdriverWrench,
};

const ServiceDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { location: userLocation } = useLocation();

  const [service, setService] = useState(null);
  const [shop, setShop] = useState(null);
  const [relatedServices, setRelatedServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);

  useEffect(() => {
    fetchServiceDetails();
  }, [id]);

  useEffect(() => {
    if (shop && userLocation) {
      const dist = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        shop.location.coordinates[1],
        shop.location.coordinates[0]
      );
      setDistance(dist);
    }
  }, [shop, userLocation]);

  const fetchServiceDetails = async () => {
    try {
      setLoading(true);
      const svcRes = await servicesApi.getService(id);
      const serviceData = svcRes.data.service;
      setService(serviceData);

      // Shop is populated in the response
      const shopData = serviceData.shop;
      setShop(shopData);

      // Fetch related services from same shop
      if (shopData?._id) {
        try {
          const relatedRes = await servicesApi.getShopServices(shopData._id, { limit: 6 });
          setRelatedServices((relatedRes.data?.services || []).filter((s) => s._id !== id));
        } catch {
          // ignore
        }
      }
    } catch (error) {
      toast.error('Failed to load service details');
      navigate('/shops');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: service.name,
        text: `Book "${service.name}" on ShopNear`,
        url: window.location.href,
      });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const handleWhatsApp = () => {
    if (!shop?.contactNumber) return;
    const phone = shop.contactNumber.replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Hi! I'm interested in your service "${service.name}" listed on ShopNear. Could you share more details?`
    );
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const handleBookNow = () => {
    if (!isAuthenticated) {
      toast.error('Please login to book an appointment');
      navigate('/login', { state: { from: `/services/${id}` } });
      return;
    }
    navigate(`/book/${shop._id}/${service._id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="h-96 bg-secondary-200 rounded-2xl"></div>
              <div className="space-y-4">
                <div className="h-8 bg-secondary-200 rounded w-3/4"></div>
                <div className="h-4 bg-secondary-200 rounded w-1/2"></div>
                <div className="h-4 bg-secondary-200 rounded w-2/3"></div>
                <div className="h-12 bg-secondary-200 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!service || !shop) return null;

  const images = service.images?.length > 0 ? service.images : [{ url: null }];
  const effectivePrice =
    service.discountPrice && service.discountPrice < service.basePrice
      ? service.discountPrice
      : service.basePrice;
  const hasDiscount = service.discountPrice && service.discountPrice < service.basePrice;

  const serviceTypeBadge = {
    home_service: { label: 'Home Service', cls: 'bg-orange-100 text-orange-700' },
    visit_shop: { label: 'Visit Shop', cls: 'bg-blue-100 text-blue-700' },
    both: { label: 'Both', cls: 'bg-green-100 text-green-700' },
  };
  const typeBadge = serviceTypeBadge[service.serviceType] || serviceTypeBadge.visit_shop;

  return (
    <div className="min-h-screen bg-secondary-50 py-8">
      <div className="container-custom">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-secondary-600 hover:text-primary-600 mb-6 transition-colors"
        >
          <ChevronLeftIcon className="h-5 w-5 mr-1" />
          Back
        </button>

        <div className="grid lg:grid-cols-2 gap-10">
          {/* Image Gallery */}
          <div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-2xl overflow-hidden mb-4 shadow-lg bg-purple-50 aspect-[4/3] relative"
            >
              <img
                src={getImageUrl(images[selectedImage]?.url)}
                alt={service.name}
                className="w-full h-full object-cover"
                onError={(e) => { e.target.src = PLACEHOLDER_IMAGE; }}
              />
              {/* Category icon overlay */}
              {!images[selectedImage]?.url && (
                <div className="absolute inset-0 flex items-center justify-center text-purple-300 opacity-30">
                  {React.createElement(SERVICE_CATEGORY_ICONS[service.category] || FaScrewdriverWrench, { size: 80 })}
                </div>
              )}
            </motion.div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`border-2 rounded-xl overflow-hidden transition-all ${
                      selectedImage === index ? 'border-primary-600 shadow-md' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={getImageUrl(image.url)}
                      alt={`${service.name} ${index + 1}`}
                      className="w-full h-20 object-cover"
                      onError={(e) => { e.target.src = PLACEHOLDER_IMAGE; }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Service Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Header */}
            <div>
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-purple-600">{React.createElement(SERVICE_CATEGORY_ICONS[service.category] || FaScrewdriverWrench, { size: 20 })}</span>
                    <span className="text-xs font-semibold text-purple-600 uppercase tracking-wider capitalize bg-purple-50 px-2 py-0.5 rounded-full">
                      {service.category}
                    </span>
                  </div>
                  <h1 className="text-3xl font-bold text-secondary-900">{service.name}</h1>
                </div>
                <div className="flex space-x-2 shrink-0">
                  <button
                    onClick={handleShare}
                    className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
                  >
                    <ShareIcon className="h-5 w-5" />
                  </button>
                  <button className="p-2 text-secondary-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors">
                    <HeartIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Rating */}
              {service.rating > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star}>
                        {star <= Math.round(service.rating) ? (
                          <StarIconSolid className="h-4 w-4 text-yellow-400" />
                        ) : (
                          <StarIcon className="h-4 w-4 text-yellow-300" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-secondary-500">
                    {service.rating.toFixed(1)} ({service.totalRatings || 0} reviews)
                  </span>
                  {service.totalBookings > 0 && (
                    <span className="text-xs text-secondary-400">• {service.totalBookings} booked</span>
                  )}
                </div>
              )}

              {/* Badges */}
              <div className="flex flex-wrap gap-2">
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${typeBadge.cls}`}>
                  {typeBadge.label}
                </span>
                {service.tags?.map((tag) => (
                  <span key={tag} className="text-xs px-3 py-1 rounded-full bg-secondary-100 text-secondary-600">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Price & Duration */}
            <div className="border-y border-secondary-100 py-5">
              <div className="flex items-end gap-3 mb-2">
                <span className="text-4xl font-extrabold text-primary-600">
                  ₹{effectivePrice.toLocaleString('en-IN')}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-lg text-secondary-400 line-through mb-1">
                      ₹{service.basePrice.toLocaleString('en-IN')}
                    </span>
                    <span className="mb-1 text-sm font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      {Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100)}% OFF
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-4 text-sm text-secondary-500">
                <div className="flex items-center gap-1">
                  <ClockIcon className="h-4 w-4" />
                  <span>{service.durationMinutes} min duration</span>
                </div>
              </div>
            </div>

            {/* Description */}
            {service.description && (
              <div>
                <h3 className="font-semibold text-secondary-900 mb-2">About this service</h3>
                <p className="text-secondary-600 leading-relaxed">{service.description}</p>
              </div>
            )}

            {/* Book Now Button */}
            <button
              onClick={handleBookNow}
              className="w-full flex items-center justify-center gap-2 py-4 bg-primary-600 text-white font-bold text-lg rounded-xl hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/20"
            >
              <CalendarDaysIcon className="h-6 w-6" />
              Book Appointment
            </button>

            {/* WhatsApp */}
            <button
              onClick={handleWhatsApp}
              className="w-full flex items-center justify-center gap-2 py-3 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition-colors"
            >
              <FaWhatsapp size={20} />
              Talk on WhatsApp
            </button>

            {/* Shop Info Card */}
            <Link
              to={`/shops/${shop._id}`}
              className="block bg-white rounded-2xl p-5 border border-secondary-100 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                <img
                  src={getImageUrl(shop.images?.[0]?.url)}
                  alt={shop.name}
                  className="w-16 h-16 object-cover rounded-xl border border-secondary-100"
                  onError={(e) => { e.target.src = PLACEHOLDER_IMAGE; }}
                />
                <div className="flex-1">
                  <h3 className="font-bold text-secondary-900 hover:text-primary-600 transition-colors">
                    {shop.name}
                  </h3>
                  {shop.address && (
                    <div className="flex items-center text-sm text-secondary-500 mt-1 gap-1">
                      <MapPinIcon className="h-4 w-4 shrink-0" />
                      <span>{shop.address.city}, {shop.address.state}</span>
                    </div>
                  )}
                  {distance && (
                    <p className="text-sm text-primary-600 font-medium mt-1">{distance} km away</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  {shop.rating > 0 && (
                    <div className="flex items-center gap-1">
                      <StarIconSolid className="h-4 w-4 text-yellow-400" />
                      <span className="text-sm font-bold">{shop.rating.toFixed(1)}</span>
                    </div>
                  )}
                  <a
                    href={`tel:${shop.contactNumber}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 text-primary-600 text-sm font-medium mt-1 hover:underline"
                  >
                    <PhoneIcon className="h-4 w-4" />
                    Call
                  </a>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>

        {/* Related Services */}
        {relatedServices.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-secondary-900 mb-6">More services from this shop</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedServices.map((s) => {
                const ep =
                  s.discountPrice && s.discountPrice < s.basePrice
                    ? s.discountPrice
                    : s.basePrice;
                return (
                  <motion.div
                    key={s._id}
                    whileHover={{ y: -3 }}
                    className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all"
                  >
                    <div className="h-36 bg-purple-50 relative overflow-hidden">
                      {s.images?.[0]?.url ? (
                        <img
                          src={getImageUrl(s.images[0].url)}
                          alt={s.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = PLACEHOLDER_IMAGE; }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-purple-300 opacity-30">
                          {React.createElement(SERVICE_CATEGORY_ICONS[s.category] || FaScrewdriverWrench, { size: 48 })}
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-secondary-900 truncate">{s.name}</h3>
                      <p className="text-xs text-secondary-400 mt-1 capitalize">{s.category} · {s.durationMinutes} min</p>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-primary-600 font-extrabold text-lg">
                          ₹{ep.toLocaleString('en-IN')}
                        </span>
                        <Link
                          to={`/services/${s._id}`}
                          className="text-sm font-semibold text-primary-600 hover:underline"
                        >
                          View →
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceDetails;
