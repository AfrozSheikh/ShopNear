import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Seo from './components/seo/Seo';
import ReferralTracker from './components/seo/ReferralTracker';
import Layout from './components/layout/Layout';
import AdminLayout from './components/layout/AdminLayout';
import ShopLayout from './components/layout/ShopLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import ScrollToTop from './components/layout/ScrollToTop';
import RouteFallback from './components/layout/RouteFallback';
import TopProgressBar from './components/ui/TopProgressBar';
import DemoNoticeModal from './components/demo/DemoNoticeModal';
import Maintenance from './spa-pages/Maintenance';
import Home from './spa-pages/Home';

// Every page except Home is loaded on demand, so a visitor downloads only the
// code for the screens they open — the admin console, seller dashboard and
// charting libraries no longer ship to someone landing on the home page.

// Auth Pages
const Login = lazy(() => import('./spa-pages/auth/Login'));
const Register = lazy(() => import('./spa-pages/auth/Register'));
const VerifyOTP = lazy(() => import('./spa-pages/auth/VerifyOTP'));
const ForgotPassword = lazy(() => import('./spa-pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./spa-pages/auth/ResetPassword'));

// Public Pages
const About = lazy(() => import('./spa-pages/About'));
const Contact = lazy(() => import('./spa-pages/Contact'));
const FAQ = lazy(() => import('./spa-pages/shop/FAQ'));
const PrivacyPolicy = lazy(() => import('./spa-pages/Privacy'));
const TermsOfService = lazy(() => import('./spa-pages/TermsOfService'));
const ShippingReturns = lazy(() => import('./spa-pages/ShippingReturns'));
const SellOnBuyntra = lazy(() => import('./spa-pages/SellOnBuyntra'));

// Error Pages
const NotFound = lazy(() => import('./spa-pages/NotFound'));
const Unauthorized = lazy(() => import('./spa-pages/Unauthorized'));

// Shop Pages
const ShopDetails = lazy(() => import('./spa-pages/shop/ShopDetails'));
const CreateShop = lazy(() => import('./spa-pages/shop/CreateShop'));
const EditShop = lazy(() => import('./spa-pages/shop/EditShop'));
const MyShops = lazy(() => import('./spa-pages/shop/MyShops'));
const Notifications = lazy(() => import('./spa-pages/Notifications'));
const MyShopDetails = lazy(() => import('./spa-pages/shop/MyShopDetails'));

// Product Pages
const ProductList = lazy(() => import('./spa-pages/product/ProductList'));
const ProductDetails = lazy(() => import('./spa-pages/product/ProductDetails'));
const CreateProduct = lazy(() => import('./spa-pages/product/CreateProduct'));
const EditProduct = lazy(() => import('./spa-pages/product/EditProduct'));
const BulkUpload = lazy(() => import('./spa-pages/product/BulkUpload'));

// Inventory Pages
const InventoryList = lazy(() => import('./spa-pages/inventory/InventoryList'));
const AddInventoryItem = lazy(() => import('./spa-pages/inventory/AddInventoryItem'));
const UpdateInventory = lazy(() => import('./spa-pages/inventory/UpdateInventory'));
const BulkUpdateInventory = lazy(() => import('./spa-pages/inventory/BulkUpdateInventory'));
const LowStockAlerts = lazy(() => import('./spa-pages/inventory/LowStockAlerts'));

// Search Pages
const SearchResults = lazy(() => import('./spa-pages/search/SearchResults'));

// Order Pages
const Cart = lazy(() => import('./spa-pages/order/Cart'));
const Checkout = lazy(() => import('./spa-pages/order/Checkout'));
const OrderConfirmation = lazy(() => import('./spa-pages/order/OrderConfirmation'));
const MyOrders = lazy(() => import('./spa-pages/order/MyOrders'));
const OrderDetails = lazy(() => import('./spa-pages/order/OrderDetails'));
const ShopOrders = lazy(() => import('./spa-pages/order/ShopOrders'));
const MyCreditAccounts = lazy(() => import('./spa-pages/credit/MyCreditAccounts'));
const ShopCreditAccounts = lazy(() => import('./spa-pages/credit/ShopCreditAccounts'));

// Payment Pages
const PaymentCallback = lazy(() => import('./spa-pages/payment/PaymentCallback'));

// Account / Payouts (Shop Owner)
const ShopAccount = lazy(() => import('./spa-pages/account/ShopAccount'));

// Profile Pages
const Profile = lazy(() => import('./spa-pages/profile/Profile'));
const ChangePassword = lazy(() => import('./spa-pages/profile/ChangePassword'));
const Favorites = lazy(() => import('./spa-pages/Favorites'));

// Service Pages (Shop Owner)
const MyServices = lazy(() => import('./spa-pages/service/MyServices'));
const ServiceList = lazy(() => import('./spa-pages/service/ServiceList'));
const CreateService = lazy(() => import('./spa-pages/service/CreateService'));
const EditService = lazy(() => import('./spa-pages/service/EditService'));

// Service Public Pages
const ServiceDetails = lazy(() => import('./spa-pages/service/ServiceDetails'));
const AllServices = lazy(() => import('./spa-pages/service/AllServices'));
const AllShops = lazy(() => import('./spa-pages/shop/AllShops'));

// Location pages
const LocationsIndex = lazy(() => import('./spa-pages/location/LocationsIndex'));
const LocationPage = lazy(() => import('./spa-pages/location/LocationPage'));
const ResearchIndex = lazy(() => import('./spa-pages/research/ResearchIndex'));
const ResearchReport = lazy(() => import('./spa-pages/research/ResearchReport'));

// Product Public Pages
const AllProducts = lazy(() => import('./spa-pages/product/AllProducts'));

// Comparisons
const ComparePage = lazy(() => import('./spa-pages/compare/ComparePage'));

// Appointment Pages (Shop Owner)
const ShopAppointments = lazy(() => import('./spa-pages/appointment/ShopAppointments'));

// Booking Pages (Customer)
const BookingFlow = lazy(() => import('./spa-pages/booking/BookingFlow'));
const StandaloneBookingFlow = lazy(() => import('./spa-pages/booking/StandaloneBookingFlow'));
const MyBookings = lazy(() => import('./spa-pages/booking/MyBookings'));

// Delivery Operations (standalone console, its own chrome)
const DeliveryDashboard = lazy(() => import('./spa-pages/delivery/DeliveryDashboard'));

// Admin Pages
const AdminDashboard = lazy(() => import('./spa-pages/admin/Dashboard'));
const UsersList = lazy(() => import('./spa-pages/admin/UsersList'));
const ShopsVerification = lazy(() => import('./spa-pages/admin/ShopsVerification'));
const ServicesVerification = lazy(() => import('./spa-pages/admin/ServicesVerification'));
const AuditLogs = lazy(() => import('./spa-pages/admin/AuditLogs'));
const SystemHealth = lazy(() => import('./spa-pages/admin/SystemHealth'));
const ContentHealth = lazy(() => import('./spa-pages/admin/ContentHealth'));
const ReferralTraffic = lazy(() => import('./spa-pages/admin/ReferralTraffic'));
const ResearchAdmin = lazy(() => import('./spa-pages/admin/ResearchAdmin'));
const AiContentAdmin = lazy(() => import('./spa-pages/admin/AiContentAdmin'));
const AdminReports = lazy(() => import('./spa-pages/admin/Reports'));
const CatalogControlCenter = lazy(() => import('./spa-pages/admin/catalog/CatalogControlCenter'));
const CategoriesManagement = lazy(() => import('./spa-pages/admin/CategoriesManagement'));
const AdminAllOrders = lazy(() => import('./spa-pages/admin/AdminAllOrders'));
const AdminServiceOrders = lazy(() => import('./spa-pages/admin/AdminServiceOrders'));
const AdminShopDetail = lazy(() => import('./spa-pages/admin/AdminShopDetail'));
const AdminShopsList = lazy(() => import('./spa-pages/admin/AdminShopsList'));

// MAINTENANCE MODE TOGGLE
// Off by default — the site is live. Set VITE_MAINTENANCE_MODE=true (in Vercel's
// environment variables, or frontend/.env locally) and redeploy to show only the
// "Buyntra Under Maintenance" page. Defaulting the other way once left the whole
// site locked on a build where nobody had set the variable at all.
const IS_MAINTENANCE_MODE = (process.env.NEXT_PUBLIC_MAINTENANCE_MODE || process.env.VITE_MAINTENANCE_MODE) === 'true';

function App() {
  if (IS_MAINTENANCE_MODE) {
    return <Maintenance />;
  }

  return (
    <>
      {/* Route-level defaults (noindex outside the public allowlist); pages
          with their own <Seo> override these. */}
      <Seo fallback />

      {/* First-party referral counters (how visits arrive; utils/referral.js). */}
      <ReferralTracker />

      {/* Thin loading bar for page loads and user actions (utils/loadingTracker). */}
      <TopProgressBar />

      {/* Opened when someone tries to order or book a sample listing. */}
      <DemoNoticeModal />

      <ScrollToTop />

      <Suspense fallback={<RouteFallback fullScreen />}>
      <Routes>
        {/* SHOP OWNER ROUTES (uses ShopLayout) */}
        <Route path="/dashboard" element={<ShopLayout />}>
          <Route index element={<Navigate to="my-shops" replace />} />
          <Route path="my-shops" element={
            <ProtectedRoute requiredRole="shop_owner">
              <MyShops />
            </ProtectedRoute>
          } />
          {/* Top-level service management — no shop needed */}
          <Route path="my-services" element={
            <ProtectedRoute requiredRole="shop_owner">
              <MyServices />
            </ProtectedRoute>
          } />
          <Route path="create-service" element={
            <ProtectedRoute requiredRole="shop_owner">
              <CreateService />
            </ProtectedRoute>
          } />
          <Route path="edit-service/:serviceId" element={
            <ProtectedRoute requiredRole="shop_owner">
              <EditService />
            </ProtectedRoute>
          } />
          <Route path="my-appointments" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ShopAppointments />
            </ProtectedRoute>
          } />
          <Route path="create-shop" element={
            <ProtectedRoute requiredRole="shop_owner">
              <CreateShop />
            </ProtectedRoute>
          } />
          <Route path="edit-shop/:id" element={
            <ProtectedRoute requiredRole="shop_owner">
              <EditShop />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/products" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ProductList />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/create-product" element={
            <ProtectedRoute requiredRole="shop_owner">
              <CreateProduct />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/add-inventory" element={
            <ProtectedRoute requiredRole="shop_owner">
              <AddInventoryItem />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/edit-product/:productId" element={
            <ProtectedRoute requiredRole="shop_owner">
              <EditProduct />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/bulk-upload" element={
            <ProtectedRoute requiredRole="shop_owner">
              <BulkUpload />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/inventory" element={
            <ProtectedRoute requiredRole="shop_owner">
              <InventoryList />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/update-inventory/:productId" element={
            <ProtectedRoute requiredRole="shop_owner">
              <UpdateInventory />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/inventory/:inventoryId" element={
            <ProtectedRoute requiredRole="shop_owner">
              <UpdateInventory />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/low-stock" element={
            <ProtectedRoute requiredRole="shop_owner">
              <LowStockAlerts />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/bulk-update-inventory" element={
            <ProtectedRoute requiredRole="shop_owner">
              <BulkUpdateInventory />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/orders" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ShopOrders />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/credit-accounts" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ShopCreditAccounts />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/account" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ShopAccount />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/orders/:id" element={
            <ProtectedRoute requiredRole="shop_owner">
              <OrderDetails />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/details" element={
            <ProtectedRoute requiredRole="shop_owner">
              <MyShopDetails />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/services" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ServiceList />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/create-service" element={
            <ProtectedRoute requiredRole="shop_owner">
              <CreateService />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/edit-service/:serviceId" element={
            <ProtectedRoute requiredRole="shop_owner">
              <EditService />
            </ProtectedRoute>
          } />
          <Route path="shop/:shopId/appointments" element={
            <ProtectedRoute requiredRole="shop_owner">
              <ShopAppointments />
            </ProtectedRoute>
          } />
          <Route path="notifications" element={
            <ProtectedRoute requiredRole="shop_owner">
              <Notifications />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="my-shops" replace />} />
        </Route>

        {/* ADMIN ROUTES (uses AdminLayout) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="users" element={
            <ProtectedRoute requiredRole="admin">
              <UsersList />
            </ProtectedRoute>
          } />
          <Route path="catalog" element={
            <ProtectedRoute requiredRole="admin">
              <CatalogControlCenter />
            </ProtectedRoute>
          } />
          <Route path="shops-verification" element={
            <ProtectedRoute requiredRole="admin">
              <ShopsVerification />
            </ProtectedRoute>
          } />
          <Route path="services-verification" element={
            <ProtectedRoute requiredRole="admin">
              <ServicesVerification />
            </ProtectedRoute>
          } />
          <Route path="categories" element={
            <ProtectedRoute requiredRole="admin">
              <CategoriesManagement />
            </ProtectedRoute>
          } />
          <Route path="audit-logs" element={
            <ProtectedRoute requiredRole="admin">
              <AuditLogs />
            </ProtectedRoute>
          } />
          <Route path="content-health" element={
            <ProtectedRoute requiredRole="admin">
              <ContentHealth />
            </ProtectedRoute>
          } />
          <Route path="ai-content" element={
            <ProtectedRoute requiredRole="admin">
              <AiContentAdmin />
            </ProtectedRoute>
          } />
          <Route path="research" element={
            <ProtectedRoute requiredRole="admin">
              <ResearchAdmin />
            </ProtectedRoute>
          } />
          <Route path="referrals" element={
            <ProtectedRoute requiredRole="admin">
              <ReferralTraffic />
            </ProtectedRoute>
          } />
          <Route path="system-health" element={
            <ProtectedRoute requiredRole="admin">
              <SystemHealth />
            </ProtectedRoute>
          } />
          <Route path="analytics" element={
            <ProtectedRoute requiredRole="admin">
              <AdminReports />
            </ProtectedRoute>
          } />
          <Route path="orders" element={
            <ProtectedRoute requiredRole="admin">
              <AdminAllOrders />
            </ProtectedRoute>
          } />
          <Route path="service-orders" element={
            <ProtectedRoute requiredRole="admin">
              <AdminServiceOrders />
            </ProtectedRoute>
          } />
          <Route path="shops" element={
            <ProtectedRoute requiredRole="admin">
              <AdminShopsList />
            </ProtectedRoute>
          } />
          <Route path="shops/:shopId" element={
            <ProtectedRoute requiredRole="admin">
              <AdminShopDetail />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* DELIVERY OPERATIONS (standalone — deliberately outside every layout
            shell, so the console fills the screen and carries no customer or
            seller navigation) */}
        <Route path="/delivery-dashboard" element={
          <ProtectedRoute allowedRoles={['delivery', 'admin']}>
            <DeliveryDashboard />
          </ProtectedRoute>
        } />

        {/* PUBLIC & CUSTOMER ROUTES (uses default Layout) */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/shipping-returns" element={<ShippingReturns />} />
          <Route path="/sell" element={<SellOnBuyntra />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/shops" element={<AllShops />} />
          <Route path="/shops/:id" element={<ShopDetails />} />
          <Route path="/products" element={<AllProducts />} />
          {/* Product category pages: /products/c/<category>[/<subcategory>] */}
          <Route path="/products/c" element={<Navigate to="/products" replace />} />
          <Route path="/products/c/:categorySlug" element={<AllProducts />} />
          <Route path="/products/c/:categorySlug/:subcategorySlug" element={<AllProducts />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/services" element={<AllServices />} />
          {/* Location pages: /locations[/<state>[/<city>[/<business-category>]]] */}
          <Route path="/locations" element={<LocationsIndex />} />
          <Route path="/locations/:stateSlug" element={<LocationPage />} />
          <Route path="/locations/:stateSlug/:citySlug" element={<LocationPage />} />
          <Route path="/locations/:stateSlug/:citySlug/:categorySlug" element={<LocationPage />} />

          {/* Original research: /research and published reports */}
          <Route path="/research" element={<ResearchIndex />} />
          <Route path="/research/:slug" element={<ResearchReport />} />
          <Route path="/services/:id" element={<ServiceDetails />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:type/:segment" element={<ComparePage />} />

          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Protected Customer Routes */}
          <Route path="/cart" element={
            <ProtectedRoute requiredRole="customer">
              <Cart />
            </ProtectedRoute>
          } />
          <Route path="/checkout" element={
            <ProtectedRoute requiredRole="customer">
              <Checkout />
            </ProtectedRoute>
          } />
          <Route path="/order-confirmation/:id" element={
            <ProtectedRoute requiredRole="customer">
              <OrderConfirmation />
            </ProtectedRoute>
          } />
          <Route path="/orders" element={
            <ProtectedRoute requiredRole="customer">
              <MyOrders />
            </ProtectedRoute>
          } />
          <Route path="/credit-accounts" element={
            <ProtectedRoute requiredRole="customer">
              <MyCreditAccounts />
            </ProtectedRoute>
          } />
          <Route path="/orders/:id" element={
            <ProtectedRoute>
              <OrderDetails />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } />
          <Route path="/favorites" element={
            <ProtectedRoute requiredRole="customer">
              <Favorites />
            </ProtectedRoute>
          } />
          <Route path="/change-password" element={
            <ProtectedRoute>
              <ChangePassword />
            </ProtectedRoute>
          } />
          <Route path="/payment/callback" element={
            <ProtectedRoute requiredRole="customer">
              <PaymentCallback />
            </ProtectedRoute>
          } />
          <Route path="/book/:shopId/:serviceId" element={
            <ProtectedRoute requiredRole="customer">
              <BookingFlow />
            </ProtectedRoute>
          } />
          <Route path="/book/service/:serviceId" element={
            <ProtectedRoute requiredRole="customer">
              <StandaloneBookingFlow />
            </ProtectedRoute>
          } />
          <Route path="/my-bookings" element={
            <ProtectedRoute requiredRole="customer">
              <MyBookings />
            </ProtectedRoute>
          } />

          {/* Error Routes */}
          <Route path="/401" element={<Unauthorized />} />
          <Route path="/404" element={<NotFound />} />
        </Route>

        {/* Global Catch-all */}
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
      </Suspense>
    </>
  );
}

export default App;

