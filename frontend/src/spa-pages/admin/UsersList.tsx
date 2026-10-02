// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHeader } from '../../components/ui/Page';
import { adminApi } from '../../api/admin';
import { USER_ROLES } from '../../utils/constants';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';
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
  BuildingStorefrontIcon,
  SparklesIcon,
  TrashIcon,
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

  const handleUserAction = async (userId, actionPayload) => {
    try {
      if (actionPayload.actionType === 'delete') {
        await adminApi.deleteUser(userId);
        toast.success('User and all associated data deleted successfully');
      } else {
        const { isActive } = actionPayload;
        await adminApi.updateUserStatus(userId, isActive);
        toast.success(`User ${isActive ? 'activated' : 'deactivated'} successfully`);
      }
      fetchUsers();
      setSelectedUser(null);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to execute action');
    }
  };

  const getStatusBadge = (isActive) => {
    if (isActive) {
      return <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">Active</span>;
    }
    return <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-secondary-100 text-secondary-600 border border-secondary-300">Inactive</span>;
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case USER_ROLES.ADMIN:
        return <ShieldCheckIcon className="h-5 w-5 text-primary-600" />;
      case USER_ROLES.SHOP_OWNER:
        return <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />;
      default:
        return <UserCircleIcon className="h-5 w-5 text-secondary-500" />;
    }
  };

  if (loading && users.length === 0) return <UsersListSkeleton />;

  return (
    <div className="pb-8">
      <PageHeader title="Users" />

      <div className="space-y-4 sm:space-y-6">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
        >
          {[
            { label: 'Total Users', value: stats.total, color: 'text-secondary-900', bg: 'bg-white', border: 'border-secondary-100 hover:border-secondary-300' },
            { label: 'Customers', value: stats.customers, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-100 hover:border-primary-300' },
            { label: 'Shop Owners', value: stats.shopOwners, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-100 hover:border-primary-300' },
            { label: 'Admins', value: stats.admins, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-100 hover:border-primary-300' },
            { label: 'Active', value: stats.active, color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100 hover:border-emerald-300' },
            { label: 'Inactive', value: stats.inactive, color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-100 hover:border-red-300' },
          ].map((stat, i) => (
             <div key={i} className={`${stat.bg} ${stat.border} p-3.5 sm:p-5 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-default`}>
               <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
               <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 opacity-80 ${stat.color}`}>{stat.label}</p>
             </div>
          ))}
        </motion.div>

        {/* ═══════════════════════════════════════════════════════════
             FILTERS & SEARCH
           ═══════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white shadow-sm rounded-2xl p-3.5 sm:p-5 border border-secondary-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="flex flex-wrap gap-2">
            {[
               { id: 'all', label: 'All Roles' },
               { id: USER_ROLES.CUSTOMER, label: 'Customers' },
               { id: USER_ROLES.SHOP_OWNER, label: 'Shop Owners' },
               { id: USER_ROLES.ADMIN, label: 'Admins' }
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilters({ ...filters, role: f.id })}
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${
                  filters.role === f.id
                    ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-white shadow-md shadow-primary-500/20'
                    : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          
          <div className="relative w-full md:w-80">
             <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
               <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
             </div>
             <input
               type="text"
               placeholder="Search name, email, phone..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="block w-full pl-11 pr-4 py-3 border-2 border-secondary-100 rounded-xl bg-secondary-50/50 text-sm font-medium text-secondary-900 placeholder-secondary-400 focus:outline-none focus:ring-0 focus:border-primary-500 focus:bg-white transition-all shadow-sm"
             />
          </div>
        </motion.div>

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
                  <th className="px-6 py-5 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">User Profile</th>
                  <th className="px-6 py-5 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Contact Info</th>
                  <th className="px-6 py-5 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Role</th>
                  <th className="px-6 py-5 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Status</th>
                  <th className="px-6 py-5 text-left text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Joined Date</th>
                  <th className="px-6 py-5 text-right text-[10px] font-bold text-secondary-400 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-secondary-100">
                {users.length === 0 ? (
                   <tr>
                      <td colSpan="6" className="px-6 py-10 sm:py-16 text-center">
                         <div className="w-16 h-16 mx-auto rounded-2xl bg-secondary-50 flex items-center justify-center mb-4 border border-secondary-100">
                            <UserGroupIcon className="h-8 w-8 text-secondary-300" />
                         </div>
                         <p className="text-secondary-900 font-bold mb-1">No users found</p>
                         <p className="text-secondary-500 text-sm">Try adjusting your search or filters.</p>
                      </td>
                   </tr>
                ) : users.map((user) => (
                  <tr key={user._id} className="hover:bg-primary-50/30 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-500 p-0.5 shadow-sm">
                          {user.profile?.avatar ? (
                            <img
                              className="w-full h-full rounded-full object-cover border-2 border-white"
                              src={user.profile.avatar}
                              alt=""
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-primary-600 text-sm">
                               {user.fullName ? user.fullName.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-secondary-900 group-hover:text-primary-600 transition-colors">
                            {user.fullName || 'No Name Provided'}
                          </p>
                          <p className="text-xs font-semibold text-secondary-500 mt-0.5 max-w-[150px] truncate">
                            @{user.email.split('@')[0]}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-xs font-medium text-secondary-700 flex items-center mb-1 bg-secondary-50 inline-flex px-2 py-1 rounded-md border border-secondary-100">
                         <EnvelopeIcon className="h-3.5 w-3.5 mr-1.5 text-secondary-400" />
                         <span className="truncate max-w-[180px]">{user.email}</span>
                      </div>
                      <br/>
                      {user.phone && (
                        <div className="text-xs font-medium text-secondary-600 flex items-center inline-flex px-2 py-1">
                           <PhoneIcon className="h-3 w-3 mr-1.5 text-secondary-400" />
                           {user.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold capitalize
                         ${user.role === USER_ROLES.ADMIN ? 'bg-primary-50 text-primary-700 border border-primary-100' : 
                           user.role === USER_ROLES.SHOP_OWNER ? 'bg-primary-50 text-primary-700 border border-primary-100' : 
                           'bg-secondary-50 text-secondary-700 border border-secondary-100'}`
                      }>
                        <span className="mr-1.5">{getRoleIcon(user.role)}</span>
                        {user.role.replace('_', ' ')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(user.isActive)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary-600">
                      {format(new Date(user.createdAt || Date.now()), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => setSelectedUser(user)}
                        className="px-4 py-2 bg-secondary-100 hover:bg-primary-600 text-secondary-700 hover:text-white font-bold rounded-xl transition-all shadow-sm group-hover:bg-primary-50 group-hover:text-primary-700"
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
              onAction={(actionPayload) => handleUserAction(selectedUser._id, actionPayload)}
            />
          )}
        </AnimatePresence>
      </div>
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
       onAction({ actionType: 'status', isActive: true });
    } else if (selectedAction === 'deactivate') {
       onAction({ actionType: 'status', isActive: false });
    } else if (selectedAction === 'delete') {
       if (window.confirm("WARNING: Deleting this user will permanently remove their account and ALL associated shops, products, services, bookings, and credit accounts. This action CANNOT be undone. Are you sure you want to proceed?")) {
         onAction({ actionType: 'delete' });
       }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         exit={{ opacity: 0 }}
         className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm" 
         onClick={onClose} 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-2xl max-w-2xl w-full relative z-10 shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 border-b border-secondary-100 flex justify-between items-center bg-gradient-to-r from-secondary-50 to-white">
          <div className="flex items-center space-x-4">
             <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white shadow-md">
                <UserCircleIcon className="h-7 w-7" />
             </div>
             <div>
               <h3 className="text-xl font-extrabold text-secondary-900">
                 Manage User Profile
               </h3>
               <p className="text-sm font-bold text-secondary-500 mt-0.5">{user.fullName || user.email}</p>
             </div>
          </div>
          <button
            onClick={onClose}
            className="text-secondary-400 hover:text-red-500 bg-secondary-50 hover:bg-red-50 p-2 rounded-xl transition-all"
          >
            <XCircleIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="px-8 py-8">
          {/* User Information */}
          <div className="bg-white rounded-2xl p-4 sm:p-6 mb-5 sm:mb-8 border border-secondary-200 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary-500"></div>
            <div className="grid grid-cols-2 gap-y-6 gap-x-8">
              <div>
                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5 flex items-center"><EnvelopeIcon className="h-3.5 w-3.5 mr-1 text-primary-500"/>Email Access</p>
                <p className="text-sm font-extrabold text-secondary-900 truncate">{user.email}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5 flex items-center"><PhoneIcon className="h-3.5 w-3.5 mr-1 text-emerald-500"/>Contact Phone</p>
                <p className="text-sm font-extrabold text-secondary-900">
                  {user.phone || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5 flex items-center"><ShieldCheckIcon className="h-3.5 w-3.5 mr-1 text-primary-500"/>System Role</p>
                <p className="text-xs font-bold text-primary-700 capitalize bg-primary-50 px-2.5 py-1 rounded inline-block">{user.role.replace('_', ' ')}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Current Status</p>
                <div className="mt-1">
                   {user.isActive ? (
                      <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-emerald-100 text-emerald-800">Active Account</span>
                   ) : (
                      <span className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-red-100 text-red-800">Suspended</span>
                   )}
                </div>
              </div>
            </div>
          </div>

          {/* User's Shops Summary (If Shop Owner) */}
          {user.role === 'shop_owner' && (
            <div className="mb-5 sm:mb-8">
              <h4 className="text-sm font-extrabold text-secondary-900 mb-4 flex items-center uppercase tracking-wider">
                <BuildingStorefrontIcon className="h-5 w-5 mr-1.5 text-primary-500" />
                Owned Shops
              </h4>
              {loadingShops ? (
                <div className="space-y-3" role="status" aria-busy="true">
                  <span className="sr-only">Loading shops</span>
                  {[0, 1].map((i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-white border border-secondary-200 rounded-xl shadow-sm">
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-28" />
                      </div>
                      <Skeleton rounded="rounded-full" className="h-6 w-20" />
                    </div>
                  ))}
                </div>
              ) : userShops.length === 0 ? (
                <div className="text-sm font-bold text-secondary-500 py-6 text-center border-2 border-dashed border-secondary-200 rounded-2xl bg-secondary-50">No verified shops registered.</div>
              ) : (
                <div className="space-y-3 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {userShops.map((shop) => (
                    <div key={shop._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white border border-secondary-200 rounded-xl shadow-sm hover:border-primary-300 hover:shadow-md transition-all">
                      <div className="mb-2 sm:mb-0">
                        <p className="font-extrabold text-secondary-900 text-sm">{shop.name}</p>
                        <p className="text-xs font-semibold text-secondary-400 flex items-center mt-1">
                           <span className="capitalize">{shop.businessCategory}</span>
                           <span className="mx-2">•</span>
                           {shop.address?.city}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {shop.status === 'approved' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-emerald-100 text-emerald-800 uppercase tracking-wider">Approved</span>}
                        {shop.status === 'pending' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-amber-100 text-amber-800 uppercase tracking-wider">Pending</span>}
                        {shop.status === 'rejected' && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-red-100 text-red-800 uppercase tracking-wider">Rejected</span>}
                        {!shop.isActive && <span className="px-2.5 py-1 text-[9px] font-bold rounded-md bg-secondary-100 text-secondary-800 uppercase tracking-wider">Offline</span>}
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
              <label className="block text-sm font-extrabold text-secondary-900 mb-4 uppercase tracking-wider">
                Select Administrative Action
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {!user.isActive ? (
                  <>
                    <button
                      onClick={() => setSelectedAction('activate')}
                      className={`flex flex-col items-center justify-center p-4 sm:p-6 border-2 rounded-2xl transition-all ${
                        selectedAction === 'activate'
                          ? 'border-emerald-500 bg-emerald-50/50 shadow-md'
                          : 'border-secondary-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/20'
                      }`}
                    >
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors ${selectedAction === 'activate' ? 'bg-emerald-100 text-emerald-600' : 'bg-secondary-50 text-secondary-400'}`}>
                         <CheckCircleIcon className="h-8 w-8" />
                      </div>
                      <span className={`text-base font-extrabold ${selectedAction === 'activate' ? 'text-emerald-700' : 'text-secondary-600'}`}>Activate Account</span>
                      <p className="text-[11px] font-semibold text-secondary-500 mt-1.5 text-center px-4">Restore complete system access</p>
                    </button>
                    <button
                      onClick={() => setSelectedAction('delete')}
                      className={`flex flex-col items-center justify-center p-4 sm:p-6 border-2 rounded-2xl transition-all ${
                        selectedAction === 'delete'
                          ? 'border-red-500 bg-red-50/50 shadow-md'
                          : 'border-secondary-200 hover:border-red-300 bg-white hover:bg-red-50/20'
                      }`}
                    >
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors ${selectedAction === 'delete' ? 'bg-red-100 text-red-600' : 'bg-secondary-50 text-secondary-400'}`}>
                         <TrashIcon className="h-8 w-8" />
                      </div>
                      <span className={`text-base font-extrabold ${selectedAction === 'delete' ? 'text-red-700' : 'text-secondary-600'}`}>Delete Account</span>
                      <p className="text-[11px] font-semibold text-secondary-500 mt-1.5 text-center px-4">Permanently delete user and all associated data</p>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setSelectedAction('deactivate')}
                      className={`flex flex-col items-center justify-center p-4 sm:p-6 border-2 rounded-2xl transition-all ${
                        selectedAction === 'deactivate'
                          ? 'border-red-500 bg-red-50/50 shadow-md'
                          : 'border-secondary-200 hover:border-red-300 bg-white hover:bg-red-50/20'
                      }`}
                    >
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors ${selectedAction === 'deactivate' ? 'bg-red-100 text-red-600' : 'bg-secondary-50 text-secondary-400'}`}>
                         <NoSymbolIcon className="h-8 w-8" />
                      </div>
                      <span className={`text-base font-extrabold ${selectedAction === 'deactivate' ? 'text-red-700' : 'text-secondary-600'}`}>Suspend Account</span>
                      <p className="text-[11px] font-semibold text-secondary-500 mt-1.5 text-center px-4">Revoke all platform permissions instantly</p>
                    </button>
                    <button
                      onClick={() => setSelectedAction('delete')}
                      className={`flex flex-col items-center justify-center p-4 sm:p-6 border-2 rounded-2xl transition-all ${
                        selectedAction === 'delete'
                          ? 'border-red-500 bg-red-50/50 shadow-md'
                          : 'border-secondary-200 hover:border-red-300 bg-white hover:bg-red-50/20'
                      }`}
                    >
                      <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors ${selectedAction === 'delete' ? 'bg-red-100 text-red-600' : 'bg-secondary-50 text-secondary-400'}`}>
                         <TrashIcon className="h-8 w-8" />
                      </div>
                      <span className={`text-base font-extrabold ${selectedAction === 'delete' ? 'text-red-700' : 'text-secondary-600'}`}>Delete Account</span>
                      <p className="text-[11px] font-semibold text-secondary-500 mt-1.5 text-center px-4">Permanently delete user and all associated data</p>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-8 mt-2 border-t border-secondary-100">
              <button
                onClick={onClose}
                className="px-6 py-3 rounded-xl text-sm font-bold text-secondary-600 border border-secondary-200 hover:bg-secondary-50 hover:text-secondary-900 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={!selectedAction}
                className={`px-8 py-3 rounded-xl flex items-center justify-center text-sm font-extrabold text-white transition-all ${
                  selectedAction === 'activate'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:shadow-lg hover:shadow-emerald-500/30'
                    : selectedAction === 'deactivate' || selectedAction === 'delete'
                    ? 'bg-gradient-to-r from-red-500 to-rose-600 hover:shadow-lg hover:shadow-red-500/30'
                    : 'bg-secondary-200 cursor-not-allowed text-secondary-400 shadow-none'
                }`}
              >
                Execute {selectedAction ? selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1) : 'Action'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const UsersListSkeleton = () => (
  <SkeletonScreen label="Loading users">
    <div className="pb-8">
      <PageHeader title="Users" />
      <div className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 bg-white border border-secondary-100 p-3.5 sm:p-5 rounded-2xl shadow-sm">
              <Skeleton className="h-7 w-12" />
              <Skeleton className="h-2.5 w-20" />
            </div>
          ))}
        </div>

        <div className="bg-white shadow-sm rounded-2xl p-3.5 sm:p-5 border border-secondary-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} rounded="rounded-xl" className="h-9 w-24" />
            ))}
          </div>
          <Skeleton rounded="rounded-xl" className="h-12 w-full md:w-80" />
        </div>

        <div className="bg-white shadow-sm overflow-hidden rounded-2xl border border-secondary-100">
          <div className="hidden md:grid grid-cols-6 gap-4 bg-secondary-50/50 px-6 py-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-2.5 w-20" />)}
          </div>
          <div className="divide-y divide-secondary-100">
            {Array.from({ length: 8 }).map((_, r) => (
              <div key={r} className="grid grid-cols-2 md:grid-cols-6 items-center gap-4 px-6 py-4">
                <div className="flex items-center gap-4">
                  <Skeleton rounded="rounded-full" className="h-10 w-10 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="hidden md:block h-6 w-36" />
                <Skeleton rounded="rounded-lg" className="hidden md:block h-7 w-24" />
                <Skeleton rounded="rounded-full" className="hidden md:block h-6 w-16" />
                <Skeleton className="hidden md:block h-3.5 w-24" />
                <Skeleton rounded="rounded-xl" className="ml-auto h-9 w-20" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

export default UsersList;
