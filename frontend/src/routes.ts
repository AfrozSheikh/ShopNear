// Route Configuration File - Can be used for generating sitemaps or dynamic routing

import React from 'react';

// Import all page components for reference ok
import Home from './spa-pages/Home';
import About from './spa-pages/About';
import Contact from './spa-pages/Contact';
import FAQ from './spa-pages/shop/FAQ';
import PrivacyPolicy from './spa-pages/Privacy';
import TermsOfService from './spa-pages/TermsOfService';
import NotFound from './spa-pages/NotFound';
import Unauthorized from './spa-pages/Unauthorized';

import Login from './spa-pages/auth/Login';
import Register from './spa-pages/auth/Register';
import VerifyOTP from './spa-pages/auth/VerifyOTP';
import ForgotPassword from './spa-pages/auth/ForgotPassword';
import ResetPassword from './spa-pages/auth/ResetPassword';

import ShopList from './spa-pages/shop/ShopList';
import ShopDetails from './spa-pages/shop/ShopDetails';
import CreateShop from './spa-pages/shop/CreateShop';
import EditShop from './spa-pages/shop/EditShop';
import MyShops from './spa-pages/shop/MyShops';
import MyShopDetails from './spa-pages/shop/MyShopDetails';

import ProductList from './spa-pages/product/ProductList';
import ProductDetails from './spa-pages/product/ProductDetails';
import CreateProduct from './spa-pages/product/CreateProduct';
import EditProduct from './spa-pages/product/EditProduct';
import BulkUpload from './spa-pages/product/BulkUpload';

import InventoryList from './spa-pages/inventory/InventoryList';
import UpdateInventory from './spa-pages/inventory/UpdateInventory';
import LowStockAlerts from './spa-pages/inventory/LowStockAlerts';

import SearchResults from './spa-pages/search/SearchResults';

import Cart from './spa-pages/order/Cart';
import Checkout from './spa-pages/order/Checkout';
import OrderConfirmation from './spa-pages/order/OrderConfirmation';
import MyOrders from './spa-pages/order/MyOrders';
import OrderDetails from './spa-pages/order/OrderDetails';
import ShopOrders from './spa-pages/order/ShopOrders';
import MyCreditAccounts from './spa-pages/credit/MyCreditAccounts';
import ShopCreditAccounts from './spa-pages/credit/ShopCreditAccounts';
import ShopAccount from './spa-pages/account/ShopAccount';

import PaymentCallback from './spa-pages/payment/PaymentCallback';

import Profile from './spa-pages/profile/Profile';
import ChangePassword from './spa-pages/profile/ChangePassword';
import Favorites from './spa-pages/Favorites';

import AdminDashboard from './spa-pages/admin/Dashboard';
import Reports from './spa-pages/admin/Reports';
import UsersList from './spa-pages/admin/UsersList';
import ShopsVerification from './spa-pages/admin/ShopsVerification';
import ServicesVerification from './spa-pages/admin/ServicesVerification';
import AuditLogs from './spa-pages/admin/AuditLogs';
import SystemHealth from './spa-pages/admin/SystemHealth';
import CatalogControlCenter from './spa-pages/admin/catalog/CatalogControlCenter';
import CategoriesManagement from './spa-pages/admin/CategoriesManagement';
import AdminAllOrders from './spa-pages/admin/AdminAllOrders';
import AdminShopDetail from './spa-pages/admin/AdminShopDetail';
import AdminShopsList from './spa-pages/admin/AdminShopsList';

// Route categories for organization
export const publicRoutes = [
  { path: '/', component: Home, name: 'Home' },
  { path: '/about', component: About, name: 'About Us' },
  { path: '/contact', component: Contact, name: 'Contact' },
  { path: '/faq', component: FAQ, name: 'FAQ' },
  { path: '/privacy', component: PrivacyPolicy, name: 'Privacy Policy' },
  { path: '/terms', component: TermsOfService, name: 'Terms of Service' },
  { path: '/search', component: SearchResults, name: 'Search' },
  { path: '/shops/:id', component: ShopDetails, name: 'Shop Details' },
  { path: '/products/:id', component: ProductDetails, name: 'Product Details' },
  { path: '/401', component: Unauthorized, name: 'Unauthorized' },
  { path: '/404', component: NotFound, name: 'Not Found' },
];

export const authRoutes = [
  { path: '/login', component: Login, name: 'Login' },
  { path: '/register', component: Register, name: 'Register' },
  { path: '/verify-otp', component: VerifyOTP, name: 'Verify OTP' },
  { path: '/forgot-password', component: ForgotPassword, name: 'Forgot Password' },
  { path: '/reset-password', component: ResetPassword, name: 'Reset Password' },
];

export const customerRoutes = [
  { path: '/cart', component: Cart, name: 'Cart' },
  { path: '/checkout', component: Checkout, name: 'Checkout' },
  { path: '/order-confirmation/:id', component: OrderConfirmation, name: 'Order Confirmation' },
  { path: '/orders', component: MyOrders, name: 'My Orders' },
  { path: '/credit-accounts', component: MyCreditAccounts, name: 'My Credit Accounts' },
  { path: '/orders/:id', component: OrderDetails, name: 'Order Details' },
  { path: '/profile', component: Profile, name: 'Profile' },
  { path: '/favorites', component: Favorites, name: 'Favorite Shops' },
  { path: '/change-password', component: ChangePassword, name: 'Change Password' },
  { path: '/payment/callback', component: PaymentCallback, name: 'Payment Callback' },
];

export const shopOwnerRoutes = [
  { path: '/dashboard/my-shops', component: MyShops, name: 'My Shops' },
  { path: '/dashboard/create-shop', component: CreateShop, name: 'Create Shop' },
  { path: '/dashboard/edit-shop/:id', component: EditShop, name: 'Edit Shop' },
  { path: '/dashboard/shop/:shopId/products', component: ProductList, name: 'Shop Products' },
  { path: '/dashboard/shop/:shopId/create-product', component: CreateProduct, name: 'Create Product' },
  { path: '/dashboard/shop/:shopId/add-inventory', component: CreateProduct, name: 'Add Inventory' },
  { path: '/dashboard/shop/:shopId/edit-product/:productId', component: EditProduct, name: 'Edit Product' },
  { path: '/dashboard/shop/:shopId/bulk-upload', component: BulkUpload, name: 'Bulk Upload' },
  { path: '/dashboard/shop/:shopId/inventory', component: InventoryList, name: 'Inventory' },
  { path: '/dashboard/shop/:shopId/update-inventory/:productId', component: UpdateInventory, name: 'Update Inventory' },
  { path: '/dashboard/shop/:shopId/inventory/:inventoryId', component: UpdateInventory, name: 'Inventory Item Details' },
  { path: '/dashboard/shop/:shopId/low-stock', component: LowStockAlerts, name: 'Low Stock Alerts' },
  { path: '/dashboard/shop/:shopId/orders', component: ShopOrders, name: 'Shop Orders' },
  { path: '/dashboard/shop/:shopId/credit-accounts', component: ShopCreditAccounts, name: 'Customer Credit Accounts' },
  { path: '/dashboard/shop/:shopId/details', component: MyShopDetails, name: 'My Shop Details' },
  { path: '/dashboard/shop/:shopId/account', component: ShopAccount, name: 'Account & Payouts' },
];

export const adminRoutes = [
  { path: '/admin/dashboard', component: AdminDashboard, name: 'Admin Dashboard' },
  { path: '/admin/catalog', component: CatalogControlCenter, name: 'Catalog Control Center' },
  { path: '/admin/analytics', component: Reports, name: 'Analytics' },
  { path: '/admin/orders', component: AdminAllOrders, name: 'All Orders' },
  { path: '/admin/users', component: UsersList, name: 'User Management' },
  { path: '/admin/shops', component: AdminShopsList, name: 'All Shops' },
  { path: '/admin/shops/:shopId', component: AdminShopDetail, name: 'Shop Detail' },
  { path: '/admin/shops-verification', component: ShopsVerification, name: 'Shop Verification' },
  { path: '/admin/services-verification', component: ServicesVerification, name: 'Service Verification' },
  { path: '/admin/categories', component: CategoriesManagement, name: 'Service Categories' },
  { path: '/admin/audit-logs', component: AuditLogs, name: 'Audit Logs' },
  { path: '/admin/system-health', component: SystemHealth, name: 'System Health' },
];

// Combined route list for sitemap generation
export const allRoutes = [
  ...publicRoutes,
  ...authRoutes,
  ...customerRoutes,
  ...shopOwnerRoutes,
  ...adminRoutes,
];

// Helper function to check if a route requires authentication
export const getRouteAuthLevel = (path) => {
  // Check admin routes first (highest priority)
  if (adminRoutes.some(route => 
    typeof route.path === 'string' && 
    (route.path === path || path.startsWith(route.path.replace(/:\w+/g, '')))
  )) {
    return 'admin';
  }
  
  // Check shop owner routes
  if (shopOwnerRoutes.some(route => 
    typeof route.path === 'string' && 
    (route.path === path || path.startsWith(route.path.replace(/:\w+/g, '')))
  )) {
    return 'shop_owner';
  }
  
  // Check customer routes
  if (customerRoutes.some(route => 
    typeof route.path === 'string' && 
    (route.path === path || path.startsWith(route.path.replace(/:\w+/g, '')))
  )) {
    return 'customer';
  }
  
  // Public routes
  return 'public';
};

// Get route name for breadcrumbs
export const getRouteName = (path) => {
  const route = allRoutes.find(r => {
    if (typeof r.path !== 'string') return false;
    
    // Exact match
    if (r.path === path) return true;
    
    // Param match
    const routeParts = r.path.split('/');
    const pathParts = path.split('/');
    
    if (routeParts.length !== pathParts.length) return false;
    
    return routeParts.every((part, i) => 
      part.startsWith(':') || part === pathParts[i]
    );
  });
  
  return route?.name || 'Not Found';
};

export default {
  publicRoutes,
  authRoutes,
  customerRoutes,
  shopOwnerRoutes,
  adminRoutes,
  allRoutes,
  getRouteAuthLevel,
  getRouteName,
};

