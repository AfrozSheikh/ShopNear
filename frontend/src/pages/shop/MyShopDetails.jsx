import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import ShopBusinessCardModal from '../../components/shop/ShopBusinessCardModal';
import {
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  CubeTransparentIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  ShieldCheckIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  ArrowLeftIcon,
  ShoppingBagIcon,
  WrenchScrewdriverIcon,
  TruckIcon,
  CheckBadgeIcon,
  EnvelopeIcon,
  GlobeAltIcon,
  QrCodeIcon,
  ArrowDownTrayIcon,
  PrinterIcon,
  XMarkIcon,
  ShareIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { shopsApi } from '../../api/shops';
import { shopInventoryV2Api } from '../../api/shopInventoryV2';
import { SHOP_STATUS, BUSINESS_CATEGORIES } from '../../utils/constants';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { mapInventoryItemToSnapshotProduct } from '../../utils/catalogInventory';
import { useShopPendingSummary } from '../../hooks/useShopPendingSummary';
import toast from 'react-hot-toast';

const FRONTEND_BASE_URL = window.location.origin;

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="#e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#94a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const getStatusConfig = (status) => {
  switch (status) {
    case SHOP_STATUS.APPROVED:
      return { label: 'Approved', icon: CheckCircleIcon, bg: 'bg-emerald-100', text: 'text-emerald-800', border: 'border-emerald-200', dot: 'bg-emerald-500' };
    case SHOP_STATUS.PENDING:
      return { label: 'Pending Review', icon: ClockIcon, bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200', dot: 'bg-amber-500' };
    case SHOP_STATUS.REJECTED:
      return { label: 'Rejected', icon: XCircleIcon, bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200', dot: 'bg-red-500' };
    case SHOP_STATUS.SUSPENDED:
      return { label: 'Suspended', icon: ShieldCheckIcon, bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200', dot: 'bg-red-500' };
    default:
      return { label: status, icon: ClockIcon, bg: 'bg-secondary-100', text: 'text-secondary-800', border: 'border-secondary-200', dot: 'bg-secondary-500' };
  }
};

const MyShopDetails = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showBusinessCardModal, setShowBusinessCardModal] = useState(false);
  const qrRef = useRef(null);
  const { summary: pendingSummary } = useShopPendingSummary(shopId);

  const shopPublicUrl = `${FRONTEND_BASE_URL}/shops/${shopId}`;

  const handlePrintQr = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=700');
    const svgElement = qrRef.current?.querySelector('svg');
    const svgHtml = svgElement ? svgElement.outerHTML : '';
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code – ${shop?.name || 'Shop'}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              display: flex; flex-direction: column; align-items: center;
              justify-content: center; min-height: 100vh;
              font-family: 'Segoe UI', system-ui, sans-serif;
              background: #fff; padding: 40px;
            }
            .wrapper {
              display: flex; flex-direction: column; align-items: center;
              border: 2px solid #e2e8f0; border-radius: 24px;
              padding: 40px 48px; max-width: 380px; width: 100%;
              box-shadow: 0 4px 24px rgba(0,0,0,0.08);
            }
            .brand { font-size: 13px; font-weight: 800; letter-spacing: 0.15em;
              text-transform: uppercase; color: #7c3aed; margin-bottom: 20px; }
            svg { width: 220px; height: 220px; border-radius: 12px; }
            .shop-name { margin-top: 24px; font-size: 22px; font-weight: 800;
              color: #1e293b; text-align: center; }
            .url { margin-top: 8px; font-size: 11px; font-weight: 500;
              color: #94a3b8; text-align: center; word-break: break-all; }
            .hint { margin-top: 16px; font-size: 12px; color: #64748b;
              text-align: center; font-weight: 500; }
            @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <div class="wrapper">
            <p class="brand">Buyntra</p>
            ${svgHtml}
            <p class="shop-name">${shop?.name || 'My Shop'}</p>
            <p class="url">${shopPublicUrl}</p>
            <p class="hint">Scan to visit our shop online</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 400);
  };

  const handleDownloadQr = () => {
    const svgElement = qrRef.current?.querySelector('svg');
    if (!svgElement) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgElement);
    const canvas = document.createElement('canvas');
    const size = 512;
    canvas.width = size; canvas.height = size;
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      const link = document.createElement('a');
      link.download = `${shop?.name || 'shop'}-qr-code.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgStr)));
  };

  const handleWhatsAppShare = () => {
    if (!shop) return;

    const categoryLabel =
      BUSINESS_CATEGORIES?.find((category) => category.value === shop.businessCategory)?.label || shop.businessCategory;
    const locationLabel = [shop.address?.city, shop.address?.state].filter(Boolean).join(', ');
    const shareText = [
      `Check out ${shop.name} on Buyntra.`,
      categoryLabel ? `Category: ${categoryLabel}` : null,
      locationLabel ? `Location: ${locationLabel}` : null,
      shopPublicUrl,
    ]
      .filter(Boolean)
      .join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    fetchShopDetails();
  }, [shopId]);

  const fetchShopDetails = async () => {
    try {
      setLoading(true);
      const [shopRes, inventoryRes] = await Promise.all([
        shopsApi.getShopById(shopId),
        shopInventoryV2Api.getInventory(shopId, { limit: 50 }),
      ]);
      setShop(shopRes.data.shop);
      setProducts(
        (inventoryRes.data.inventory || []).map(mapInventoryItemToSnapshotProduct)
      );
    } catch (error) {
      toast.error('Failed to load shop details');
      navigate('/dashboard/my-shops');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteShop = async () => {
    try {
      await shopsApi.deleteShop(shopId);
      toast.success('Shop deleted successfully');
      navigate('/dashboard/my-shops');
    } catch (error) {
      toast.error('Failed to delete shop');
    }
    setShowDeleteConfirm(false);
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const today = days[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];

  const getDayStatus = (day) => {
    if (!shop?.businessHours || typeof day !== 'string') return null;
    const h = shop.businessHours[day.toLowerCase()];
    if (!h || h.closed) return 'Closed';
    return `${h.open} – ${h.close}`;
  };

  // ── Loading ────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12 space-y-6">
          <div className="animate-pulse space-y-6">
            <div className="h-10 bg-white/20 rounded-xl w-1/3" />
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-72 bg-white rounded-2xl border border-secondary-100 shadow-sm" />
                <div className="h-56 bg-white rounded-2xl border border-secondary-100 shadow-sm" />
              </div>
              <div className="space-y-6">
                <div className="h-48 bg-white rounded-2xl border border-secondary-100 shadow-sm" />
                <div className="h-64 bg-white rounded-2xl border border-secondary-100 shadow-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!shop) return null;

  const statusConfig = getStatusConfig(shop.status);
  const StatusIcon = statusConfig.icon;
  const categoryLabel = BUSINESS_CATEGORIES?.find(c => c.value === shop.businessCategory)?.label || shop.businessCategory;
  const images = shop.images?.length > 0 ? shop.images : [];

  const quickActions = [
    { to: `/dashboard/shop/${shopId}/create-product`, label: 'Add Inventory', icon: CubeTransparentIcon, from: 'from-primary-50', to_c: 'to-primary-50', text: 'text-primary-700', border: 'border-primary-100', hover: 'hover:from-primary-100 hover:to-primary-100' },
    { to: `/dashboard/shop/${shopId}/inventory`, label: 'Inventory', count: products.length, icon: ClipboardDocumentListIcon, from: 'from-primary-50', to_c: 'to-fuchsia-50', text: 'text-primary-700', border: 'border-primary-100', hover: 'hover:from-primary-100 hover:to-fuchsia-100' },
    { to: `/dashboard/shop/${shopId}/orders`, label: 'Orders', icon: ChartBarIcon, badgeCount: pendingSummary.orders, from: 'from-emerald-50', to_c: 'to-teal-50', text: 'text-emerald-700', border: 'border-emerald-100', hover: 'hover:from-emerald-100 hover:to-teal-100' },
    { to: `/dashboard/shop/${shopId}/credit-accounts`, label: 'Customer Credit', icon: CreditCardIcon, badgeCount: pendingSummary.customerCredit, from: 'from-sky-50', to_c: 'to-primary-50', text: 'text-sky-700', border: 'border-sky-100', hover: 'hover:from-sky-100 hover:to-primary-100' },
    { to: `/dashboard/shop/${shopId}/services`, label: 'Services', icon: WrenchScrewdriverIcon, badgeCount: pendingSummary.services, from: 'from-orange-50', to_c: 'to-amber-50', text: 'text-orange-700', border: 'border-orange-100', hover: 'hover:from-orange-100 hover:to-amber-100' },
    { to: `/dashboard/shop/${shopId}/appointments`, label: 'Appointments', icon: CalendarDaysIcon, badgeCount: pendingSummary.appointments, from: 'from-pink-50', to_c: 'to-rose-50', text: 'text-pink-700', border: 'border-pink-100', hover: 'hover:from-pink-100 hover:to-rose-100' },
  ];

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">

      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-32 pt-8">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 right-[10%] w-64 h-64 bg-primary-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] left-[15%] w-72 h-72 bg-primary-500/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          {/* Breadcrumb */}
          <motion.button
            onClick={() => navigate('/dashboard/my-shops')}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center text-white/60 hover:text-white text-sm font-medium mb-6 transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-1.5" /> Back to My Shops
          </motion.button>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/90 text-xs font-bold uppercase tracking-wider mb-4">
                <BuildingStorefrontIcon className="h-4 w-4 text-primary-300" />
                <span>Shop Management</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">{shop.name}</h1>
              <p className="text-white/70 text-sm font-medium">
                {categoryLabel} · Registered {formatDate(shop.createdAt, 'MMM dd, yyyy')}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border} border`}>
                <StatusIcon className="h-3.5 w-3.5 mr-1.5" />
                {statusConfig.label}
              </span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto -mt-20 relative z-20 space-y-6">

        {/* ═══════════════════════════════════════════════════════════
             ACTION BUTTONS
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3"
        >
          <Link
            to={`/shops/${shopId}`}
            className="inline-flex items-center px-5 py-2.5 bg-white text-secondary-700 font-bold text-sm rounded-xl border border-secondary-200 hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all shadow-sm"
          >
            <EyeIcon className="h-4 w-4 mr-2" /> Public View
          </Link>
          <Link
            to={`/dashboard/edit-shop/${shopId}`}
            className="inline-flex items-center px-5 py-2.5 bg-primary-600 text-white font-bold text-sm rounded-xl hover:bg-primary-700 transition-all shadow-md shadow-primary-500/20"
          >
            <PencilIcon className="h-4 w-4 mr-2" /> Edit Shop
          </Link>
          <button
            onClick={() => setShowBusinessCardModal(true)}
            className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-amber-300 font-extrabold text-sm rounded-xl border border-amber-400/40 hover:border-amber-400 hover:shadow-lg hover:shadow-slate-900/20 transition-all cursor-pointer group shadow-sm"
          >
            <SparklesIcon className="h-4 w-4 mr-2 text-amber-400 group-hover:rotate-12 transition-transform" />
            <span>Digital Business Card</span>
          </button>
          <button
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center px-5 py-2.5 bg-white text-primary-600 font-bold text-sm rounded-xl border border-violet-200 hover:bg-primary-50 hover:border-violet-300 transition-all shadow-sm"
          >
            <QrCodeIcon className="h-4 w-4 mr-2" /> Print QR Code
          </button>
          <button
            onClick={handleWhatsAppShare}
            className="inline-flex items-center px-5 py-2.5 bg-white text-[#128C4A] font-bold text-sm rounded-xl border border-[#25D366] hover:bg-[#25D366]/10 transition-all shadow-sm"
          >
            <ShareIcon className="h-4 w-4 mr-2" /> Share via WhatsApp
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center px-5 py-2.5 bg-white text-red-600 font-bold text-sm rounded-xl border border-red-200 hover:bg-red-50 hover:border-red-300 transition-all shadow-sm"
          >
            <TrashIcon className="h-4 w-4 mr-2" /> Delete
          </button>
        </motion.div>

        {/* Rejection Notice */}
        {shop.status === 'rejected' && shop.statusReason && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-2xl p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
                <XCircleIcon className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-bold text-red-800 text-sm uppercase tracking-wider mb-1">Rejection Reason</h3>
                <p className="text-red-700 text-sm font-medium">{shop.statusReason}</p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ═══════════════════════════════════════════════════════════
               LEFT COLUMN — MAIN CONTENT
             ═══════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-2 space-y-6">

            {/* Image Gallery */}
            {images.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
              >
                <div className="relative h-72 md:h-96 bg-black">
                  <div
                    className="absolute inset-0 bg-cover bg-center blur-2xl scale-125 opacity-50"
                    style={{ backgroundImage: `url(${getImgUrl(images[selectedImage]?.url)})` }}
                  />
                  <div className="absolute inset-0 bg-black/30" />
                  <img
                    src={getImgUrl(images[selectedImage]?.url)}
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                    alt={`${shop.name} ${selectedImage + 1}`}
                    className="relative w-full h-full object-contain z-10 drop-shadow-2xl"
                  />
                  <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs z-20">
                    {selectedImage + 1} / {images.length}
                  </div>
                </div>
                {images.length > 1 && (
                  <div className="p-4 flex gap-2 overflow-x-auto scrollbar-hide">
                    {images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImage(idx)}
                        className={`w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 border-2 transition-all ${
                          idx === selectedImage ? 'border-primary-500 ring-2 ring-primary-200' : 'border-secondary-200 hover:border-secondary-300'
                        }`}
                      >
                        <img
                          src={getImgUrl(img.url)}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Quick Actions */}
            {shop.status === SHOP_STATUS.APPROVED && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <h2 className="text-sm font-extrabold text-secondary-400 uppercase tracking-widest mb-4">Quick Actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {quickActions.map((action) => (
                    <Link
                      key={action.to}
                      to={action.to}
                      className={`relative flex flex-col items-center justify-center p-4 bg-gradient-to-b ${action.from} ${action.to_c} ${action.hover} ${action.text} rounded-xl transition-all border ${action.border} hover:shadow-md hover:-translate-y-0.5 group`}
                    >
                      {action.badgeCount > 0 && (
                        <span className="absolute right-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white shadow-sm">
                          {action.badgeCount > 99 ? '99+' : action.badgeCount}
                        </span>
                      )}
                      <action.icon className="h-7 w-7 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-extrabold uppercase tracking-wider text-center">{action.label}</span>
                      {action.count !== undefined && (
                        <span className="text-lg font-black mt-1">{action.count}</span>
                      )}
                    </Link>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Description */}
            {shop.description && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <h2 className="text-sm font-extrabold text-secondary-400 uppercase tracking-widest mb-3">About This Shop</h2>
                <p className="text-secondary-700 text-sm leading-relaxed">{shop.description}</p>
              </motion.div>
            )}

            {/* Business Hours */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
            >
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-md">
                  <ClockIcon className="h-4 w-4 text-white" />
                </div>
                <h2 className="font-bold text-secondary-900 text-sm">Business Hours</h2>
              </div>
              <div className="space-y-2">
                {days.map((day) => {
                  const isToday = day === today;
                  return (
                    <div key={day} className={`flex justify-between text-sm py-2 px-3 rounded-lg transition-colors ${isToday ? 'bg-primary-50 font-semibold' : ''}`}>
                      <span className={isToday ? 'text-primary-700' : 'text-secondary-600'}>{day} {isToday && '(Today)'}</span>
                      <span className={`${isToday ? 'text-primary-700' : getDayStatus(day) === 'Closed' ? 'text-red-500 font-medium' : 'text-secondary-900'}`}>
                        {getDayStatus(day) || 'Not set'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Product Snapshot */}
            {products.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
              >
                <div className="px-6 py-4 border-b border-secondary-100 flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <ShoppingBagIcon className="h-5 w-5 text-primary-500" />
                    <h2 className="font-bold text-secondary-900">Inventory Preview ({products.length})</h2>
                  </div>
                  <Link
                    to={`/dashboard/shop/${shopId}/inventory`}
                    className="text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
                  >
                    Manage All →
                  </Link>
                </div>
                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {products.slice(0, 8).map((product) => (
                    <div key={product._id} className="group">
                      <div className="aspect-square rounded-xl overflow-hidden bg-secondary-50 border border-secondary-100 mb-2 relative">
                        <img
                          src={getImgUrl(product.images?.[0]?.url)}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                        />
                        {!product.isInStock && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <span className="text-white text-[10px] font-extrabold uppercase tracking-wider bg-red-600 px-2 py-1 rounded-md">Out of Stock</span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold text-secondary-800 truncate">{product.name}</p>
                      <p className="text-xs font-semibold text-primary-600">{formatCurrency(product.price)}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* ═══════════════════════════════════════════════════════════
               RIGHT COLUMN — SIDEBAR
             ═══════════════════════════════════════════════════════════ */}
          <div className="space-y-6">

            {/* Shop Info Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
            >
              <h3 className="font-bold text-secondary-900 mb-4 text-sm uppercase tracking-wider">Shop Information</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <MapPinIcon className="h-5 w-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Address</p>
                    <p className="text-sm text-secondary-700 mt-0.5">
                      {shop.address?.street && `${shop.address.street}, `}
                      {shop.address?.city}, {shop.address?.state}
                      {shop.address?.pincode && ` - ${shop.address.pincode}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                    <PhoneIcon className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Contact</p>
                    <p className="text-sm text-secondary-700 mt-0.5">{shop.contactNumber}</p>
                    {shop.alternateNumber && (
                      <p className="text-sm text-secondary-500">{shop.alternateNumber}</p>
                    )}
                  </div>
                </div>

                {shop.email && (
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
                      <EnvelopeIcon className="h-5 w-5 text-primary-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Email</p>
                      <p className="text-sm text-secondary-700 mt-0.5">{shop.email}</p>
                    </div>
                  </div>
                )}

                {shop.gstNumber && (
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                      <ClipboardDocumentListIcon className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">GST Number</p>
                      <p className="text-sm text-secondary-700 mt-0.5 font-mono">{shop.gstNumber}</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Delivery Info */}
            {shop.isDeliveryAvailable && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <div className="flex items-center space-x-2 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
                    <TruckIcon className="h-4 w-4 text-white" />
                  </div>
                  <h3 className="font-bold text-secondary-900 text-sm">Delivery Settings</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 text-center">
                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">Radius</p>
                    <p className="text-sm font-bold text-emerald-800">{shop.deliveryRadius} km</p>
                  </div>
                  {shop.minOrderAmount > 0 && (
                    <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 text-center">
                      <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-0.5">Min Order</p>
                      <p className="text-sm font-bold text-emerald-800">{formatCurrency(shop.minOrderAmount)}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Performance Stats */}
            {shop.status === SHOP_STATUS.APPROVED && shop.statistics && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <h3 className="font-bold text-secondary-900 mb-4 text-sm uppercase tracking-wider">Performance</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Total Products', value: shop.statistics.totalProducts || 0, color: 'text-primary-600', bg: 'bg-primary-50' },
                    { label: 'Orders Today', value: shop.statistics.todayOrders || 0, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'Pending Orders', value: shop.statistics.pendingOrders || 0, color: 'text-amber-600', bg: 'bg-amber-50' },
                    { label: 'Low Stock Items', value: shop.statistics.lowStockItems || 0, color: 'text-red-600', bg: 'bg-red-50' },
                  ].map((stat) => (
                    <div key={stat.label} className={`flex items-center justify-between p-3 ${stat.bg} rounded-xl border border-secondary-100/50`}>
                      <span className="text-xs font-bold text-secondary-600 uppercase tracking-wider">{stat.label}</span>
                      <span className={`text-xl font-black ${stat.color}`}>{stat.value}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Shop Meta */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-secondary-50 rounded-2xl border border-secondary-200 p-5"
            >
              <h3 className="font-bold text-secondary-500 mb-3 text-xs uppercase tracking-widest">Shop Metadata</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-secondary-400">Shop ID</span>
                  <span className="font-mono text-secondary-600 truncate ml-4 max-w-[180px]">{shop._id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-400">Created</span>
                  <span className="text-secondary-600 font-medium">{formatDate(shop.createdAt, 'MMM dd, yyyy')}</span>
                </div>
                {shop.updatedAt && (
                  <div className="flex justify-between">
                    <span className="text-secondary-400">Last Updated</span>
                    <span className="text-secondary-600 font-medium">{formatDate(shop.updatedAt, 'MMM dd, yyyy')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-secondary-400">Business Type</span>
                  <span className="text-secondary-600 font-medium capitalize">{shop.businessType?.replace(/_/g, ' ') || 'N/A'}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════
           QR CODE MODAL
         ═══════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showQrModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowQrModal(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* decorative blobs */}
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary-100 rounded-full blur-3xl opacity-60 pointer-events-none" />
              <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-primary-100 rounded-full blur-3xl opacity-50 pointer-events-none" />

              {/* close btn */}
              <button
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-secondary-100 hover:bg-secondary-200 flex items-center justify-center transition-colors z-10"
              >
                <XMarkIcon className="h-4 w-4 text-secondary-600" />
              </button>

              {/* header */}
              <div className="relative z-10 text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-lg shadow-violet-200 mb-3">
                  <QrCodeIcon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-extrabold text-secondary-900">Shop QR Code</h3>
                <p className="text-xs font-medium text-secondary-500 mt-1">Scan to open your shop on Buyntra</p>
              </div>

              {/* QR Code */}
              <div
                ref={qrRef}
                className="relative z-10 flex flex-col items-center bg-gradient-to-b from-primary-50 to-primary-50 rounded-2xl p-6 border border-violet-100 mb-6"
              >
                <QRCodeSVG
                  value={shopPublicUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                  imageSettings={{
                    src: `${FRONTEND_BASE_URL}/buyntra-logo.png`,
                    x: undefined,
                    y: undefined,
                    height: 32,
                    width: 32,
                    excavate: true,
                  }}
                  style={{ borderRadius: '12px' }}
                />
                <p className="mt-3 text-sm font-extrabold text-secondary-800 text-center">{shop.name}</p>
                <p className="mt-1 text-[10px] font-medium text-secondary-400 text-center break-all">{shopPublicUrl}</p>
              </div>

              {/* action buttons */}
              <div className="relative z-10 flex gap-3">
                <button
                  onClick={handleDownloadQr}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-secondary-100 text-secondary-700 font-bold text-sm rounded-xl hover:bg-secondary-200 transition-all"
                >
                  <ArrowDownTrayIcon className="h-4 w-4" /> Download
                </button>
                <button
                  onClick={handlePrintQr}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white font-bold text-sm rounded-xl hover:from-primary-700 hover:to-primary-700 transition-all shadow-md shadow-violet-200"
                >
                  <PrinterIcon className="h-4 w-4" /> Print
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════════════════════════════════════════════
           DELETE CONFIRMATION MODAL
         ═══════════════════════════════════════════════════════════ */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center mx-auto mb-4">
                <TrashIcon className="h-7 w-7 text-red-600" />
              </div>
              <h3 className="text-xl font-extrabold text-secondary-900 text-center mb-2">Delete Shop</h3>
              <p className="text-secondary-500 text-sm text-center mb-6">
                Are you sure you want to delete <strong className="text-secondary-800">{shop.name}</strong>? This action cannot be undone and all associated data will be permanently removed.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 px-4 py-3 bg-secondary-100 text-secondary-700 font-bold rounded-xl hover:bg-secondary-200 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteShop}
                  className="flex-1 px-4 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors text-sm"
                >
                  Delete Forever
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Digital Business Card Modal */}
      <ShopBusinessCardModal
        isOpen={showBusinessCardModal}
        onClose={() => setShowBusinessCardModal(false)}
        shop={shop}
      />
    </div>
  );
};

export default MyShopDetails;
