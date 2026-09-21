import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Layout from './components/layout/Layout';
import AdminLayout from './components/layout/AdminLayout';
import ShopLayout from './components/layout/ShopLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyOTP from './pages/auth/VerifyOTP';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Public Pages
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import FAQ from './pages/shop/FAQ';
import PrivacyPolicy from './pages/Privacy';
import TermsOfService from './pages/TermsOfService';
import ShippingReturns from './pages/ShippingReturns';
import SellOnBuyntra from './pages/SellOnBuyntra';

// Error Pages
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';

// Shop Pages
import ShopDetails from './pages/shop/ShopDetails';
import CreateShop from './pages/shop/CreateShop';
import EditShop from './pages/shop/EditShop';
import MyShops from './pages/shop/MyShops';
import Notifications from './pages/Notifications';
import MyShopDetails from './pages/shop/MyShopDetails';

// Product Pages
import ProductList from './pages/product/ProductList';
import ProductDetails from './pages/product/ProductDetails';
import CreateProduct from './pages/product/CreateProduct';
import EditProduct from './pages/product/EditProduct';
import BulkUpload from './pages/product/BulkUpload';

// Inventory Pages
import InventoryList from './pages/inventory/InventoryList';
import AddInventoryItem from './pages/inventory/AddInventoryItem';
import UpdateInventory from './pages/inventory/UpdateInventory';
import BulkUpdateInventory from './pages/inventory/BulkUpdateInventory';
import LowStockAlerts from './pages/inventory/LowStockAlerts';

// Search Pages
import SearchResults from './pages/search/SearchResults';

// Order Pages
import Cart from './pages/order/Cart';
import Checkout from './pages/order/Checkout';
import OrderConfirmation from './pages/order/OrderConfirmation';
import MyOrders from './pages/order/MyOrders';
import OrderDetails from './pages/order/OrderDetails';
import ShopOrders from './pages/order/ShopOrders';
import MyCreditAccounts from './pages/credit/MyCreditAccounts';
import ShopCreditAccounts from './pages/credit/ShopCreditAccounts';

// Payment Pages
import PaymentCallback from './pages/payment/PaymentCallback';

// Profile Pages
import Profile from './pages/profile/Profile';
import ChangePassword from './pages/profile/ChangePassword';
import Favorites from './pages/Favorites';

// Service Pages (Shop Owner)
import MyServices from './pages/service/MyServices';
import ServiceList from './pages/service/ServiceList';
import CreateService from './pages/service/CreateService';
import EditService from './pages/service/EditService';

// Service Public Pages
import ServiceDetails from './pages/service/ServiceDetails';
import AllServices from './pages/service/AllServices';
import AllShops from './pages/shop/AllShops';

// Product Public Pages
import AllProducts from './pages/product/AllProducts';

// Appointment Pages (Shop Owner)
import ShopAppointments from './pages/appointment/ShopAppointments';

// Booking Pages (Customer)
import BookingFlow from './pages/booking/BookingFlow';
import StandaloneBookingFlow from './pages/booking/StandaloneBookingFlow';
import MyBookings from './pages/booking/MyBookings';

// Delivery Operations (standalone console, its own chrome)
import DeliveryDashboard from './pages/delivery/DeliveryDashboard';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import UsersList from './pages/admin/UsersList';
import ShopsVerification from './pages/admin/ShopsVerification';
import ServicesVerification from './pages/admin/ServicesVerification';
import AuditLogs from './pages/admin/AuditLogs';
import SystemHealth from './pages/admin/SystemHealth';
import AdminReports from './pages/admin/Reports';
import CatalogControlCenter from './pages/admin/catalog/CatalogControlCenter';
import CategoriesManagement from './pages/admin/CategoriesManagement';
import AdminAllOrders from './pages/admin/AdminAllOrders';
import AdminShopDetail from './pages/admin/AdminShopDetail';
import AdminShopsList from './pages/admin/AdminShopsList';

// Protected Route Component
import ProtectedRoute from './components/layout/ProtectedRoute';
import ScrollToTop from './components/layout/ScrollToTop';
import Maintenance from './pages/Maintenance';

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
      <Helmet>
        <title>Buyntra — Discover Shops & Products Near You</title>
        <meta name="description" content="Buyntra connects you with shops, real-time stock, and same-day delivery from stores around you. Find nearby groceries, electronics, fashion, services & more." />
      </Helmet>

      <ScrollToTop />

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
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/services" element={<AllServices />} />
          <Route path="/services/:id" element={<ServiceDetails />} />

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
    </>
  );
}

export default App;
