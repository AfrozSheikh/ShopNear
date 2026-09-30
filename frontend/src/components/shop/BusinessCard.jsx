import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import SmartImage from '../ui/SmartImage';
import {
  SparklesIcon,
  CheckBadgeIcon,
  PhoneIcon,
  EnvelopeIcon,
  MapPinIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  BuildingStorefrontIcon,
  StarIcon as StarOutline,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';

// 6 Premium Theme Presets
export const CARD_THEMES = {
  midnightGold: {
    id: 'midnightGold',
    name: 'Midnight Gold',
    accentColor: '#E5C158',
    cardBg: 'linear-gradient(135deg, #0a0b10 0%, #161824 50%, #0d0e15 100%)',
    borderBg: 'linear-gradient(135deg, #d4af37, #fff3a8, #aa7c11, #fff3a8)',
    textPrimary: '#ffffff',
    textSecondary: '#d1d5db',
    accentGradient: 'linear-gradient(135deg, #f3e5ab 0%, #e5c158 50%, #b8860b 100%)',
    badgeBg: 'rgba(212, 175, 55, 0.15)',
    badgeBorder: 'rgba(212, 175, 55, 0.4)',
    badgeText: '#f3e5ab',
    qrBg: '#ffffff',
    qrFg: '#0a0b10',
    buttonBg: 'linear-gradient(135deg, #d4af37 0%, #aa7c11 100%)',
    buttonText: '#0a0b10',
    glowColor: 'rgba(212, 175, 55, 0.3)',
  },
  royalEmerald: {
    id: 'royalEmerald',
    name: 'Royal Emerald',
    accentColor: '#34d399',
    cardBg: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #022c22 100%)',
    borderBg: 'linear-gradient(135deg, #34d399, #a7f3d0, #059669, #fef08a)',
    textPrimary: '#ffffff',
    textSecondary: '#a7f3d0',
    accentGradient: 'linear-gradient(135deg, #6ee7b7 0%, #34d399 50%, #10b981 100%)',
    badgeBg: 'rgba(52, 211, 153, 0.15)',
    badgeBorder: 'rgba(52, 211, 153, 0.4)',
    badgeText: '#a7f3d0',
    qrBg: '#ffffff',
    qrFg: '#022c22',
    buttonBg: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
    buttonText: '#ffffff',
    glowColor: 'rgba(52, 211, 153, 0.3)',
  },
  sapphireCyber: {
    id: 'sapphireCyber',
    name: 'Sapphire Cyber',
    accentColor: '#38bdf8',
    cardBg: 'linear-gradient(135deg, #0b1329 0%, #1e293b 50%, #0f172a 100%)',
    borderBg: 'linear-gradient(135deg, #38bdf8, #818cf8, #0284c7, #c084fc)',
    textPrimary: '#ffffff',
    textSecondary: '#94a3b8',
    accentGradient: 'linear-gradient(135deg, #7dd3fc 0%, #38bdf8 50%, #0284c7 100%)',
    badgeBg: 'rgba(56, 189, 248, 0.15)',
    badgeBorder: 'rgba(56, 189, 248, 0.4)',
    badgeText: '#7dd3fc',
    qrBg: '#ffffff',
    qrFg: '#0b1329',
    buttonBg: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
    buttonText: '#ffffff',
    glowColor: 'rgba(56, 189, 248, 0.3)',
  },
  roseGold: {
    id: 'roseGold',
    name: 'Rose Gold',
    accentColor: '#f472b6',
    cardBg: 'linear-gradient(135deg, #1f191c 0%, #35252b 50%, #211519 100%)',
    borderBg: 'linear-gradient(135deg, #f472b6, #fbcfe8, #fb7185, #fda4af)',
    textPrimary: '#ffffff',
    textSecondary: '#fbcfe8',
    accentGradient: 'linear-gradient(135deg, #fbcfe8 0%, #f472b6 50%, #e11d48 100%)',
    badgeBg: 'rgba(244, 114, 182, 0.15)',
    badgeBorder: 'rgba(244, 114, 182, 0.4)',
    badgeText: '#fbcfe8',
    qrBg: '#ffffff',
    qrFg: '#1f191c',
    buttonBg: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
    buttonText: '#ffffff',
    glowColor: 'rgba(244, 114, 182, 0.3)',
  },
  buyntraOrange: {
    id: 'buyntraOrange',
    name: 'Buyntra Sunset',
    accentColor: '#f97316',
    cardBg: 'linear-gradient(135deg, #1c0a00 0%, #381305 50%, #200b02 100%)',
    borderBg: 'linear-gradient(135deg, #f97316, #fdba74, #ea580c, #fef08a)',
    textPrimary: '#ffffff',
    textSecondary: '#fed7aa',
    accentGradient: 'linear-gradient(135deg, #ffedd5 0%, #f97316 50%, #c2410c 100%)',
    badgeBg: 'rgba(249, 115, 22, 0.15)',
    badgeBorder: 'rgba(249, 115, 22, 0.4)',
    badgeText: '#fed7aa',
    qrBg: '#ffffff',
    qrFg: '#1c0a00',
    buttonBg: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
    buttonText: '#ffffff',
    glowColor: 'rgba(249, 115, 22, 0.35)',
  },
  platinumSilver: {
    id: 'platinumSilver',
    name: 'Platinum Silver',
    accentColor: '#e4e4e7',
    cardBg: 'linear-gradient(135deg, #18181b 0%, #27272a 50%, #121215 100%)',
    borderBg: 'linear-gradient(135deg, #ffffff, #9ca3af, #e4e4e7, #6b7280)',
    textPrimary: '#ffffff',
    textSecondary: '#d4d4d8',
    accentGradient: 'linear-gradient(135deg, #ffffff 0%, #e4e4e7 50%, #a1a1aa 100%)',
    badgeBg: 'rgba(255, 255, 255, 0.12)',
    badgeBorder: 'rgba(255, 255, 255, 0.35)',
    badgeText: '#ffffff',
    qrBg: '#ffffff',
    qrFg: '#18181b',
    buttonBg: 'linear-gradient(135deg, #52525b 0%, #27272a 100%)',
    buttonText: '#ffffff',
    glowColor: 'rgba(228, 228, 231, 0.25)',
  },
};

/**
 * Generate vCard content (.vcf file format)
 */
export const downloadVCard = (shop) => {
  const shopName = shop?.name || 'Buyntra Store';
  const phone = shop?.phone || shop?.contactNumber || '';
  const email = shop?.email || '';
  const addressStr = typeof shop?.address === 'string'
    ? shop.address
    : [shop?.address?.street, shop?.address?.city, shop?.address?.state, shop?.address?.pincode]
        .filter(Boolean)
        .join(', ');
  const shopUrl = window.location.origin + `/shops/${shop?._id || shop?.id}`;
  const tagline = shop?.description || shop?.tagline || 'Local Commerce Store on Buyntra';

  const vCardData = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${shopName}`,
    `ORG:${shopName}`,
    `TITLE:${tagline}`,
    phone ? `TEL;TYPE=WORK,VOICE:${phone}` : '',
    email ? `EMAIL;TYPE=PREF,INTERNET:${email}` : '',
    addressStr ? `ADR;TYPE=WORK:;;${addressStr};;;;` : '',
    `URL:${shopUrl}`,
    'NOTE:Verified Business Card on Buyntra',
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([vCardData], { type: 'text/vcard;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${shopName.replace(/\s+/g, '_')}_Business_Card.vcf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export default function BusinessCard({ shop, themeKey = 'midnightGold', onFlip, isFlippedControlled, className = '' }) {
  const [internalFlipped, setInternalFlipped] = useState(false);
  const isFlipped = isFlippedControlled !== undefined ? isFlippedControlled : internalFlipped;

  const currentTheme = CARD_THEMES[themeKey] || CARD_THEMES.midnightGold;

  const handleFlip = () => {
    if (onFlip) {
      onFlip(!isFlipped);
    } else {
      setInternalFlipped(!internalFlipped);
    }
  };

  // Only the shop's real data is shown; missing fields are hidden, never invented.
  const shopName = shop?.name || '';
  const category =
    BUSINESS_CATEGORIES.find((c) => c.value === shop?.businessCategory)?.label ||
    shop?.businessCategory ||
    '';
  const rating = Number(shop?.rating) || 0;
  const reviewCount = Number(shop?.totalRatings) || 0;
  const isVerified = shop?.status === 'approved';
  const address = typeof shop?.address === 'string'
    ? shop.address
    : [shop?.address?.city, shop?.address?.state].filter(Boolean).join(', ');
  const fullAddress = typeof shop?.address === 'string'
    ? shop.address
    : [shop?.address?.street, shop?.address?.city, shop?.address?.state, shop?.address?.pincode].filter(Boolean).join(', ');
  const phone = shop?.contactNumber || shop?.phone || '';
  const email = shop?.email || '';
  const shopId = shop?._id || shop?.id || '';
  const profileUrl = `${window.location.origin}/shops/${shopId}`;

  // images[] holds { url } objects; passing the object itself as src rendered
  // "[object Object]" (a broken image).
  const rawLogo = shop?.logo || shop?.images?.[0] || shop?.coverImage;
  const logoUrl = rawLogo ? resolveImageUrl(typeof rawLogo === 'string' ? rawLogo : rawLogo.url, '') : '';

  return (
    <div className={`relative w-full max-w-md mx-auto perspective-1000 ${className}`}>
      {/* Container holding 3D card */}
      <motion.div
        className="relative w-full h-[320px] rounded-2xl cursor-pointer shadow-2xl transition-all duration-700"
        style={{
          transformStyle: 'preserve-3d',
          boxShadow: `0 20px 50px -10px ${currentTheme.glowColor}`,
        }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
        onClick={handleFlip}
      >
        {/* ==================== FRONT SIDE ==================== */}
        <div
          className="absolute inset-0 w-full h-full rounded-2xl p-[2px] overflow-hidden"
          style={{
            background: currentTheme.borderBg,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div
            className="w-full h-full rounded-[14px] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden"
            style={{ background: currentTheme.cardBg }}
          >
            {/* Shimmer Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none transform -rotate-12 translate-x-[-30%]" />

            {/* Top Bar: Brand Badge & Flip Hint */}
            <div className="flex justify-between items-center relative z-10">
              <div
                className="flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase backdrop-blur-md"
                style={{
                  backgroundColor: currentTheme.badgeBg,
                  border: `1px solid ${currentTheme.badgeBorder}`,
                  color: currentTheme.badgeText,
                }}
              >
                <SparklesIcon className="w-3.5 h-3.5" />
                <span>{isVerified ? 'Verified Merchant' : 'Buyntra Merchant'}</span>
                {isVerified && <CheckBadgeIcon className="w-4 h-4 ml-0.5" style={{ color: currentTheme.accentColor }} />}
              </div>

              <div
                className="flex items-center space-x-1 text-[11px] font-medium opacity-75 hover:opacity-100 transition-opacity"
                style={{ color: currentTheme.textSecondary }}
              >
                <span>Tap to flip</span>
                <ArrowPathIcon className="w-3.5 h-3.5 animate-spin-slow" />
              </div>
            </div>

            {/* Middle Section: Logo + Shop Info */}
            <div className="flex items-center space-x-4 my-auto relative z-10">
              {/* Logo / Avatar Frame */}
              <div
                className="w-20 h-20 rounded-2xl p-[2px] flex-shrink-0 shadow-lg"
                style={{ background: currentTheme.borderBg }}
              >
                <div className="w-full h-full rounded-[14px] bg-slate-900 flex items-center justify-center overflow-hidden">
                  {logoUrl ? (
                    <SmartImage
                      src={logoUrl}
                      alt={shopName}
                      fallback={PLACEHOLDERS.shop}
                      background="bg-slate-900"
                      backdrop={false}
                      className="h-full w-full"
                    />
                  ) : (
                    <BuildingStorefrontIcon className="w-10 h-10" style={{ color: currentTheme.accentColor }} />
                  )}
                </div>
              </div>

              {/* Title & Tagline */}
              <div className="flex-1 min-w-0">
                <h3
                  className="text-xl font-extrabold tracking-tight truncate"
                  style={{
                    background: currentTheme.accentGradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {shopName}
                </h3>
                <p className="text-xs font-medium uppercase tracking-wider mt-0.5" style={{ color: currentTheme.accentColor }}>
                  {category}
                </p>

                {/* Rating Stars (only when the shop has real ratings) */}
                {reviewCount > 0 && (
                <div className="flex items-center space-x-1.5 mt-2">
                  <div className="flex items-center space-x-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span key={s}>
                        {s <= Math.round(rating) ? (
                          <StarSolid className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <StarOutline className="w-3.5 h-3.5 text-slate-600" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-xs font-bold" style={{ color: currentTheme.textPrimary }}>
                    {rating}
                  </span>
                  <span className="text-[11px]" style={{ color: currentTheme.textSecondary }}>
                    ({reviewCount})
                  </span>
                </div>
                )}
              </div>
            </div>

            {/* Bottom Bar: Location & Buyntra Hologram */}
            <div
              className="pt-3 border-t flex justify-between items-end relative z-10"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
            >
              <div className="flex items-center space-x-1.5 max-w-[70%]">
                <MapPinIcon className="w-4 h-4 flex-shrink-0" style={{ color: currentTheme.accentColor }} />
                <span className="text-xs font-medium truncate" style={{ color: currentTheme.textSecondary }}>
                  {address}
                </span>
              </div>

              <div className="text-right">
                <div className="text-[10px] font-black uppercase tracking-widest opacity-60" style={{ color: currentTheme.textSecondary }}>
                  BUYNTRA
                </div>
                <div className="text-[9px] font-semibold tracking-wider" style={{ color: currentTheme.accentColor }}>
                  PREMIUM DIGITAL CARD
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== BACK SIDE ==================== */}
        <div
          className="absolute inset-0 w-full h-full rounded-2xl p-[2px] overflow-hidden"
          style={{
            background: currentTheme.borderBg,
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <div
            className="w-full h-full rounded-[14px] p-3.5 sm:p-5 flex flex-col justify-between relative overflow-hidden"
            style={{ background: currentTheme.cardBg }}
          >
            {/* Top Bar: Title & Flip Hint */}
            <div className="flex justify-between items-center relative z-10">
              <span className="text-xs font-extrabold uppercase tracking-widest" style={{ color: currentTheme.accentColor }}>
                SCAN & CONNECT
              </span>
              <div
                className="flex items-center space-x-1 text-[11px] font-medium opacity-75 hover:opacity-100 transition-opacity"
                style={{ color: currentTheme.textSecondary }}
              >
                <span>Front view</span>
                <ArrowPathIcon className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Middle Section: QR Code + Quick Info */}
            <div className="flex items-center space-x-4 my-auto relative z-10">
              {/* QR Code Container */}
              <div
                className="p-2.5 rounded-xl shadow-lg flex-shrink-0"
                style={{ backgroundColor: currentTheme.qrBg }}
                onClick={(e) => e.stopPropagation()}
              >
                <QRCodeSVG
                  value={profileUrl}
                  size={96}
                  bgColor={currentTheme.qrBg}
                  fgColor={currentTheme.qrFg}
                  level="H"
                  includeMargin={false}
                />
              </div>

              {/* Quick Details */}
              <div className="flex-1 min-w-0 space-y-2 text-xs" style={{ color: currentTheme.textSecondary }}>
                <div className="flex items-start space-x-2">
                  <MapPinIcon className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: currentTheme.accentColor }} />
                  <span className="line-clamp-2 leading-tight">{fullAddress}</span>
                </div>

                {phone && (
                <div className="flex items-center space-x-2">
                  <PhoneIcon className="w-4 h-4 flex-shrink-0" style={{ color: currentTheme.accentColor }} />
                  <span className="font-semibold text-white truncate">{phone}</span>
                </div>
                )}

                {email && (
                <div className="flex items-center space-x-2">
                  <EnvelopeIcon className="w-4 h-4 flex-shrink-0" style={{ color: currentTheme.accentColor }} />
                  <span className="truncate">{email}</span>
                </div>
                )}
              </div>
            </div>

            {/* Bottom Actions Bar (Direct Clickable Buttons) */}
            <div
              className="pt-3 border-t grid grid-cols-2 gap-2 relative z-10"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <a
                href={`tel:${phone}`}
                className="flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded-lg text-xs font-bold transition-transform active:scale-95 shadow-md"
                style={{
                  background: currentTheme.buttonBg,
                  color: currentTheme.buttonText,
                }}
              >
                <PhoneIcon className="w-3.5 h-3.5" />
                <span>Call Shop</span>
              </a>

              <button
                type="button"
                onClick={() => downloadVCard(shop)}
                className="flex items-center justify-center space-x-1.5 py-1.5 px-3 rounded-lg text-xs font-bold backdrop-blur-md transition-transform active:scale-95 border"
                style={{
                  backgroundColor: currentTheme.badgeBg,
                  borderColor: currentTheme.badgeBorder,
                  color: currentTheme.badgeText,
                }}
              >
                <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                <span>Save Contact</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
