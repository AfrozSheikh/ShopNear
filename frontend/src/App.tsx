import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Layout from './components/layout/Layout';
import AdminLayout from './components/layout/AdminLayout';
import ShopLayout from './components/layout/ShopLayout';

// Auth Pages
import Login from './spa-pages/auth/Login';
import Register from './spa-pages/auth/Register';
import VerifyOTP from './spa-pages/auth/VerifyOTP';
import ForgotPassword from './spa-pages/auth/ForgotPassword';
import ResetPassword from './spa-pages/auth/ResetPassword';

// Public Pages
import Home from './spa-pages/Home';
import About from './spa-pages/About';
import Contact from './spa-pages/Contact';
import FAQ from './spa-pages/shop/FAQ';
import PrivacyPolicy from './spa-pages/Privacy';
import TermsOfService from './spa-pages/TermsOfService';
import ShippingReturns from './spa-pages/ShippingReturns';
import SellOnShopNear from './spa-pages/SellOnShopNear';

// Error Pages
import NotFound from './spa-pages/NotFound';
import Unauthorized from './spa-pages/Unauthorized';

// Shop Pages
import ShopDetails from './spa-pages/shop/ShopDetails';
import CreateShop from './spa-pages/shop/CreateShop';
import EditShop from './spa-pages/shop/EditShop';
import MyShops from './spa-pages/shop/MyShops';
import MyShopDetails from './spa-pages/shop/MyShopDetails';

// Product Pages
import ProductList from './spa-pages/product/ProductList';
import ProductDetails from './spa-pages/product/ProductDetails';
import CreateProduct from './spa-pages/product/CreateProduct';
import EditProduct from './spa-pages/product/EditProduct';
import BulkUpload from './spa-pages/product/BulkUpload';

// Inventory Pages
import InventoryList from './spa-pages/inventory/InventoryList';
import AddInventoryItem from './spa-pages/inventory/AddInventoryItem';
import UpdateInventory from './spa-pages/inventory/UpdateInventory';
import BulkUpdateInventory from './spa-pages/inventory/BulkUpdateInventory';
import LowStockAlerts from './spa-pages/inventory/LowStockAlerts';

// Search Pages
import SearchResults from './spa-pages/search/SearchResults';

// Order Pages
import Cart from './spa-pages/order/Cart';
import Checkout from './spa-pages/order/Checkout';
import OrderConfirmation from './spa-pages/order/OrderConfirmation';
import MyOrders from './spa-pages/order/MyOrders';
import OrderDetails from './spa-pages/order/OrderDetails';
import ShopOrders from './spa-pages/order/ShopOrders';
import MyCreditAccounts from './spa-pages/credit/MyCreditAccounts';
import ShopCreditAccounts from './spa-pages/credit/ShopCreditAccounts';

// Payment Pages
import PaymentCallback from './spa-pages/payment/PaymentCallback';

// Profile Pages
import Profile from './spa-pages/profile/Profile';
import ChangePassword from './spa-pages/profile/ChangePassword';
import Favorites from './spa-pages/Favorites';

// Service Pages (Shop Owner)
import MyServices from './spa-pages/service/MyServices';
import ServiceList from './spa-pages/service/ServiceList';
import CreateService from './spa-pages/service/CreateService';
import EditService from './spa-pages/service/EditService';

// Service Public Pages
import ServiceDetails from './spa-pages/service/ServiceDetails';
import AllServices from './spa-pages/service/AllServices';
import AllShops from './spa-pages/shop/AllShops';

// Product Public Pages
import AllProducts from './spa-pages/product/AllProducts';

// Appointment Pages (Shop Owner)
import ShopAppointments from './spa-pages/appointment/ShopAppointments';

// Booking Pages (Customer)
import BookingFlow from './spa-pages/booking/BookingFlow';
import StandaloneBookingFlow from './spa-pages/booking/StandaloneBookingFlow';
import MyBookings from './spa-pages/booking/MyBookings';

// Admin Pages
import AdminDashboard from './spa-pages/admin/Dashboard';
import UsersList from './spa-pages/admin/UsersList';
import ShopsVerification from './spa-pages/admin/ShopsVerification';
import AuditLogs from './spa-pages/admin/AuditLogs';
import SystemHealth from './spa-pages/admin/SystemHealth';
import AdminReports from './spa-pages/admin/Reports';
import CatalogControlCenter from './spa-pages/admin/catalog/CatalogControlCenter';

// Protected Route Component
import ProtectedRoute from './components/layout/ProtectedRoute';
import ScrollToTop from './components/layout/ScrollToTop';

function App() {
  return (
    <>
      <Helmet>
        <title>ShopNear — Discover Shops & Products Near You</title>
        <meta name="description" content="ShopNear connects you with shops, real-time stock, and same-day delivery from stores around you. Find nearby groceries, electronics, fashion, services & more." />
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
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>

        {/* PUBLIC & CUSTOMER ROUTES (uses default Layout) */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/shipping-returns" element={<ShippingReturns />} />
          <Route path="/sell" element={<SellOnShopNear />} />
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

