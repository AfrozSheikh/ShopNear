import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/@tanstack/react-query';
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
} from '@heroicons/react/24/outline';

function AdminUsers() {
  const [selectedUser, setSelectedUser] = useState(null);
  const [filter, setFilter] = useState('all');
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin':
        return <ShieldCheckIcon className="h-5 w-5 text-purple-500" />;
      case 'shop':
        return <UserGroupIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <UserCircleIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">User Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage platform users and their permissions
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'all'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All Users
          </button>
          <button
            onClick={() => setFilter('customer')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'customer'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Customers
          </button>
          <button
            onClick={() => setFilter('shop')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'shop'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Shop Owners
          </button>
          <button
            onClick={() => setFilter('admin')}
            className={`px-4 py-2 text-sm font-medium rounded-md ${
              filter === 'admin'
                ? 'bg-purple-100 text-purple-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Admins
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Joined
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Login
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data?.users?.map((user) => (
              <tr key={user._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10">
                      {user.profile?.avatar ? (
                        <img
                          className="h-10 w-10 rounded-full"
                          src={user.profile.avatar}
                          alt=""
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                          <UserCircleIcon className="h-8 w-8 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {user.profile?.firstName} {user.profile?.lastName}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {getRoleIcon(user.role)}
                    <span className="ml-2 text-sm text-gray-900 capitalize">
                      {user.role}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(user.status)}`}>
                    {user.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {format(new Date(user.createdAt), 'MMM dd, yyyy')}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {user.lastLogin ? format(new Date(user.lastLogin), 'MMM dd, yyyy') : 'Never'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    onClick={() => setSelectedUser(user)}
                    className="text-blue-600 hover:text-blue-900 mr-3"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Management Modal */}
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
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">
            Manage User: {user.profile?.firstName} {user.profile?.lastName}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-4">
          {/* User Information */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-gray-900">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Phone</p>
                <p className="text-sm font-medium text-gray-900">
                  {user.profile?.phone || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Role</p>
                <p className="text-sm font-medium text-gray-900 capitalize">{user.role}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Current Status</p>
                <span className={`mt-1 px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                  user.status === 'active' ? 'bg-green-100 text-green-800' :
                  user.status === 'suspended' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {user.status}
                </span>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <p className="text-xs text-blue-600">Orders</p>
              <p className="text-xl font-bold text-blue-700">{user.stats?.totalOrders || 0}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <p className="text-xs text-green-600">Spent</p>
              <p className="text-xl font-bold text-green-700">
                ₹{(user.stats?.totalSpent || 0).toLocaleString()}
              </p>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 text-center">
              <p className="text-xs text-purple-600">Reviews</p>
              <p className="text-xl font-bold text-purple-700">{user.stats?.totalReviews || 0}</p>
            </div>
          </div>

          {/* Action Selection */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Action
              </label>
              <div className="grid grid-cols-3 gap-3">
                {user.status !== 'active' && (
                  <button
                    onClick={() => setSelectedAction('activate')}
                    className={`p-3 border rounded-lg text-center ${
                      selectedAction === 'activate'
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-green-300'
                    }`}
                  >
                    <CheckCircleIcon className={`h-6 w-6 mx-auto mb-1 ${
                      selectedAction === 'activate' ? 'text-green-500' : 'text-gray-400'
                    }`} />
                    <span className="text-xs font-medium">Activate</span>
                  </button>
                )}
                
                {user.status !== 'suspended' && (
                  <button
                    onClick={() => setSelectedAction('suspend')}
                    className={`p-3 border rounded-lg text-center ${
                      selectedAction === 'suspend'
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 hover:border-red-300'
                    }`}
                  >
                    <NoSymbolIcon className={`h-6 w-6 mx-auto mb-1 ${
                      selectedAction === 'suspend' ? 'text-red-500' : 'text-gray-400'
                    }`} />
                    <span className="text-xs font-medium">Suspend</span>
                  </button>
                )}
                
                {user.status !== 'inactive' && (
                  <button
                    onClick={() => setSelectedAction('deactivate')}
                    className={`p-3 border rounded-lg text-center ${
                      selectedAction === 'deactivate'
                        ? 'border-orange-500 bg-orange-50'
                        : 'border-gray-200 hover:border-orange-300'
                    }`}
                  >
                    <XCircleIcon className={`h-6 w-6 mx-auto mb-1 ${
                      selectedAction === 'deactivate' ? 'text-orange-500' : 'text-gray-400'
                    }`} />
                    <span className="text-xs font-medium">Deactivate</span>
                  </button>
                )}
              </div>
            </div>

            {/* Reason Input (for suspension) */}
            {selectedAction === 'suspend' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Suspension Reason *
                </label>
                <textarea
                  rows="3"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Please provide a reason for suspending this user..."
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                  required
                />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={!selectedAction}
                className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
                  selectedAction === 'activate'
                    ? 'bg-green-600 hover:bg-green-700'
                    : selectedAction === 'suspend'
                    ? 'bg-red-600 hover:bg-red-700'
                    : selectedAction === 'deactivate'
                    ? 'bg-orange-600 hover:bg-orange-700'
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
              >
                Confirm {selectedAction}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminUsers;