import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { DemoNoticeBanner } from '../../components/demo/DemoBadge';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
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
  UserCircleIcon,
  CheckBadgeIcon,
  ArrowUpOnSquareIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid, HeartIcon as HeartSolid } from '@heroicons/react/24/solid';
import { servicesApi } from '../../api/services';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, serviceSchema } from '../../seo/schema';
import { serviceMeta } from '../../seo/metadata';
import { serviceCategoryLink } from '../../seo/links';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { useCityPage } from '../../hooks/useCityPage';
import CompareButton from '../../components/compare/CompareButton';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useLocation } from '../../context/LocationContext';
import { calculateDistance } from '../../utils/helpers';
import toast from 'react-hot-toast';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, SkeletonText } from '../../components/ui/Skeleton';
import { PLACEHOLDERS, getServiceImage } from '../../utils/imageUrl';
import ItemUnavailable from '../../components/seo/ItemUnavailable';
import {
  FaScissors, FaWrench, FaShirt, FaBolt, FaDroplet, FaBroom,
  FaBook, FaHeartPulse, FaDumbbell, FaCamera, FaScrewdriverWrench, FaWhatsapp,
} from 'react-icons/fa6';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#f3e8ff"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#9333ea">No Image</text></svg>'
);

const CATEGORY_ICONS = {
  salon: FaScissors, repair: FaWrench, tailoring: FaShirt, electrical: FaBolt,
  plumbing: FaDroplet, cleaning: FaBroom, tutoring: FaBook, healthcare: FaHeartPulse,
  fitness: FaDumbbell, photography: FaCamera, other: FaScrewdriverWrench,
};

const SERVICE_TYPE_BADGE = {
  home_service: { label: 'Home Service', cls: 'bg-orange-100 text-orange-700' },
  visit_shop:   { label: 'Visit Shop',   cls: 'bg-primary-100 text-primary-700' },
  both:         { label: 'Visit or Home', cls: 'bg-green-100 text-green-700' },
};

const img = (url) => (url && (url.startsWith('data:') || url.startsWith('http')) ? url : url ? url : PLACEHOLDER);

const ServiceDetails = () => {
  const { id } = useParams();
  const ai = useAiContent('service', id);
  const navigate = useNavigate();
  const { requireCustomer } = useCustomerAction();
  const { location: userLocation } = useLocation();

  const [service, setService] = useState(null);
  const [relatedServices, setRelatedServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => { fetchService(); }, [id]);

  useEffect(() => {
    if (service?.shop?.location && userLocation) {
      setDistance(calculateDistance(
        userLocation.lat, userLocation.lng,
        service.shop.location.coordinates[1],
        service.shop.location.coordinates[0]
      ));
    }
  }, [service, userLocation]);

  const fetchService = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await servicesApi.getService(id);
      const svc = res.data.service;
      setService(svc);

      // Related services — from same shop or same category
      try {
        if (svc.shop?._id) {
          const rel = await servicesApi.getShopServices(svc.shop._id, { limit: 6 });
          setRelatedServices((rel.data?.services || []).filter(s => s._id !== id));
        } else {
          const rel = await servicesApi.getAllServices({ category: svc.category, limit: 6 });
          setRelatedServices((rel.data?.services || []).filter(s => s._id !== id).slice(0, 4));
        }
      } catch { /* non-critical */ }
    } catch (error) {
      // Shown as "no longer available" (noindex) instead of redirecting.
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: service.name, text: `Book "${service.name}" on Buyntra`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
    }
  };

  const handleWhatsApp = (contactNumber) => {
    const phone = contactNumber?.replace(/\D/g, '');
    if (!phone) return;
    const msg = encodeURIComponent(`Hi! I'm interested in your service "${service.name}" listed on Buyntra.`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const handleBook = () => {
    if (isDemoItem(service)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to book')) return;
    if (service.shop?._id) {
      navigate(`/book/${service.shop._id}/${service._id}`);
    } else {
      navigate(`/book/service/${service._id}`);
    }
  };

  const handleBookRelated = (s) => {
    if (!requireCustomer('Please login to book')) return;
    navigate(s.shop?._id ? `/book/${s.shop._id}/${s._id}` : `/book/service/${s._id}`);
  };

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) {
    return <ServiceDetailsSkeleton onBack={() => navigate(-1)} />;
  }

  if (loadError) return <ItemUnavailable kind="service" error={loadError} onRetry={fetchService} />;
  if (!service) return null;

  const shop    = service.shop   || null;   // may be null for standalone services
  const owner   = service.owner  || null;
  const images  = service.images?.length > 0 ? service.images : [{ url: null }];
  const effectivePrice = service.discountPrice && service.discountPrice < service.basePrice
    ? service.discountPrice : service.basePrice;
  const hasDiscount = service.discountPrice && service.discountPrice < service.basePrice;
  const menu = service.items || [];
  const hasMenu = menu.length > 0;
  const typeBadge = SERVICE_TYPE_BADGE[service.serviceType] || SERVICE_TYPE_BADGE.visit_shop;
  const categoryIconKey = service.categoryDetails?.icon || service.category;
  const CatIcon = CATEGORY_ICONS[categoryIconKey] || FaScrewdriverWrench;

  // Contact — service's own fields take priority, then shop, then owner
  const contactNumber = service.contactNumber || shop?.contactNumber || owner?.contactNumber || owner?.phone || null;
  const contactEmail  = service.email || shop?.email || owner?.email || null;
  const contactName   = shop?.name || owner?.fullName || 'Provider';

  // Location — service's own location takes priority over shop's
  const geoLocation = service.location?.coordinates?.length === 2
    ? service.location.coordinates
    : shop?.location?.coordinates?.length === 2
      ? shop.location.coordinates
      : null;

  // Address — service's own address takes priority
  const displayAddress = service.address || shop?.address || null;
  const isPublicService = service.isActive !== false && service.status === 'approved'
    && (!shop || (shop.status === 'approved' && shop.isActive !== false)) && !isDemoItem(service);
  const serviceCity = displayAddress?.city;
  // One trail for the visible breadcrumbs and the structured data.
  const serviceCrumbs = [
    { name: 'Home', to: '/' },
    { name: 'Services', to: '/services' },
    serviceCategoryLink(service),
    shop?._id && { name: shop.name, to: `/shops/${shop._id}` },
    { name: service.name },
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-secondary-50">
      <Seo
        {...serviceMeta({
          service,
          shop,
          providerName: !shop && owner?.fullName ? owner.fullName : null,
          city: serviceCity,
          price: effectivePrice,
          categoryName: service.categoryDetails?.name,
          indexable: isPublicService,
          ai: ai.data,
        })}
        jsonLd={isPublicService ? [
          serviceSchema(service, {
            price: effectivePrice,
            shop,
            providerName: !shop && owner?.fullName ? owner.fullName : null,
            city: serviceCity,
          }),
          breadcrumbSchema(serviceCrumbs, `/services/${service._id}`),
        ] : undefined}
      />
      <DemoNoticeBanner item={service} />
      <div className="container-custom py-8">

        {/* Back + breadcrumb trail */}
        <div className="flex items-center gap-4 mb-6 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center shrink-0 text-secondary-600 hover:text-primary-600 transition-colors font-medium"
          >
            <ChevronLeftIcon className="h-5 w-5 mr-1" />
            Back
          </button>
          <Breadcrumbs
            items={serviceCrumbs}
            className="hidden sm:block flex-1"
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-10">

          {/* ── Left: Image gallery ───────────────────────────────────────────── */}
          <div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="rounded-2xl overflow-hidden mb-4 shadow-lg bg-primary-50 aspect-[4/3] relative"
            >
              <SmartImage
                src={img(images[selectedImage]?.url)}
                alt={service.name}
                fallback={PLACEHOLDER}
                fit="contain"
                background="bg-primary-50"
                className="absolute inset-0"
              />
              {!images[selectedImage]?.url && (
                <div className="absolute inset-0 flex items-center justify-center text-primary-200">
                  <CatIcon size={80} />
                </div>
              )}
            </motion.div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((image, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    aria-label={`Show photo ${i + 1} of ${service.name}`}
                    aria-pressed={selectedImage === i}
                    className={`border-2 rounded-xl overflow-hidden transition-all ${selectedImage === i ? 'border-primary-600 shadow-md' : 'border-transparent'}`}
                  >
                    <SmartImage src={img(image.url)} alt="" fallback={PLACEHOLDER} backdrop={false} className="w-full h-20" />
                  </button>
                ))}
              </div>
            )}

            {/* Provider info card (desktop) */}
            <div className="hidden lg:block mt-6">
              <ProviderCard shop={shop} owner={owner} distance={distance} contactNumber={contactNumber} contactEmail={contactEmail} displayAddress={displayAddress} geoLocation={geoLocation} onWhatsApp={handleWhatsApp} />
            </div>
          </div>

          {/* ── Right: Service info ───────────────────────────────────────────── */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4 sm:space-y-6">

            {/* Header */}
            <div>
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-primary-600"><CatIcon size={18} /></span>
                  <span className="text-xs font-semibold text-primary-600 uppercase tracking-wider bg-primary-50 px-2 py-0.5 rounded-full">
                    {service.categoryDetails?.name || service.category}
                  </span>
                  {!shop && (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      Independent Provider
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900">{service.name}</h1>
              </div>

              {/* Rating */}
              {service.rating > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex">
                    {[1,2,3,4,5].map(s => (
                      <span key={s}>{s <= Math.round(service.rating)
                        ? <StarIconSolid className="h-4 w-4 text-yellow-400" />
                        : <StarIcon className="h-4 w-4 text-yellow-300" />}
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
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${typeBadge.cls}`}>{typeBadge.label}</span>
                {service.tags?.map(tag => (
                  <span key={tag} className="text-xs px-3 py-1 rounded-full bg-secondary-100 text-secondary-600">{tag}</span>
                ))}
              </div>
            </div>

            {/* Price & Duration */}
            <div className="border-y border-secondary-100 py-5">
              <div className="flex items-end gap-3 mb-2">
                {hasMenu && <span className="text-sm font-semibold text-secondary-500 mb-1.5">from</span>}
                <span className="text-4xl font-extrabold text-primary-600">₹{effectivePrice.toLocaleString('en-IN')}</span>
                {hasDiscount && (
                  <>
                    <span className="text-lg text-secondary-400 line-through mb-1">₹{service.basePrice.toLocaleString('en-IN')}</span>
                    <span className="mb-1 text-sm font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                      {Math.round(((service.basePrice - service.discountPrice) / service.basePrice) * 100)}% OFF
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1 text-sm text-secondary-500">
                <ClockIcon className="h-4 w-4" />
                <span>{hasMenu ? `${menu.length} service${menu.length > 1 ? 's' : ''} · from ${service.durationMinutes} min` : `${service.durationMinutes} min duration`}</span>
              </div>
            </div>

            {/* Menu of services bookable together */}
            {hasMenu && (
              <div>
                <h3 className="font-semibold text-secondary-900 mb-1">Services offered</h3>
                <p className="text-xs text-secondary-500 mb-3">Pick one or more when booking — they&apos;re done in a single appointment.</p>
                <ul className="divide-y divide-secondary-100 rounded-2xl border border-secondary-100">
                  {menu.map((it) => {
                    const itemDiscount = it.discountPrice !== undefined && it.discountPrice !== null && it.discountPrice < it.basePrice;
                    return (
                      <li key={it._id} className="flex items-start justify-between gap-3 p-3 sm:p-4">
                        <div className="min-w-0">
                          <p className="font-medium text-secondary-900">{it.name}</p>
                          {it.description && <p className="text-xs text-secondary-500 mt-0.5">{it.description}</p>}
                          <p className="text-xs text-secondary-400 mt-0.5 flex items-center gap-1">
                            <ClockIcon className="h-3.5 w-3.5" /> {it.durationMinutes} min
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-primary-600">₹{(itemDiscount ? it.discountPrice : it.basePrice).toLocaleString('en-IN')}</p>
                          {itemDiscount && <p className="text-xs text-secondary-400 line-through">₹{it.basePrice.toLocaleString('en-IN')}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Description */}
            {service.description && (
              <div>
                <h3 className="font-semibold text-secondary-900 mb-2">About this service</h3>
                <p className="text-secondary-600 leading-relaxed">{service.description}</p>
              </div>
            )}

            {/* What's included / highlights */}
            <div className="bg-primary-50 rounded-2xl p-3.5 sm:p-5 space-y-2">
              {[
                { icon: CheckBadgeIcon, text: hasMenu ? `Book ${menu.length > 1 ? 'any combination' : 'it'} in one appointment` : `${service.durationMinutes}-minute session` },
                { icon: CheckBadgeIcon, text: typeBadge.label },
                service.totalBookings > 0 && { icon: CheckBadgeIcon, text: `${service.totalBookings} happy customers` },
              ].filter(Boolean).map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-primary-800">
                  <item.icon className="h-4 w-4 text-primary-500 shrink-0" />
                  {item.text}
                </div>
              ))}
            </div>

            {/* CTA buttons */}
            <button
              onClick={handleBook}
              className="w-full flex items-center justify-center gap-2 py-4 bg-primary-600 text-white font-bold text-lg rounded-xl hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/20"
            >
              <CalendarDaysIcon className="h-6 w-6" />
              Book Appointment
            </button>

            {/* Action buttons — Call, Directions, WhatsApp, Save, Share, Compare */}
            <div className="flex flex-wrap gap-2">
              {isPublicService && (
                <CompareButton type="services" item={{ id: service._id, name: service.name, image: getServiceImage(service) }} />
              )}
              {contactNumber && (
                <a
                  href={`tel:${contactNumber}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors shadow-md shadow-primary-500/20"
                >
                  <PhoneIcon className="h-4 w-4" /> Call
                </a>
              )}
              {geoLocation && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${geoLocation[1]},${geoLocation[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-secondary-200 text-secondary-700 rounded-xl font-semibold text-sm hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all"
                >
                  <MapPinIcon className="h-4 w-4" /> Directions
                </a>
              )}
              {contactNumber && (
                <button
                  onClick={() => handleWhatsApp(contactNumber)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] text-white rounded-xl font-semibold text-sm hover:bg-[#1ebe5d] transition-colors"
                >
                  <FaWhatsapp size={14} /> WhatsApp
                </button>
              )}
              <button
                onClick={() => setIsSaved(v => !v)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                  isSaved
                    ? 'bg-rose-50 text-rose-600 border border-rose-200'
                    : 'border-2 border-secondary-200 text-secondary-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                {isSaved ? <HeartSolid className="h-4 w-4" /> : <HeartIcon className="h-4 w-4" />}
                {isSaved ? 'Saved' : 'Save'}
              </button>
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-2.5 border-2 border-secondary-200 text-secondary-700 rounded-xl font-semibold text-sm hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all"
              >
                <ArrowUpOnSquareIcon className="h-4 w-4" /> Share
              </button>
            </div>

            {/* Provider card (mobile) */}
            <div className="lg:hidden">
              <ProviderCard shop={shop} owner={owner} distance={distance} contactNumber={contactNumber} contactEmail={contactEmail} displayAddress={displayAddress} geoLocation={geoLocation} onWhatsApp={handleWhatsApp} />
            </div>
          </motion.div>
        </div>

        {isPublicService && <AiContentSection data={ai.data} title="Service overview" className="mt-16 max-w-3xl" />}

        {/* Related services */}
        {relatedServices.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-secondary-900 mb-6">
              {shop ? `More services at ${shop.name}` : 'Similar services'}
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedServices.map(s => {
                const ep = s.discountPrice && s.discountPrice < s.basePrice ? s.discountPrice : s.basePrice;
                const sIconKey = s.categoryDetails?.icon || s.category;
                const SIcon = CATEGORY_ICONS[sIconKey] || FaScrewdriverWrench;
                return (
                  <motion.div key={s._id} whileHover={{ y: -3 }} className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all">
                    <div className="h-32 bg-primary-50 relative overflow-hidden flex items-center justify-center">
                      {s.images?.[0]?.url
                        ? <SmartImage src={img(s.images[0].url)} alt={s.name} fallback={PLACEHOLDER} background="bg-primary-50" className="absolute inset-0" />
                        : <SIcon size={40} className="text-primary-200" />
                      }
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-secondary-900 truncate">
                        <Link to={`/services/${s._id}`} className="hover:text-primary-600 transition-colors">{s.name}</Link>
                      </h3>
                      <p className="text-xs text-secondary-400 mt-0.5">{s.categoryDetails?.name || s.category} · {s.durationMinutes} min</p>
                      <div className="flex items-center justify-between mt-3 mb-3">
                        <span className="text-primary-600 font-extrabold">₹{ep.toLocaleString('en-IN')}</span>
                        <Link to={`/services/${s._id}`} aria-label={`${s.name} details`} className="text-xs font-semibold text-secondary-500 hover:text-primary-600 transition-colors">Details →</Link>
                      </div>
                      <button
                        onClick={() => handleBookRelated(s)}
                        className="w-full flex items-center justify-center gap-1.5 py-2 bg-primary-600 text-white text-xs font-semibold rounded-lg hover:bg-primary-700 transition-colors"
                      >
                        <CalendarDaysIcon className="h-3.5 w-3.5" />
                        Book Now
                      </button>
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

// ── Provider card — shows shop OR standalone provider info ────────────────────
const ProviderCard = ({ shop, owner, distance, contactNumber, contactEmail, displayAddress, geoLocation, onWhatsApp }) => {
  // A shop's services are listed under the shop's city; a standalone
  // service under its own address. Only linked when that page exists.
  const cityPage = useCityPage(shop ? shop.address : displayAddress);
  if (!shop && !owner) return null;

  return (
    <div className="bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5 shadow-sm space-y-4">
      <h3 className="text-xs font-bold text-secondary-400 uppercase tracking-widest">
        {shop ? 'Shop' : 'Provider'}
      </h3>

      {shop ? (
        <Link to={`/shops/${shop._id}`} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
          <SmartImage
            src={shop.images?.[0]?.url ? img(shop.images[0].url) : 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="#e0e7ff"><rect width="64" height="64" rx="12"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="24">🏪</text></svg>')}
            alt={shop.name}
            fallback={PLACEHOLDERS.shop}
            backdrop={false}
            className="w-14 h-14 rounded-xl border border-secondary-100 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-secondary-900 truncate">{shop.name}</p>
            {(displayAddress || shop.address) && (
              <div className="flex items-center gap-1 text-sm text-secondary-500 mt-0.5">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {(displayAddress || shop.address)?.city}, {(displayAddress || shop.address)?.state}
                </span>
              </div>
            )}
            {distance && <p className="text-sm text-primary-600 font-medium mt-0.5">{distance} km away</p>}
          </div>
          {shop.rating > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <StarIconSolid className="h-4 w-4 text-yellow-400" />
              <span className="text-sm font-bold">{shop.rating.toFixed(1)}</span>
            </div>
          )}
        </Link>
      ) : (
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
            <UserCircleIcon className="h-8 w-8 text-primary-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-secondary-900">{owner?.fullName || 'Independent Provider'}</p>
            <p className="text-xs text-emerald-600 font-semibold mt-0.5">Independent service provider</p>
          </div>
        </div>
      )}

      {cityPage && (
        <Link to={cityPage.path} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:underline">
          <MapPinIcon className="h-4 w-4" /> More shops and services in {cityPage.name}
        </Link>
      )}

      {/* Contact & address details */}
      <div className="pt-1 border-t border-secondary-100 space-y-2">
        {contactNumber && (
          <a href={`tel:${contactNumber}`} className="flex items-center gap-2 text-sm text-secondary-600 hover:text-primary-600 transition-colors">
            <PhoneIcon className="h-4 w-4 shrink-0 text-secondary-400" />
            <span>{contactNumber}</span>
          </a>
        )}
        {contactEmail && (
          <a href={`mailto:${contactEmail}`} className="flex items-center gap-2 text-sm text-secondary-600 hover:text-primary-600 transition-colors truncate">
            <span className="h-4 w-4 shrink-0 text-secondary-400 text-xs">@</span>
            <span className="truncate">{contactEmail}</span>
          </a>
        )}
        {displayAddress && (
          <div className="flex items-start gap-2 text-sm text-secondary-600">
            <MapPinIcon className="h-4 w-4 shrink-0 text-secondary-400 mt-0.5" />
            <span>
              {[displayAddress.street, displayAddress.city, displayAddress.state, displayAddress.pincode].filter(Boolean).join(', ')}
            </span>
          </div>
        )}
        {geoLocation && !shop && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${geoLocation[1]},${geoLocation[0]}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:underline mt-1"
          >
            <MapPinIcon className="h-3.5 w-3.5" /> Open in Maps
          </a>
        )}
      </div>
    </div>
  );
};

export default ServiceDetails;

/* ─── Loading skeleton ─────────────────────────────────────────
   Mirrors the loaded page: Back button (usable), then the 2-column grid with
   the 4:3 gallery + provider card on the left and the header / price /
   highlights / CTA / action buttons on the right. */
const ProviderCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-secondary-100 p-3.5 sm:p-5 shadow-sm space-y-4">
    <div className="flex items-center gap-3">
      <Skeleton rounded="rounded-xl" className="h-12 w-12 shrink-0" />
      <div className="flex-1 space-y-1.5">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
    <SkeletonText lines={3} />
  </div>
);

const ServiceDetailsSkeleton = ({ onBack }) => (
  <SkeletonScreen label="Loading service" className="min-h-screen bg-secondary-50">
    <div className="container-custom py-8">
      <button
        onClick={onBack}
        className="flex items-center text-secondary-600 hover:text-primary-600 mb-6 transition-colors font-medium"
      >
        <ChevronLeftIcon className="h-5 w-5 mr-1" />
        Back
      </button>

      <div aria-hidden="true" className="grid lg:grid-cols-2 gap-10">
        <div>
          <Skeleton rounded="rounded-2xl" className="aspect-[4/3] w-full mb-4" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-xl" className="h-20 w-full" />
            ))}
          </div>
          <div className="hidden lg:block mt-6">
            <ProviderCardSkeleton />
          </div>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton rounded="rounded-full" className="h-5 w-24" />
            </div>
            <Skeleton className="h-7 sm:h-8 w-3/4 mb-3" />
            <Skeleton className="h-4 w-44 mb-3" />
            <div className="flex flex-wrap gap-2">
              <Skeleton rounded="rounded-full" className="h-6 w-24" />
              <Skeleton rounded="rounded-full" className="h-6 w-16" />
            </div>
          </div>
          <div className="border-y border-secondary-100 py-5 space-y-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-36" />
            <SkeletonText lines={3} />
          </div>
          <div className="bg-primary-50 rounded-2xl p-3.5 sm:p-5 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-1/2" />
            ))}
          </div>
          <Skeleton rounded="rounded-xl" className="h-14 w-full" />
          <div className="flex flex-wrap gap-2">
            {['w-20', 'w-28', 'w-28', 'w-20', 'w-20'].map((w, i) => (
              <Skeleton key={i} rounded="rounded-xl" className={`h-10 ${w}`} />
            ))}
          </div>
          <div className="lg:hidden">
            <ProviderCardSkeleton />
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);
