import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import {
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  CreditCardIcon,
  PencilIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState(user?.phone || '');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
    },
  });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      await updateProfile({
        ...data,
        phone,
      });
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    {
      label: 'Total Orders',
      value: '24',
      icon: ShoppingBagIcon,
      color: 'bg-blue-500',
      link: '/orders',
    },
    {
      label: 'Favorite Shops',
      value: '12',
      icon: BuildingStorefrontIcon,
      color: 'bg-green-500',
      link: '#',
    },
    {
      label: 'Saved Cards',
      value: '3',
      icon: CreditCardIcon,
      color: 'bg-purple-500',
      link: '#',
    },
  ];

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">My Profile</h1>
            <p className="text-secondary-600">
              Manage your personal information and preferences
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Left Column - Profile Info */}
            <div className="md:col-span-2">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="card p-6"
              >
                <div className="flex justify-between items-start mb-6">
                  <h2 className="text-xl font-semibold">Personal Information</h2>
                  {!isEditing ? (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center space-x-2 text-primary-600 hover:text-primary-700"
                    >
                      <PencilIcon className="h-4 w-4" />
                      <span className="text-sm">Edit</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsEditing(false)}
                      className="text-sm text-secondary-600 hover:text-secondary-700"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {!isEditing ? (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <UserCircleIcon className="h-5 w-5 text-secondary-400" />
                      <div>
                        <p className="text-sm text-secondary-600">Full Name</p>
                        <p className="font-medium">{user?.fullName}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <EnvelopeIcon className="h-5 w-5 text-secondary-400" />
                      <div>
                        <p className="text-sm text-secondary-600">Email Address</p>
                        <div className="flex items-center space-x-2">
                          <p className="font-medium">{user?.email}</p>
                          {user?.isEmailVerified && (
                            <span className="inline-flex items-center text-xs text-green-600">
                              <CheckCircleIcon className="h-4 w-4 mr-1" />
                              Verified
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <PhoneIcon className="h-5 w-5 text-secondary-400" />
                      <div>
                        <p className="text-sm text-secondary-600">Phone Number</p>
                        <p className="font-medium">{user?.phone}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <BuildingStorefrontIcon className="h-5 w-5 text-secondary-400" />
                      <div>
                        <p className="text-sm text-secondary-600">Account Type</p>
                        <p className="font-medium capitalize">{user?.role?.replace('_', ' ')}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        {...register('fullName', {
                          required: 'Full name is required',
                        })}
                        className={`input-field ${errors.fullName ? 'border-red-500' : ''}`}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-sm text-red-600">{errors.fullName.message}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        {...register('email')}
                        disabled
                        className="input-field bg-secondary-100 cursor-not-allowed"
                      />
                      <p className="mt-1 text-xs text-secondary-500">
                        Email cannot be changed
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-secondary-700 mb-2">
                        Phone Number *
                      </label>
                      <PhoneInput
                        country={'in'}
                        value={phone}
                        onChange={setPhone}
                        inputProps={{
                          required: true,
                        }}
                        containerClass="w-full"
                        inputClass="!w-full !h-12 !pl-12 !border-secondary-300 !rounded-lg focus:!border-primary-500 focus:!ring-1 focus:!ring-primary-500"
                        buttonClass="!border-secondary-300 !rounded-l-lg"
                        dropdownClass="!rounded-lg"
                      />
                    </div>

                    <div className="flex space-x-3 pt-4">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 btn-primary"
                      >
                        {loading ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="flex-1 btn-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>

              {/* Account Settings */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="card p-6 mt-6"
              >
                <h2 className="text-xl font-semibold mb-4">Account Settings</h2>
                <div className="space-y-3">
                  <Link
                    to="/change-password"
                    className="block w-full text-left px-4 py-3 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors"
                  >
                    <p className="font-medium">Change Password</p>
                    <p className="text-sm text-secondary-500">
                      Update your password to keep your account secure
                    </p>
                  </Link>

                  <button
                    className="block w-full text-left px-4 py-3 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors"
                    onClick={() => toast.success('Notifications settings coming soon!')}
                  >
                    <p className="font-medium">Notification Preferences</p>
                    <p className="text-sm text-secondary-500">
                      Manage email and push notifications
                    </p>
                  </button>

                  <button
                    className="block w-full text-left px-4 py-3 bg-secondary-50 rounded-lg hover:bg-secondary-100 transition-colors"
                    onClick={() => toast.success('Privacy settings coming soon!')}
                  >
                    <p className="font-medium">Privacy & Security</p>
                    <p className="text-sm text-secondary-500">
                      Manage your privacy preferences
                    </p>
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Right Column - Stats & Quick Actions */}
            <div className="md:col-span-1">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="space-y-6"
              >
                {/* Stats Cards */}
                {stats.map((stat, index) => (
                  <Link
                    key={index}
                    to={stat.link}
                    className="block card p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`${stat.color} p-3 rounded-lg`}>
                        <stat.icon className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stat.value}</p>
                        <p className="text-sm text-secondary-600">{stat.label}</p>
                      </div>
                    </div>
                  </Link>
                ))}

                {/* Account Created */}
                <div className="card p-4 bg-primary-50 border-primary-100">
                  <p className="text-sm text-primary-600 mb-1">Member Since</p>
                  <p className="font-semibold text-primary-800">
                    {new Date(user?.createdAt).toLocaleDateString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>

                {/* Quick Actions */}
                <div className="card p-4">
                  <h3 className="font-semibold mb-3">Quick Actions</h3>
                  <div className="space-y-2">
                    <Link
                      to="/orders"
                      className="block text-sm text-secondary-600 hover:text-primary-600"
                    >
                      View Order History →
                    </Link>
                    <Link
                      to="/wishlist"
                      className="block text-sm text-secondary-600 hover:text-primary-600"
                    >
                      My Wishlist →
                    </Link>
                    <Link
                      to="/addresses"
                      className="block text-sm text-secondary-600 hover:text-primary-600"
                    >
                      Saved Addresses →
                    </Link>
                    {user?.role === 'shop_owner' && (
                      <Link
                        to="/my-shops"
                        className="block text-sm text-secondary-600 hover:text-primary-600"
                      >
                        Manage My Shops →
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;