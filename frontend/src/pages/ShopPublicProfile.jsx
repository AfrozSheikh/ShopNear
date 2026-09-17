import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/@tanstack/react-query';
import { motion } from 'framer-motion';
import api from '../services/api';
import { format } from 'date-fns';
import ShopBusinessCardModal from '../components/shop/ShopBusinessCardModal';
import {
  MapPinIcon,
  PhoneIcon,
  EnvelopeIcon,
  ClockIcon,
  ChevronRightIcon,
  BuildingStorefrontIcon,
  SparklesIcon,
  TruckIcon,
  ShoppingBagIcon,
  ArrowLeftIcon,
  CheckBadgeIcon,
  CurrencyRupeeIcon,
  QrCodeIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { StarIcon } from '@heroicons/react/24/outline';

/* ── Rating stars ── */
const RatingStars = ({ rating }) => (
  <div className="flex items-center">
    {[1, 2, 3, 4, 5].map((star) => (
      <span key={star}>
        {star <= rating ? (
          <StarIconSolid className="h-4 w-4 text-amber-400" />
        ) : (
          <StarIcon className="h-4 w-4 text-amber-300" />
        )}
      </span>
    ))}
  </div>
);

function ShopPublicProfile() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);

  const { data: shop, isLoading } = useQuery({
    queryKey: ['public-shop', shopId],
    queryFn: async () => {
      const response = await api.get(`/shops/${shopId}`);
      return response.data;
    },
  });

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-60" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10 pb-12 space-y-6">
          <div className="bg-white rounded-2xl border border-secondary-100 p-8 animate-pulse">
            <div className="flex items-center space-x-5">
              <div className="w-20 h-20 rounded-2xl bg-secondary-200" />
              <div className="space-y-3 flex-1">
                <div className="h-6 bg-secondary-200 rounded-lg w-48" />
                <div className="h-4 bg-secondary-200 rounded-lg w-32" />
              </div>
            </div>
          </div>
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="space-y-6">
              {[1, 2].map(i => <div key={i} className="bg-white rounded-2xl h-48 animate-pulse border border-secondary-100" />)}
            </div>
            <div className="lg:col-span-2 bg-white rounded-2xl h-64 animate-pulse border border-secondary-100" />
          </div>
        </div>
      </div>
    );
  }

  /* ── Not found ── */
  if (!shop) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-secondary-100 to-secondary-200 flex items-center justify-center">
            <BuildingStorefrontIcon className="h-10 w-10 text-secondary-300" />
          </div>
          <h2 className="text-xl font-extrabold text-secondary-900 mb-2">Shop not found</h2>
          <p className="text-secondary-500 text-sm mb-6">This shop may have been removed or the link is invalid.</p>
          <motion.button
            onClick={() => navigate('/')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-primary-500/25"
          >
            Go Home
          </motion.button>
        </div>
      </div>
    );
  }

  const today = new Date().toLocaleString('en-us', { weekday: 'long' }).toLowerCase();
  const todayHours = shop.operatingHours?.find(h => h.day === today);

  return (
    <div className="min-h-screen bg-secondary-50">

      {/* ═══════════════════════════════════════════════════════════
           HERO
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-[10%] w-60 h-60 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-5 right-[12%] w-80 h-80 bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute top-1/3 right-[8%] w-48 h-48 bg-pink-500/10 rounded-full blur-2xl animate-float-delay" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 relative z-10">
          <motion.button
            onClick={() => navigate(-1)}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center text-white/60 hover:text-white text-sm font-medium mb-6 transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-1.5" /> Back
          </motion.button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-20 pb-12 space-y-6">

        {/* ═══════════════════════════════════════════════════════════
             SHOP HEADER CARD
           ═══════════════════════════════════════════════════════════ */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
        >
          <div className="p-6 md:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              {/* Avatar */}
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-extrabold shadow-xl ring-4 ring-white flex-shrink-0">
                {shop.name[0]}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-secondary-900">{shop.name}</h1>
                  {shop.isVerified && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wider">
                      <CheckBadgeIcon className="h-3 w-3 mr-0.5" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-sm text-secondary-500 mt-0.5">{shop.businessDetails.category}</p>
                {shop.description && (
                  <p className="text-sm text-secondary-600 mt-3 leading-relaxed max-w-2xl">{shop.description}</p>
                )}

                {/* Contact row */}
                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex items-center text-sm text-secondary-500 group">
                    <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center mr-2 group-hover:bg-primary-100 transition-colors">
                      <MapPinIcon className="h-4 w-4 text-primary-500" />
                    </div>
                    <span className="truncate max-w-[200px]">{shop.address.street}, {shop.address.city}</span>
                  </div>
                  <a href={`tel:${shop.contact.phone}`} className="flex items-center text-sm text-secondary-500 hover:text-primary-600 group transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center mr-2 group-hover:bg-emerald-100 transition-colors">
                      <PhoneIcon className="h-4 w-4 text-emerald-500" />
                    </div>
                    {shop.contact.phone}
                  </a>
                  {shop.contact.email && (
                    <a href={`mailto:${shop.contact.email}`} className="flex items-center text-sm text-secondary-500 hover:text-primary-600 group transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center mr-2 group-hover:bg-primary-100 transition-colors">
                        <EnvelopeIcon className="h-4 w-4 text-primary-500" />
                      </div>
                      {shop.contact.email}
                    </a>
                  )}
                </div>
              </div>

              {/* Actions & Rating badge */}
              <div className="flex flex-col sm:flex-row items-center gap-3 self-start flex-shrink-0">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsCardModalOpen(true)}
                  className="flex items-center space-x-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-amber-300 font-bold text-xs shadow-lg shadow-slate-900/20 border border-amber-400/30 hover:border-amber-400 transition-all cursor-pointer group"
                >
                  <QrCodeIcon className="w-5 h-5 text-amber-400 group-hover:rotate-12 transition-transform" />
                  <div className="text-left">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">DIGITAL CARD</div>
                    <div className="text-xs text-amber-300 font-extrabold flex items-center">
                      <span>View Premium Card</span>
                      <SparklesIcon className="w-3 h-3 ml-1 text-amber-400 animate-pulse" />
                    </div>
                  </div>
                </motion.button>

                {shop.rating?.average > 0 && (
                  <div className="flex flex-col items-center bg-amber-50 rounded-2xl px-5 py-3 border border-amber-100 flex-shrink-0">
                    <span className="text-xl font-extrabold text-amber-700">{shop.rating.average.toFixed(1)}</span>
                    <RatingStars rating={Math.round(shop.rating.average)} />
                    <span className="text-[10px] text-secondary-400 mt-0.5 font-medium">{shop.rating.count} reviews</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Open/Closed strip */}
          <div className={`px-6 md:px-8 py-3 border-t flex items-center space-x-2 text-sm font-semibold ${
            todayHours?.isOpen
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
              : 'bg-red-50 border-red-100 text-red-700'
          }`}>
            <ClockIcon className="h-4 w-4" />
            {todayHours?.isOpen ? (
              <span>Open today · Closes at {todayHours.close}</span>
            ) : (
              <span>Closed today</span>
            )}
          </div>
        </motion.div>

        {/* ═══════════════════════════════════════════════════════════
             CONTENT GRID
           ═══════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── LEFT COLUMN ── */}
          <div className="space-y-6">

            {/* Business Hours */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
            >
              <div className="flex items-center space-x-2 mb-5">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-md">
                  <ClockIcon className="h-4 w-4 text-white" />
                </div>
                <h2 className="font-bold text-secondary-900 text-sm">Business Hours</h2>
              </div>
              <div className="space-y-2.5">
                {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => {
                  const hours = shop.operatingHours?.find(h => h.day === day);
                  const isToday = day === today;
                  return (
                    <div key={day} className={`flex justify-between text-sm py-1.5 px-3 rounded-lg transition-colors ${isToday ? 'bg-primary-50 font-semibold' : ''}`}>
                      <span className={`capitalize ${isToday ? 'text-primary-700' : 'text-secondary-600'}`}>
                        {day}{isToday ? ' (Today)' : ''}
                      </span>
                      {hours?.isOpen ? (
                        <span className={isToday ? 'text-primary-700' : 'text-secondary-900'}>{hours.open} – {hours.close}</span>
                      ) : (
                        <span className="text-red-500 font-medium">Closed</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Delivery Info */}
            {shop.deliveryConfig?.offersDelivery && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <div className="flex items-center space-x-2 mb-5">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
                    <TruckIcon className="h-4 w-4 text-white" />
                  </div>
                  <h2 className="font-bold text-secondary-900 text-sm">Delivery</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Radius', value: `${shop.deliveryConfig.deliveryRadius} km`, icon: MapPinIcon },
                    { label: 'Fee', value: `₹${shop.deliveryConfig.deliveryFee}`, icon: CurrencyRupeeIcon },
                    ...(shop.deliveryConfig.minOrderAmount > 0 ? [{ label: 'Min Order', value: `₹${shop.deliveryConfig.minOrderAmount}`, icon: ShoppingBagIcon }] : []),
                    ...(shop.deliveryConfig.estimatedDeliveryTime ? [{ label: 'Est. Time', value: shop.deliveryConfig.estimatedDeliveryTime, icon: ClockIcon }] : []),
                  ].map((item, i) => (
                    <div key={i} className="bg-secondary-50 rounded-xl p-3 border border-secondary-100 text-center">
                      <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider mb-0.5">{item.label}</p>
                      <p className="text-sm font-bold text-secondary-900">{item.value}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Business Details */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
            >
              <div className="flex items-center space-x-2 mb-5">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-pink-600 flex items-center justify-center shadow-md">
                  <BuildingStorefrontIcon className="h-4 w-4 text-white" />
                </div>
                <h2 className="font-bold text-secondary-900 text-sm">Business Details</h2>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">GST</span>
                  <span className="font-medium text-secondary-900">{shop.businessDetails.gstNumber || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Category</span>
                  <span className="font-medium text-secondary-900 capitalize">{shop.businessDetails.category}</span>
                </div>
                {shop.businessDetails.subCategories?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider mb-2">Sub Categories</p>
                    <div className="flex flex-wrap gap-1.5">
                      {shop.businessDetails.subCategories.map((cat, i) => (
                        <span key={i} className="px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-medium">{cat}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Product Categories */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-secondary-100 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                  <ShoppingBagIcon className="h-5 w-5 text-primary-500" />
                  <h2 className="font-bold text-secondary-900">Products</h2>
                </div>
                <button
                  onClick={() => navigate(`/search?shop=${shopId}`)}
                  className="text-sm font-semibold text-primary-600 hover:text-primary-700 inline-flex items-center space-x-1 group"
                >
                  <span>View All</span>
                  <ChevronRightIcon className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {shop.categories?.map((category, i) => (
                    <motion.button
                      key={category}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.05 }}
                      whileHover={{ y: -3 }}
                      onClick={() => navigate(`/search?shop=${shopId}&category=${category}`)}
                      className="p-5 border border-secondary-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all duration-300 text-left group flex items-center space-x-4"
                    >
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-50 to-primary-50 border border-secondary-100 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <ShoppingBagIcon className="h-5 w-5 text-primary-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-secondary-900 text-sm group-hover:text-primary-600 transition-colors truncate">{category}</h3>
                        <p className="text-xs text-secondary-400 mt-0.5">Browse products →</p>
                      </div>
                    </motion.button>
                  ))}
                </div>
                {(!shop.categories || shop.categories.length === 0) && (
                  <div className="text-center py-10">
                    <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-secondary-100 flex items-center justify-center">
                      <ShoppingBagIcon className="h-7 w-7 text-secondary-300" />
                    </div>
                    <p className="text-secondary-500 text-sm">No products listed yet</p>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Reviews */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-secondary-100 flex items-center space-x-2">
                <StarIconSolid className="h-5 w-5 text-amber-400" />
                <h2 className="font-bold text-secondary-900">Customer Reviews</h2>
              </div>
              <div className="p-6">
                {shop.recentReviews?.length > 0 ? (
                  <div className="space-y-4">
                    {shop.recentReviews.map((review, i) => (
                      <motion.div
                        key={review._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 + i * 0.05 }}
                        className="border-b border-secondary-100 last:border-0 pb-4 last:pb-0"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                              {review.userName?.[0]?.toUpperCase() || '?'}
                            </div>
                            <div>
                              <span className="text-sm font-bold text-secondary-900">{review.userName}</span>
                              <div className="flex items-center space-x-1 mt-0.5">
                                <RatingStars rating={review.rating} />
                              </div>
                            </div>
                          </div>
                          <span className="text-xs text-secondary-400 font-medium">
                            {format(new Date(review.createdAt), 'MMM dd, yyyy')}
                          </span>
                        </div>
                        <p className="text-sm text-secondary-600 leading-relaxed pl-12">{review.comment}</p>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-10">
                    <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-50 flex items-center justify-center">
                      <StarIconSolid className="h-7 w-7 text-amber-300" />
                    </div>
                    <p className="text-secondary-500 text-sm font-medium">No reviews yet</p>
                    <p className="text-xs text-secondary-400 mt-1">Be the first to review this shop!</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Digital Business Card Modal */}
      <ShopBusinessCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        shop={shop}
      />
    </div>
  );
}

export default ShopPublicProfile;