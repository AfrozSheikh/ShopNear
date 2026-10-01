import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldExclamationIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES, ROLE_HOME_PATH } from '../../utils/constants';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'customer' | 'shop_owner' | 'admin' | 'delivery' | string;
  allowedRoles?: string[];
}

const ROLE_HOME_LABEL = {
  [USER_ROLES.CUSTOMER]: 'Continue shopping',
  [USER_ROLES.SHOP_OWNER]: 'Go to Seller Dashboard',
  [USER_ROLES.ADMIN]: 'Go to Admin Panel',
  [USER_ROLES.DELIVERY]: 'Go to Delivery Dashboard',
};

// Shown in place (URL preserved) when the account type can't use this page.
// Deliberately not a redirect — a silent teleport is what made the seller
// dashboard feel like a trap.
const RoleRestricted = ({ role, allowedRoles }: { role?: string; allowedRoles: string[] }) => {
  const customerOnly = allowedRoles.length === 1 && allowedRoles[0] === USER_ROLES.CUSTOMER;

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10 sm:py-16">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center">
          <ShieldExclamationIcon className="h-8 w-8 text-amber-500" />
        </div>
        <h1 className="text-2xl font-extrabold text-secondary-900 mb-2">
          {customerOnly ? 'Customer accounts only' : 'Not available for your account'}
        </h1>
        <p className="text-secondary-500 mb-5 sm:mb-8 leading-relaxed">
          {customerOnly
            ? 'Orders, bookings, saved shops and credit are only available on customer accounts. You can still browse every shop, product and service on Buyntra.'
            : 'Your account type does not have access to this page.'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-3 rounded-xl border-2 border-secondary-200 text-secondary-700 font-semibold hover:border-primary-300 hover:text-primary-600 hover:bg-primary-50 transition-all duration-200"
          >
            Browse marketplace
          </Link>
          <Link
            to={ROLE_HOME_PATH[role] || '/'}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 text-white font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/40 transition-all duration-200"
          >
            {ROLE_HOME_LABEL[role] || 'Go home'}
          </Link>
        </div>
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children, requiredRole, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const roles = allowedRoles || (requiredRole ? [requiredRole] : []);
  if (roles.length > 0 && !roles.includes(user?.role)) {
    return <RoleRestricted role={user?.role} allowedRoles={roles} />;
  }

  return children;
};

export default ProtectedRoute;
