// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  UserCircleIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  NoSymbolIcon,
  CheckCircleIcon,
  XCircleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';

function AdminUsers() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', filter],
    queryFn: async () => {
      const response = await api.get(`/admin/users?role=${filter}`);
      return response.data;
    },
  });

  const updateUserStatusMutation = useMutation({
    mutationFn: async ({ userId, action, reason }) => {
      const response = await api.post(`/admin/users/${userId}/manage`, { action, reason });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User status updated');
      setSelectedUser(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update user');
    },
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Active</span>;
      case 'inactive':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-secondary-100 text-secondary-700 border border-secondary-200">Inactive</span>;
      case 'suspended':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-700 border border-red-200">Suspended</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-secondary-100 text-secondary-700 border border-secondary-200">{status}</span>;
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin':
        return <ShieldCheckIcon className="h-5 w-5 text-primary-500" />;
      case 'shop':
        return <BuildingStorefrontIcon className="h-5 w-5 text-primary-500" />;
      default:
        return <UserCircleIcon className="h-5 w-5 text-secondary-500" />;
    }
  };

  const filteredUsers = data?.users?.filter(user => {
    const searchString = `${user.profile?.firstName} ${user.profile?.lastName} ${user.email}`.toLowerCase();
    return searchString.includes(searchQuery.toLowerCase());
  });

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
          <div className="h-12 bg-secondary-200 rounded-xl"></div>
          <div className="h-96 bg-secondary-200 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const BuildingStorefrontIcon = UserGroupIcon; // Fallback mapping if used

  return (
    <div className="space-y-4 sm:space-y-6 pb-10">
      <motion.div
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-secondary-900 mb-2">User Management</h1>
        <p className="text-secondary-500 text-sm">
          View, filter, and manage permissions for all users on the platform.
        </p>
      </motion.div>

      {/* Filters and Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/80 backdrop-blur-xl shadow-sm rounded-2xl p-4 border border-secondary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex flex-wrap gap-2">
          {['all', 'customer', 'shop', 'admin'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                filter === f
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-secondary-50 text-secondary-600 hover:bg-secondary-100'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} {f !== 'all' && 's'}
              {f === 'all' && ' Users'}
            </button>
          ))}
        </div>
        
        <div className="relative">
           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
             <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
           </div>
           <input
             type="text"
             placeholder="Search users..."
             value={searchQuery}
             onChange={(e) => setSearchQuery(e.target.value)}
             className="block w-full pl-10 pr-3 py-2 border border-secondary-200 rounded-lg leading-5 bg-white placeholder-secondary-400 focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm transition-shadow"
           />
        </div>
      </motion.div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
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
                  Role
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Last Login
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-secondary-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-secondary-100">
              {filteredUsers?.length === 0 ? (
                 <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-secondary-500 text-sm">
                       No users found matching your criteria.
                    </td>
                 </tr>
              ) : filteredUsers?.map((user) => (
                <tr key={user._id} className="hover:bg-primary-50/50 transition-colors">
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
                          <div className="h-10 w-10 rounded-full bg-primary-50 flex items-center justify-center border border-primary-100">
                            <span className="text-primary-600 font-semibold text-sm">
                               {user.profile?.firstName?.charAt(0) || user.email.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-semibold text-secondary-900">
                          {user.profile?.firstName} {user.profile?.lastName}
                        </div>
                        <div className="text-sm text-secondary-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      {getRoleIcon(user.role)}
                      <span className="ml-2 text-sm font-medium text-secondary-700 capitalize">
                        {user.role}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(user.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500">
                    {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-500">
                    {user.lastLogin ? format(new Date(user.lastLogin), 'MMM dd, yyyy') : 'Never'}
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
            onAction={(action, reason) => 
              updateUserStatusMutation.mutate({ 
                userId: selectedUser._id, 
                action, 
                reason 
              })
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// User Management Modal
function UserManagementModal({ user, onClose, onAction }) {
  const [reason, setReason] = useState('');
  const [selectedAction, setSelectedAction] = useState('');

  const handleAction = () => {
    if (selectedAction === 'suspend' && !reason) {
      toast.error('Please provide a reason for suspension');
      return;
    }
    onAction(selectedAction, reason);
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
            <h3 className="text-lg font-bold text-secondary-900">
              Manage User Profile
            </h3>
            <p className="text-xs text-secondary-500 mt-1">{user.profile?.firstName} {user.profile?.lastName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-secondary-400 hover:text-secondary-600 transition-colors p-1"
          >
            <NoSymbolIcon className="h-6 w-6" /> {/* Temporary close icon */}
          </button>
        </div>

        <div className="px-6 py-6">
          {/* User Information */}
          <div className="bg-secondary-50 rounded-xl p-3.5 sm:p-5 mb-6 border border-secondary-100">
            <div className="grid grid-cols-2 gap-y-4 gap-x-6">
              <div>
                <p className="text-xs font-medium text-secondary-500 uppercase tracking-wider mb-1">Email Access</p>
                <p className="text-sm font-semibold text-secondary-900">{user.email}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500 uppercase tracking-wider mb-1">Contact Phone</p>
                <p className="text-sm font-semibold text-secondary-900">
                  {user.profile?.phone || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500 uppercase tracking-wider mb-1">System Role</p>
                <p className="text-sm font-semibold text-secondary-900 capitalize">{user.role}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-secondary-500 uppercase tracking-wider mb-1">Current Status</p>
                <div className="mt-1">
                   <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                     user.status === 'active' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                     user.status === 'suspended' ? 'bg-red-100 text-red-700 border border-red-200' :
                     'bg-secondary-100 text-secondary-800 border border-secondary-200'
                   }`}>
                     {user.status}
                   </span>
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-primary-50/50 rounded-xl p-4 text-center border border-primary-100">
              <p className="text-xs font-semibold text-primary-600 mb-1">Total Orders</p>
              <p className="text-2xl font-bold text-primary-700">{user.stats?.totalOrders || 0}</p>
            </div>
            <div className="bg-emerald-50/50 rounded-xl p-4 text-center border border-emerald-100">
              <p className="text-xs font-semibold text-emerald-600 mb-1">Total Spent</p>
              <p className="text-2xl font-bold text-emerald-700">
                ₹{(user.stats?.totalSpent || 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-primary-50/50 rounded-xl p-4 text-center border border-primary-100">
              <p className="text-xs font-semibold text-primary-600 mb-1">Reviews Given</p>
              <p className="text-2xl font-bold text-primary-700">{user.stats?.totalReviews || 0}</p>
            </div>
          </div>

          {/* Action Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-secondary-900 mb-3">
                Select Administrative Action
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {user.status !== 'active' && (
                  <button
                    onClick={() => setSelectedAction('activate')}
                    className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all ${
                      selectedAction === 'activate'
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
                        : 'border-secondary-200 hover:border-emerald-300 bg-white hover:bg-emerald-50/30'
                    }`}
                  >
                    <CheckCircleIcon className={`h-8 w-8 mb-2 ${
                      selectedAction === 'activate' ? 'text-emerald-500' : 'text-secondary-400'
                    }`} />
                    <span className={`text-sm font-semibold ${selectedAction === 'activate' ? 'text-emerald-700' : 'text-secondary-600'}`}>Activate Account</span>
                  </button>
                )}
                
                {user.status !== 'suspended' && (
                  <button
                    onClick={() => setSelectedAction('suspend')}
                    className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all ${
                      selectedAction === 'suspend'
                        ? 'border-red-500 bg-red-50 ring-1 ring-red-500'
                        : 'border-secondary-200 hover:border-red-300 bg-white hover:bg-red-50/30'
                    }`}
                  >
                    <NoSymbolIcon className={`h-8 w-8 mb-2 ${
                      selectedAction === 'suspend' ? 'text-red-500' : 'text-secondary-400'
                    }`} />
                    <span className={`text-sm font-semibold ${selectedAction === 'suspend' ? 'text-red-700' : 'text-secondary-600'}`}>Suspend Account</span>
                  </button>
                )}
                
                {user.status !== 'inactive' && (
                  <button
                    onClick={() => setSelectedAction('deactivate')}
                    className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all flex-1 ${
                      selectedAction === 'deactivate'
                        ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500'
                        : 'border-secondary-200 hover:border-amber-300 bg-white hover:bg-amber-50/30'
                    }`}
                  >
                    <XCircleIcon className={`h-8 w-8 mb-2 ${
                      selectedAction === 'deactivate' ? 'text-amber-500' : 'text-secondary-400'
                    }`} />
                    <span className={`text-sm font-semibold ${selectedAction === 'deactivate' ? 'text-amber-700' : 'text-secondary-600'}`}>Deactivate Account</span>
                  </button>
                )}
              </div>
            </div>

            {/* Reason Input (for suspension) */}
            <AnimatePresence>
               {selectedAction === 'suspend' && (
                 <motion.div
                   initial={{ opacity: 0, height: 0 }}
                   animate={{ opacity: 1, height: 'auto' }}
                   exit={{ opacity: 0, height: 0 }}
                   className="overflow-hidden"
                 >
                   <label className="block text-sm font-semibold text-secondary-900 mb-2 mt-2">
                     Suspension Reason <span className="text-red-500">*</span>
                   </label>
                   <textarea
                     rows="3"
                     value={reason}
                     onChange={(e) => setReason(e.target.value)}
                     placeholder="Please provide a detailed reason for suspending this user..."
                     className="block w-full rounded-xl border border-secondary-200 shadow-sm focus:border-red-500 focus:ring-1 focus:ring-red-500 sm:text-sm p-3 transition-shadow"
                     required
                   />
                 </motion.div>
               )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-6 mt-6 border-t border-secondary-100">
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg text-sm font-semibold text-secondary-700 hover:bg-secondary-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={!selectedAction}
                className={`px-5 py-2.5 rounded-lg shadow-sm text-sm font-semibold text-white transition-all ${
                  selectedAction === 'activate'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : selectedAction === 'suspend'
                    ? 'bg-red-600 hover:bg-red-700'
                    : selectedAction === 'deactivate'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-secondary-300 cursor-not-allowed text-secondary-500 shadow-none'
                }`}
              >
                Confirm {selectedAction ? selectedAction.charAt(0).toUpperCase() + selectedAction.slice(1) : 'Action'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default AdminUsers;

