import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BrandLoader } from '../ui/Loader';
import {
  CatalogPageSkeleton,
  ContentPageSkeleton,
  DashboardPageSkeleton,
  DetailPageSkeleton,
  FormPageSkeleton,
  ListPageSkeleton,
  OrderDetailSkeleton,
  ProfilePageSkeleton,
  ShopProfileSkeleton,
  SkeletonScreen,
  TablePageSkeleton,
  CardGridSkeleton,
  PageHeaderSkeleton,
  FormSkeleton,
  Skeleton,
} from '../ui/Skeleton';
import { startLoading } from '../../utils/loadingTracker';

const AuthCardSkeleton = () => (
  <SkeletonScreen label="Loading">
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-secondary-100 bg-white p-6 shadow-sm sm:p-8">
        <Skeleton rounded="rounded-2xl" className="mx-auto h-12 w-12" />
        <Skeleton className="mx-auto h-6 w-48" />
        <Skeleton className="mx-auto h-3 w-60" />
        <FormSkeleton sections={1} fields={2} />
        <Skeleton rounded="rounded-xl" className="h-12 w-full" />
      </div>
    </div>
  </SkeletonScreen>
);

const MyShopsSkeleton = () => (
  <SkeletonScreen label="Loading your shops">
    <PageHeaderSkeleton actions={1} />
    <CardGridSkeleton variant="cards" count={6} />
  </SkeletonScreen>
);

const has = (path, ...parts) => parts.some((p) => path.includes(p));

/** Seller dashboard routes (inside ShopLayout). */
const sellerSkeleton = (path) => {
  if (has(path, 'create-', 'edit-', 'add-inventory', 'bulk-upload', 'bulk-update', 'update-inventory')) {
    return <FormPageSkeleton media={has(path, 'product', 'service', 'shop')} />;
  }
  if (/\/orders\/[^/]+$/.test(path)) return <OrderDetailSkeleton inset />;
  if (path.endsWith('/details')) return <ShopProfileSkeleton inset />;
  if (path.endsWith('/account') || path.endsWith('/credit-accounts')) {
    return <ListPageSkeleton inset stats={4} media="circle" />;
  }
  if (path.endsWith('/products') || path.endsWith('/services') || path.endsWith('/my-services')) {
    return <ListPageSkeleton inset stats={0} tabs={3} />;
  }
  if (path.endsWith('/inventory') || path.endsWith('/low-stock')) {
    return <TablePageSkeleton inset stats={4} columns={5} />;
  }
  if (has(path, 'orders', 'appointments', 'notifications')) {
    return <ListPageSkeleton inset stats={has(path, 'notifications') ? 0 : 4} media={has(path, 'appointments') ? 'circle' : 'square'} />;
  }
  return <MyShopsSkeleton />;
};

/** Admin console routes (inside AdminLayout). */
const adminSkeleton = (path) => {
  if (path.endsWith('/dashboard') || path.endsWith('/analytics') || path.endsWith('/system-health')) {
    return <DashboardPageSkeleton stats={4} />;
  }
  if (/\/shops\/[^/]+$/.test(path)) return <ShopProfileSkeleton inset />;
  if (path.endsWith('/settings')) return <FormPageSkeleton />;
  return <TablePageSkeleton stats={has(path, 'orders', 'verification') ? 4 : 0} columns={6} />;
};

/** Public and customer routes (inside Layout). */
const publicSkeleton = (path) => {
  if (/^\/(login|register|verify-otp|forgot-password|reset-password|change-password)/.test(path)) {
    return <AuthCardSkeleton />;
  }
  if (/^\/(about|contact|faq|privacy|terms|shipping-returns|sell)/.test(path)) return <ContentPageSkeleton />;
  if (/^\/shops\/[^/]+/.test(path)) return <ShopProfileSkeleton />;
  if (/^\/(products|services)\/[^/]+/.test(path)) return <DetailPageSkeleton />;
  if (path === '/shops') return <CatalogPageSkeleton variant="shops" hero />;
  if (path === '/services') return <CatalogPageSkeleton variant="services" hero />;
  if (path === '/products' || path === '/search') return <CatalogPageSkeleton variant="products" />;
  if (/^\/(orders|order-confirmation)\/[^/]+/.test(path)) return <OrderDetailSkeleton />;
  if (path.startsWith('/book/')) return <FormPageSkeleton inset={false} sections={2} columns={1} />;
  if (path === '/profile') return <ProfilePageSkeleton />;
  if (path === '/favorites') return <CatalogPageSkeleton variant="shops" />;
  if (path === '/checkout' || path === '/cart') return <OrderDetailSkeleton label="Loading checkout" />;
  if (has(path, 'orders', 'bookings', 'credit-accounts', 'notifications')) {
    return <ListPageSkeleton back />;
  }
  return <ContentPageSkeleton />;
};

const FullScreenFallback = () => {
  useEffect(() => startLoading(), []);
  return <BrandLoader />;
};

/**
 * Shown while a lazily loaded page's code downloads. Inside a layout it draws
 * the skeleton of the page being opened, so the header and footer stay put and
 * the page's shape is on screen before its code arrives. The top-level
 * fallback (no layout yet) shows the brand loader instead.
 */
const RouteFallback = ({ fullScreen = false }) => {
  const { pathname } = useLocation();
  if (fullScreen) return <FullScreenFallback />;

  const path = pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/admin')) return adminSkeleton(path);
  if (path.startsWith('/dashboard')) return sellerSkeleton(path);
  if (path.startsWith('/delivery-dashboard')) return <DashboardPageSkeleton inset={false} />;
  return publicSkeleton(path);
};

export default RouteFallback;
