import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminApi } from '../../api/admin';
import { USER_ROLES } from '../../utils/constants';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  UserCircleIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  NoSymbolIcon,
  CheckCircleIcon,
  XCircleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  EnvelopeIcon,
  PhoneIcon,
  ChartBarIcon,
  BuildingStorefrontIcon
} from '@heroicons/react/24/outline';

const UsersList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [filters, setFilters] = useState({
    role: 'all',
  });

  const [stats, setStats] = useState({
    total: 0,
    customers: 0,
    shopOwners: 0,
    admins: 0,
    active: 0,
    inactive: 0,
  });

  useEffect(() => {
    fetchUsers();
  }, [filters, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: 100, // Fetch up to 100 for now
        search: searchTerm,
      };
      
      if (filters.role !== 'all') {
        params.role = filters.role;
      }

      const response = await adminApi.getUsers(params);
      const fetchedUsers = response.data?.users || [];
      setUsers(fetchedUsers);
      
      // Calculate inline stats for the fetched users page
      const total = fetchedUsers.length;
      const customers = fetchedUsers.filter(u => u.role === USER_ROLES.CUSTOMER).length;
      const shopOwners = fetchedUsers.filter(u => u.role === USER_ROLES.SHOP_OWNER).length;
      const admins = fetchedUsers.filter(u => u.role === USER_ROLES.ADMIN).length;
      const active = fetchedUsers.filter(u => u.isActive).length;
      const inactive = fetchedUsers.filter(u => !u.isActive).length;

      setStats({ total, customers, shopOwners, admins, active, inactive });
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (userId, targetStatus) => {
    try {
      await adminApi.updateUserStatus(userId, targetStatus);
      toast.success(`User ${targetStatus ? 'activated' : 'deactivated'} successfully`);
      fetchUsers();
      setSelectedUser(null);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update user status');
    }
  };

  const getStatusBadge = (isActive) => {
    if (isActive) {
      return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Active</span>;
    }
    return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-secondary-100 text-secondary-700 border border-secondary-200">Inactive</span>;
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return <ShieldCheckIcon className="h-5 w-5 text-purple-500" />;
      case USER_ROLES.SHOP_OWNER:
        return <UserGroupIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <UserCircleIcon className="h-5 w-5 text-secondary-500" />;
    }
  };

  if (loading && users.length === 0) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
             {[...Array(6)].map((_, i) => (
                <div key={i} className="h-24 bg-secondary-200 rounded-2xl"></div>
             ))}
          </div>
          <div className="h-96 bg-secondary-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">User Management</h1>
        <p className="text-secondary-500 text-sm">
          View, filter, and manage permissions for all users on the platform.
        </p>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
      >
        <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-secondary-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-secondary-900">{stats.total}</p>
          <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mt-1">Total Users</p>
        </div>
        <div className="bg-emerald-50/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-emerald-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-emerald-700">{stats.customers}</p>
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mt-1">Customers</p>
        </div>
        <div className="bg-blue-50/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-blue-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-blue-700">{stats.shopOwners}</p>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mt-1">Shop Owners</p>
        </div>
        <div className="bg-purple-50/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-purple-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-purple-700">{stats.admins}</p>
          <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider mt-1">Admins</p>
        </div>
        <div className="bg-emerald-50/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-emerald-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mt-1">Active</p>
        </div>
        <div className="bg-red-50/80 backdrop-blur-xl p-4 rounded-2xl shadow-sm border border-red-100 flex flex-col justify-center text-center hover:-translate-y-1 transition-transform">
          <p className="text-2xl font-bold text-red-700">{stats.inactive}</p>
          <p className="text-xs font-semibold text-red-600 uppercase tracking-wider mt-1">Inactive</p>
        </div>
      </motion.div>

      {/* Filters and Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/80 backdrop-blur-xl shadow-sm rounded-2xl p-4 border border-secondary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap gap-2">
          {['all', USER_ROLES.CUSTOMER, USER_ROLES.SHOP_OWNER, USER_ROLES.ADMIN].map((f) => (
            <button
              key={f}
              onClick={() => setFilters({ ...filters, role: f })}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors capitalize ${
                filters.role === f
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              {f === 'all' ? 'All Roles' : f.replace('_', ' ')}
            </button>
          ))}
        </div>
        
        <div className="relative">
           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
             <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
           </div>
           <input
             type="text"
             placeholder="Search name, email..."
             value={searchTerm}
             onChange={(e) => setSearchTerm(e.target.value)}
             className="block w-full pl-10 pr-3 py-2 border border-secondary-200 rounded-xl leading-5 bg-white placeholder-secondary-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-shadow"
           />
        </div>
      </motion.div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white shadow-sm overflow-hidden rounded-2xl border border-secondary-100"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-secondary-100">
              {users.length === 0 ? (
                 <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-secondary-500 text-sm">
                       <UserGroupIcon className="h-12 w-12 mx-auto text-secondary-300 mb-3" />
                       No users found matching your criteria.
                    </td>
                 </tr>
              ) : users.map((user) => (
                <tr key={user._id} className="hover:bg-primary-50/50 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        {user.profile?.avatar ? (
                          <img
                            className="h-10 w-10 rounded-full object-cover border border-secondary-200"
                            src={user.profile.avatar}
                            alt=""
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center border border-primary-200">
                            <span className="text-primary-700 font-bold text-sm">
                               {user.fullName ? user.fullName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-secondary-900 group-hover:text-primary-700 transition-colors">
                          {user.fullName || 'No Name Provided'}
                        </div>
                        <div className="text-sm text-secondary-500 max-w-[150px] truncate">
                          @{user.email.split('@')[0]}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-secondary-900 flex items-center">
                       <EnvelopeIcon className="h-3.5 w-3.5 mr-1.5 text-secondary-400" />
                       <span className="truncate max-w-[180px]">{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="text-sm text-secondary-500 mt-1 flex items-center">
                         <PhoneIcon className="h-3.5 w-3.5 mr-1.5 text-secondary-400" />
                         {user.phone}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getRoleIcon(user.role)}
                      <span className="ml-2 text-sm font-medium text-secondary-700 capitalize">
                        {user.role.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(user.isActive)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500">
                    {format(new Date(user.createdAt || Date.now()), 'MMM md, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => setSelectedUser(user)}
                      className="text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg transition-colors font-semibold"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* User Management Modal */}
      <AnimatePresence>
        {selectedUser && (
          <UserManagementModal
            user={selectedUser}
            onClose={() => setSelectedUser(null)}
            onAction={(actionPayload) => handleStatusChange(selectedUser._id, actionPayload.isActive)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// User Management Modal inline
function UserManagementModal({ user, onClose, onAction }) {
  const [selectedAction, setSelectedAction] = useState('');
  const [userShops, setUserShops] = useState([]);
  const [loadingShops, setLoadingShops] = useState(false);

  useEffect(() => {
    if (user.role === 'shop_owner') {
      fetchUserShops();
    }
  }, [user]);

  const fetchUserShops = async () => {
    try {
      setLoadingShops(true);
      const response = await adminApi.getAllShops({ owner: user._id });
      setUserShops(response.data.shops);
    } catch (error) {
      toast.error('Failed to load user shops');
    } finally {
      setLoadingShops(false);
    }
  };

  const handleConfirm = () => {
    if (selectedAction === 'activate') {
       onAction({ isActive: true });
    } else if (selectedAction === 'deactivate') {
       onAction({ isActive: false });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         exit={{ opacity: 0 }}
         className="absolute inset-0 bg-secondary-900/40 backdrop-blur-sm" 
         onClick={onClose} 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-2xl max-w-2xl w-full relative z-10 shadow-xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-secondary-100 flex justify-between items-center bg-secondary-50/50">
          <div>
            <h3 className="text-lg font-bold text-secondary-900 flex items-center">
              <UserCircleIcon className="h-6 w-6 mr-2 text-primary-500" />
              Manage User Profile
            </h3>
            <p className="text-xs text-secondary-500 mt-1 ml-8">{user.fullName || user.email}</p>
          </div>
          <button
            onClick={onClose}
            className="text-secondary-400 hover:text-secondary-600 transition-colors p-1"
          >
            <XCircleIcon className="h-7 w-7" />
          </button>
        </div>

        <div className="px-6 py-6">
          {/* User Information */}
          <div className="bg-secondary-50 rounded-xl p-5 mb-6 border border-secondary-100">
            <div className="grid grid-cols-2 gap-y-5 gap-x-6">
              <div>
                <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1 flex items-center"><EnvelopeIcon className="h-3.5 w-3.5 mr-1"/>Email Access</p>
                <p className="text-sm font-semibold text-secondary-900 truncate">{user.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1 flex items-center"><PhoneIcon className="h-3.5 w-3.5 mr-1"/>Contact Phone</p>
                <p className="text-sm font-semibold text-secondary-900">
                  {user.phone || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1 flex items-center"><ShieldCheckIcon className="h-3.5 w-3.5 mr-1"/>System Role</p>
                <p className="text-sm font-semibold text-secondary-900 capitalize px-2 py-0.5 border border-secondary-200 bg-white rounded truncate w-max">{user.role.replace('_', ' ')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">Current Status</p>
                <div className="mt-1">
                   {user.isActive ? (
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Active</span>
                   ) : (
                      <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-700 border border-red-200">Inactive</span>
                   )}
                </div>
              </div>
            </div>
          </div>

          {/* User's Shops Summary (If Shop Owner) */}
          {user.role === 'shop_owner' && (
            <div className="mb-6">
              <h4 className="text-sm font-bold text-secondary-900 mb-3 flex items-center">
                <BuildingStorefrontIcon className="h-4 w-4 mr-1.5 text-primary-500" />
                Owned Shops
              </h4>
              {loadingShops ? (
                <div className="text-sm text-secondary-500 py-3 text-center border border-dashed rounded-xl">Loading shops...</div>
              ) : userShops.length === 0 ? (
                <div className="text-sm text-secondary-500 py-3 text-center border border-dashed rounded-xl bg-secondary-50">No shops found for this owner.</div>
              ) : (
                <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {userShops.map((shop) => (
                    <div key={shop._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white border border-secondary-100 rounded-xl shadow-sm hover:border-primary-200 transition-colors">
                      <div className="mb-2 sm:mb-0">
                        <p className="font-semibold text-secondary-900 text-sm">{shop.name}</p>
                        <p className="text-xs text-secondary-500 flex items-center mt-0.5">
                           <span className="capitalize">{shop.businessCategory}</span>
                           <span className="mx-1.5">•</span>
                           {shop.address?.city}
                        </p>
                      </div>
                      <div>
                        {shop.status === 'approved' && <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-700 border border-emerald-200 uppercase">Approved</span>}
                        {shop.status === 'pending' && <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-700 border border-amber-200 uppercase">Pending</span>}
                        {shop.status === 'rejected' && <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-700 border border-red-200 uppercase">Rejected</span>}
                        {!shop.isActive && <span className="ml-1 px-2 py-0.5 text-[10px] font-bold rounded bg-secondary-100 text-secondary-700 border border-secondary-200 uppercase">Inactive</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-secondary-900 mb-3">
                Select Administrative Action
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {!user.isActive ? (
                  <button
                    onClick={() => setSelectedAction('activate')}
                    className={`flex flex-col items-center justify-center p-5 border-2 rounded-xl transition-all ${
                      selectedAction === 'activate'
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-secondary-100 hover:border-emerald-300 bg-white'
                    }`}
                  >
                    <CheckCircleIcon className={`h-8 w-8 mb-2 ${
                      selectedAction === 'activate' ? 'text-emerald-500' : 'text-secondary-400'
                    }`} />
                    <span className={`text-sm font-bold ${selectedAction === 'activate' ? 'text-emerald-700' : 'text-secondary-600'}`}>Activate Account</span>
                    <p className="text-xs text-secondary-500 mt-1 text-center">Restore user access to the platform</p>
                  </button>
                ) : (
                  <button
                    onClick={() => setSelectedAction('deactivate')}
                    className={`flex flex-col items-center justify-center p-5 border-2 rounded-xl transition-all ${
                      selectedAction === 'deactivate'
                        ? 'border-red-500 bg-red-50/50'
                        : 'border-secondary-100 hover:border-red-300 bg-white'
                    }`}
                  >
                    <NoSymbolIcon className={`h-8 w-8 mb-2 ${
                      selectedAction === 'deactivate' ? 'text-red-500' : 'text-secondary-400'
                    }`} />
                    <span className={`text-sm font-bold ${selectedAction === 'deactivate' ? 'text-red-700' : 'text-secondary-600'}`}>Deactivate Account</span>
                    <p className="text-xs text-secondary-500 mt-1 text-center">Revoke user access to the platform</p>
                  </button>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-6 mt-2">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-secondary-700 hover:bg-secondary-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={!selectedAction}
                className={`px-6 py-2.5 rounded-xl flex items-center justify-center text-sm font-bold text-white transition-all shadow-sm ${
                  selectedAction === 'activate'
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                    : selectedAction === 'deactivate'
                    ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                    : 'bg-secondary-300 cursor-not-allowed text-secondary-100 shadow-none'
                }`}
              >
                Confirm {selectedAction ? selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1) : ''}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default UsersList;