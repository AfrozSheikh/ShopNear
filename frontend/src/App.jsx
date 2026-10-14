import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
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
import Maintenance from './pages/Maintenance';
import Home from './pages/Home';

// Every page except Home is loaded on demand, so a visitor downloads only the
// code for the screens they open — the admin console, seller dashboard and
// charting libraries no longer ship to someone landing on the home page.

// Auth Pages

// The old "My Listings" page was folded into Inventory.
const ShopListingsRedirect = () => {
  const { shopId } = useParams();
  return <Navigate to={`/dashboard/shop/${shopId}/inventory`} replace />;
};

// /order-confirmation/:id was replaced by the order tracking page.
const OrderConfirmationRedirect = () => {
  const { id } = useParams();
  return <Navigate to={`/orders/${id}`} replace />;
};

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const VerifyOTP = lazy(() => import('./pages/auth/VerifyOTP'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

// Public Pages
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const FAQ = lazy(() => import('./pages/shop/FAQ'));
const PrivacyPolicy = lazy(() => import('./pages/Privacy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const ShippingReturns = lazy(() => import('./pages/ShippingReturns'));
const SellOnBuyntra = lazy(() => import('./pages/SellOnBuyntra'));

// Error Pages
const NotFound = lazy(() => import('./pages/NotFound'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));

// Shop Pages
const ShopDetails = lazy(() => import('./pages/shop/ShopDetails'));
const CreateShop = lazy(() => import('./pages/shop/CreateShop'));
const EditShop = lazy(() => import('./pages/shop/EditShop'));
const MyShops = lazy(() => import('./pages/shop/MyShops'));
const Notifications = lazy(() => import('./pages/Notifications'));
const MyShopDetails = lazy(() => import('./pages/shop/MyShopDetails'));

// Product Pages
const ProductDetails = lazy(() => import('./pages/product/ProductDetails'));
const CreateProduct = lazy(() => import('./pages/product/CreateProduct'));
const EditProduct = lazy(() => import('./pages/product/EditProduct'));
const BulkUpload = lazy(() => import('./pages/product/BulkUpload'));

// Inventory Pages
const InventoryList = lazy(() => import('./pages/inventory/InventoryList'));
const AddInventoryItem = lazy(() => import('./pages/inventory/AddInventoryItem'));
const UpdateInventory = lazy(() => import('./pages/inventory/UpdateInventory'));
const BulkUpdateInventory = lazy(() => import('./pages/inventory/BulkUpdateInventory'));
const LowStockAlerts = lazy(() => import('./pages/inventory/LowStockAlerts'));

// Search Pages
const SearchResults = lazy(() => import('./pages/search/SearchResults'));

// Order Pages
const Cart = lazy(() => import('./pages/order/Cart'));
const Checkout = lazy(() => import('./pages/order/Checkout'));
const MyOrders = lazy(() => import('./pages/order/MyOrders'));
const OrderDetails = lazy(() => import('./pages/order/OrderDetails'));
const ShopOrders = lazy(() => import('./pages/order/ShopOrders'));
const MyCreditAccounts = lazy(() => import('./pages/credit/MyCreditAccounts'));
const ShopCreditAccounts = lazy(() => import('./pages/credit/ShopCreditAccounts'));

// Payment Pages
const PaymentCallback = lazy(() => import('./pages/payment/PaymentCallback'));

// Account / Payouts (Shop Owner)
const ShopAccount = lazy(() => import('./pages/account/ShopAccount'));

// Profile Pages
const Profile = lazy(() => import('./pages/profile/Profile'));
const ChangePassword = lazy(() => import('./pages/profile/ChangePassword'));
const Favorites = lazy(() => import('./pages/Favorites'));

// Service Pages (Shop Owner)
const MyServices = lazy(() => import('./pages/service/MyServices'));
const ServiceList = lazy(() => import('./pages/service/ServiceList'));
const CreateService = lazy(() => import('./pages/service/CreateService'));
const EditService = lazy(() => import('./pages/service/EditService'));

// Service Public Pages
const ServiceDetails = lazy(() => import('./pages/service/ServiceDetails'));
const AllServices = lazy(() => import('./pages/service/AllServices'));
const AllShops = lazy(() => import('./pages/shop/AllShops'));

// Product Public Pages
const AllProducts = lazy(() => import('./pages/product/AllProducts'));

// Location Pages (built from approved shop and service addresses)
const LocationsIndex = lazy(() => import('./pages/location/LocationsIndex'));
const StateLocation = lazy(() => import('./pages/location/StateLocation'));
const CityLocation = lazy(() => import('./pages/location/CityLocation'));

// Side-by-side comparisons
const ComparePage = lazy(() => import('./pages/compare/ComparePage'));

// Programmatic catalog pages (categories, subcategories, brands)
const CatalogPage = lazy(() => import('./pages/catalog/CatalogPage'));

// Original research (published snapshots of Buyntra data)
const ResearchIndex = lazy(() => import('./pages/research/ResearchIndex'));
const ResearchReport = lazy(() => import('./pages/research/ResearchReport'));

// Appointment Pages (Shop Owner)
const ShopAppointments = lazy(() => import('./pages/appointment/ShopAppointments'));

// Booking Pages (Customer)
const BookingFlow = lazy(() => import('./pages/booking/BookingFlow'));
const StandaloneBookingFlow = lazy(() => import('./pages/booking/StandaloneBookingFlow'));
const MyBookings = lazy(() => import('./pages/booking/MyBookings'));

// Delivery Operations (standalone console, its own chrome)
const DeliveryDashboard = lazy(() => import('./pages/delivery/DeliveryDashboard'));
const PublicDeliveryPage = lazy(() => import('./pages/delivery/PublicDeliveryPage'));

// Admin Pages
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const UsersList = lazy(() => import('./pages/admin/UsersList'));
const ShopsVerification = lazy(() => import('./pages/admin/ShopsVerification'));
const ServicesVerification = lazy(() => import('./pages/admin/ServicesVerification'));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs'));
const SystemHealth = lazy(() => import('./pages/admin/SystemHealth'));
const AdminReports = lazy(() => import('./pages/admin/Reports'));
const CatalogControlCenter = lazy(() => import('./pages/admin/catalog/CatalogControlCenter'));
const CategoriesManagement = lazy(() => import('./pages/admin/CategoriesManagement'));
const AdminAllOrders = lazy(() => import('./pages/admin/AdminAllOrders'));
const AdminServiceOrders = lazy(() => import('./pages/admin/AdminServiceOrders'));
const AdminShopDetail = lazy(() => import('./pages/admin/AdminShopDetail'));
const AdminShopsList = lazy(() => import('./pages/admin/AdminShopsList'));
const ContentReview = lazy(() => import('./pages/admin/ContentReview'));
const ReferralTraffic = lazy(() => import('./pages/admin/ReferralTraffic'));
const ProgrammaticSeo = lazy(() => import('./pages/admin/ProgrammaticSeo'));
const AdminResearch = lazy(() => import('./pages/admin/Research'));
const AdminResearchEditor = lazy(() => import('./pages/admin/ResearchEditor'));
const AdminAiContent = lazy(() => import('./pages/admin/AiContent'));
const AdminAiContentEditor = lazy(() => import('./pages/admin/AiContentEditor'));

// MAINTENANCE MODE TOGGLE
// Off by default — the site is live. Set VITE_MAINTENANCE_MODE=true (in Vercel's
// environment variables, or frontend/.env locally) and redeploy to show only the
// "Buyntra Under Maintenance" page. Defaulting the other way once left the whole
// site locked on a build where nobody had set the variable at all.
const IS_MAINTENANCE_MODE = import.meta.env.VITE_MAINTENANCE_MODE === 'true';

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
          <Route path="shop/:shopId/products" element={<ShopListingsRedirect />} />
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
          <Route path="seo" element={
            <ProtectedRoute requiredRole="admin">
              <ProgrammaticSeo />
            </ProtectedRoute>
          } />
          <Route path="referrals" element={
            <ProtectedRoute requiredRole="admin">
              <ReferralTraffic />
            </ProtectedRoute>
          } />
          <Route path="research" element={
            <ProtectedRoute requiredRole="admin">
              <AdminResearch />
            </ProtectedRoute>
          } />
          <Route path="research/:id" element={
            <ProtectedRoute requiredRole="admin">
              <AdminResearchEditor />
            </ProtectedRoute>
          } />
          <Route path="ai-content" element={
            <ProtectedRoute requiredRole="admin">
              <AdminAiContent />
            </ProtectedRoute>
          } />
          <Route path="ai-content/:id" element={
            <ProtectedRoute requiredRole="admin">
              <AdminAiContentEditor />
            </ProtectedRoute>
          } />
          <Route path="content" element={
            <ProtectedRoute requiredRole="admin">
              <ContentReview />
            </ProtectedRoute>
          } />
          <Route path="audit-logs" element={
            <ProtectedRoute requiredRole="admin">
              <AuditLogs />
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
        {/* Public delivery verification — opened by delivery boys from the WhatsApp link, no login */}
        <Route path="/delivery/:token" element={<PublicDeliveryPage />} />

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
          <Route path="/products/c/:category" element={<CatalogPage kind="catalogCategory" />} />
          <Route path="/products/c/:category/:subcategory" element={<CatalogPage kind="catalogSubcategory" />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/brands/:brand" element={<CatalogPage kind="brand" />} />
          <Route path="/services" element={<AllServices />} />
          <Route path="/services/:id" element={<ServiceDetails />} />
          <Route path="/locations" element={<LocationsIndex />} />
          <Route path="/locations/:state" element={<StateLocation />} />
          <Route path="/locations/:state/:city" element={<CityLocation />} />
          <Route path="/locations/:state/:city/:category" element={<CityLocation />} />
          <Route path="/research" element={<ResearchIndex />} />
          <Route path="/research/:slug" element={<ResearchReport />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:type/:ids" element={<ComparePage />} />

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
          {/* Old confirmation links now land on the order's tracking page. */}
          <Route path="/order-confirmation/:id" element={<OrderConfirmationRedirect />} />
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
