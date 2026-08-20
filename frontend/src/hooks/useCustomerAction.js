import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES } from '../utils/constants';

const ROLE_DENIED_MESSAGE = {
  [USER_ROLES.SHOP_OWNER]: 'Shop owner accounts cannot place orders or bookings. Use a customer account to buy.',
  [USER_ROLES.ADMIN]: 'Admin accounts cannot place orders or bookings.',
};

/**
 * Gate for transactional actions (add to cart, buy, book, save, credit).
 *
 * Browsing is open to every role — only buying is customer-only, mirroring the
 * backend's restrictTo(USER_ROLES.CUSTOMER) on orders/appointments/credit.
 *
 * requireCustomer() returns true when the action may proceed. Otherwise it
 * explains why (sending guests to login) and returns false.
 */
export function useCustomerAction() {
  const { isAuthenticated, isCustomer, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const requireCustomer = (loginMessage = 'Please login to continue') => {
    if (!isAuthenticated) {
      toast.error(loginMessage);
      navigate('/login', { state: { from: location } });
      return false;
    }
    if (!isCustomer) {
      toast.error(ROLE_DENIED_MESSAGE[user?.role] || 'Only customer accounts can do this');
      return false;
    }
    return true;
  };

  return {
    canTransact: isAuthenticated && isCustomer,
    requireCustomer,
  };
}
