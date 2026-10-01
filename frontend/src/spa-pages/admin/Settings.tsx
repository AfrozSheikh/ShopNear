// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Cog6ToothIcon,
  CurrencyRupeeIcon,
  BellIcon,
  ShieldCheckIcon,
  EnvelopeIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';

function AdminSettings() {
  const [activeTab, setActiveTab] = useState('general');
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const response = await api.get('/admin/settings');
      return response.data;
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.patch('/admin/settings', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success('Settings updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update settings');
    },
  });

  const tabs = [
    { id: 'general', name: 'General', icon: Cog6ToothIcon },
    { id: 'fees', name: 'Platform Fees', icon: CurrencyRupeeIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'email', name: 'Email Templates', icon: EnvelopeIcon },
    { id: 'seo', name: 'SEO & Meta', icon: GlobeAltIcon },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const handleGeneralSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      platformName: formData.get('platformName'),
      supportEmail: formData.get('supportEmail'),
      supportPhone: formData.get('supportPhone'),
      address: formData.get('address'),
      timezone: formData.get('timezone'),
      currency: formData.get('currency'),
    };
    updateSettingsMutation.mutate(data);
  };

  const handleFeesSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      fees: {
        platformFee: parseFloat(formData.get('platformFee')),
        commissionRate: parseFloat(formData.get('commissionRate')),
        minCommission: parseFloat(formData.get('minCommission')),
        maxCommission: parseFloat(formData.get('maxCommission')),
        gstRate: parseFloat(formData.get('gstRate')),
      },
    };
    updateSettingsMutation.mutate(data);
  };

  const handleNotificationsSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      notifications: {
        emailNotifications: formData.get('emailNotifications') === 'on',
        smsNotifications: formData.get('smsNotifications') === 'on',
        pushNotifications: formData.get('pushNotifications') === 'on',
        orderAlerts: formData.get('orderAlerts') === 'on',
        paymentAlerts: formData.get('paymentAlerts') === 'on',
        userRegistrationAlerts: formData.get('userRegistrationAlerts') === 'on',
        shopVerificationAlerts: formData.get('shopVerificationAlerts') === 'on',
      },
    };
    updateSettingsMutation.mutate(data);
  };

  const handleSecuritySubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      security: {
        twoFactorAuth: formData.get('twoFactorAuth') === 'on',
        maxLoginAttempts: parseInt(formData.get('maxLoginAttempts')),
        sessionTimeout: parseInt(formData.get('sessionTimeout')),
        passwordPolicy: {
          minLength: parseInt(formData.get('passwordMinLength')),
          requireNumbers: formData.get('requireNumbers') === 'on',
          requireSpecialChars: formData.get('requireSpecialChars') === 'on',
          requireUppercase: formData.get('requireUppercase') === 'on',
        },
      },
    };
    updateSettingsMutation.mutate(data);
  };

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      emailTemplates: {
        welcomeEmail: formData.get('welcomeEmail'),
        orderConfirmation: formData.get('orderConfirmation'),
        orderDelivered: formData.get('orderDelivered'),
        passwordReset: formData.get('passwordReset'),
        shopVerification: formData.get('shopVerification'),
      },
    };
    updateSettingsMutation.mutate(data);
  };

  const handleSeoSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      seo: {
        metaTitle: formData.get('metaTitle'),
        metaDescription: formData.get('metaDescription'),
        metaKeywords: formData.get('metaKeywords'),
        googleAnalyticsId: formData.get('googleAnalyticsId'),
        facebookPixelId: formData.get('facebookPixelId'),
        robotsTxt: formData.get('robotsTxt'),
      },
    };
    updateSettingsMutation.mutate(data);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow rounded-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-semibold text-gray-900">Platform Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure global platform settings and preferences
          </p>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px px-6 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`mr-8 py-4 px-1 border-b-2 font-medium text-sm flex items-center whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5 mr-2" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Panels */}
        <div className="px-6 py-6">
          {/* General Settings */}
          {activeTab === 'general' && (
            <form onSubmit={handleGeneralSubmit} className="space-y-4 sm:space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Platform Name
                </label>
                <input
                  type="text"
                  name="platformName"
                  defaultValue={settings?.platformName}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Support Email
                  </label>
                  <input
                    type="email"
                    name="supportEmail"
                    defaultValue={settings?.supportEmail}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Support Phone
                  </label>
                  <input
                    type="tel"
                    name="supportPhone"
                    defaultValue={settings?.supportPhone}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Address
                </label>
                <textarea
                  name="address"
                  rows="3"
                  defaultValue={settings?.address}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Timezone
                  </label>
                  <select
                    name="timezone"
                    defaultValue={settings?.timezone}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  >
                    <option value="UTC">UTC</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                    <option value="America/New_York">America/New_York (EST)</option>
                    <option value="Europe/London">Europe/London (GMT)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Currency
                  </label>
                  <select
                    name="currency"
                    defaultValue={settings?.currency}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* Platform Fees */}
          {activeTab === 'fees' && (
            <form onSubmit={handleFeesSubmit} className="space-y-4 sm:space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Platform Fee (₹)
                </label>
                <input
                  type="number"
                  name="platformFee"
                  min="0"
                  step="0.01"
                  defaultValue={settings?.fees?.platformFee}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">Fixed fee charged per order</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Commission Rate (%)
                </label>
                <input
                  type="number"
                  name="commissionRate"
                  min="0"
                  max="100"
                  step="0.1"
                  defaultValue={settings?.fees?.commissionRate}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">Percentage commission on order value</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Min Commission (₹)
                  </label>
                  <input
                    type="number"
                    name="minCommission"
                    min="0"
                    step="0.01"
                    defaultValue={settings?.fees?.minCommission}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Max Commission (₹)
                  </label>
                  <input
                    type="number"
                    name="maxCommission"
                    min="0"
                    step="0.01"
                    defaultValue={settings?.fees?.maxCommission}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  GST Rate (%)
                </label>
                <input
                  type="number"
                  name="gstRate"
                  min="0"
                  max="100"
                  step="0.1"
                  defaultValue={settings?.fees?.gstRate}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Update Fees'}
                </button>
              </div>
            </form>
          )}

          {/* Notifications Settings */}
          {activeTab === 'notifications' && (
            <form onSubmit={handleNotificationsSubmit} className="space-y-4 sm:space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-700">Notification Channels</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="emailNotifications"
                      defaultChecked={settings?.notifications?.emailNotifications}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Email Notifications</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="smsNotifications"
                      defaultChecked={settings?.notifications?.smsNotifications}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">SMS Notifications</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="pushNotifications"
                      defaultChecked={settings?.notifications?.pushNotifications}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Push Notifications</span>
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-700">Alert Types</h3>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="orderAlerts"
                      defaultChecked={settings?.notifications?.orderAlerts}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Order Alerts</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="paymentAlerts"
                      defaultChecked={settings?.notifications?.paymentAlerts}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Payment Alerts</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="userRegistrationAlerts"
                      defaultChecked={settings?.notifications?.userRegistrationAlerts}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">User Registration</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="shopVerificationAlerts"
                      defaultChecked={settings?.notifications?.shopVerificationAlerts}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Shop Verification</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Update Settings'}
                </button>
              </div>
            </form>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <form onSubmit={handleSecuritySubmit} className="space-y-4 sm:space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="twoFactorAuth"
                      defaultChecked={settings?.security?.twoFactorAuth}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">Enable Two-Factor Authentication</span>
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Max Login Attempts
                  </label>
                  <input
                    type="number"
                    name="maxLoginAttempts"
                    min="1"
                    max="10"
                    defaultValue={settings?.security?.maxLoginAttempts}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Session Timeout (minutes)
                  </label>
                  <input
                    type="number"
                    name="sessionTimeout"
                    min="5"
                    max="1440"
                    defaultValue={settings?.security?.sessionTimeout}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                  />
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-700">Password Policy</h3>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Minimum Length
                    </label>
                    <input
                      type="number"
                      name="passwordMinLength"
                      min="6"
                      max="20"
                      defaultValue={settings?.security?.passwordPolicy?.minLength}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="requireNumbers"
                        defaultChecked={settings?.security?.passwordPolicy?.requireNumbers}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Require Numbers</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="requireSpecialChars"
                        defaultChecked={settings?.security?.passwordPolicy?.requireSpecialChars}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Require Special Characters</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        name="requireUppercase"
                        defaultChecked={settings?.security?.passwordPolicy?.requireUppercase}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Require Uppercase Letters</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Update Security'}
                </button>
              </div>
            </form>
          )}

          {/* Email Templates */}
          {activeTab === 'email' && (
            <form onSubmit={handleEmailSubmit} className="space-y-4 sm:space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Welcome Email Template
                </label>
                <textarea
                  name="welcomeEmail"
                  rows="4"
                  defaultValue={settings?.emailTemplates?.welcomeEmail}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Order Confirmation Template
                </label>
                <textarea
                  name="orderConfirmation"
                  rows="4"
                  defaultValue={settings?.emailTemplates?.orderConfirmation}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Order Delivered Template
                </label>
                <textarea
                  name="orderDelivered"
                  rows="4"
                  defaultValue={settings?.emailTemplates?.orderDelivered}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Password Reset Template
                </label>
                <textarea
                  name="passwordReset"
                  rows="4"
                  defaultValue={settings?.emailTemplates?.passwordReset}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Shop Verification Template
                </label>
                <textarea
                  name="shopVerification"
                  rows="4"
                  defaultValue={settings?.emailTemplates?.shopVerification}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Update Templates'}
                </button>
              </div>
            </form>
          )}

          {/* SEO Settings */}
          {activeTab === 'seo' && (
            <form onSubmit={handleSeoSubmit} className="space-y-4 sm:space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Meta Title
                </label>
                <input
                  type="text"
                  name="metaTitle"
                  defaultValue={settings?.seo?.metaTitle}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Meta Description
                </label>
                <textarea
                  name="metaDescription"
                  rows="3"
                  defaultValue={settings?.seo?.metaDescription}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Meta Keywords
                </label>
                <input
                  type="text"
                  name="metaKeywords"
                  defaultValue={settings?.seo?.metaKeywords}
                  placeholder="keyword1, keyword2, keyword3"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Google Analytics ID
                </label>
                <input
                  type="text"
                  name="googleAnalyticsId"
                  defaultValue={settings?.seo?.googleAnalyticsId}
                  placeholder="UA-XXXXX-Y"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Facebook Pixel ID
                </label>
                <input
                  type="text"
                  name="facebookPixelId"
                  defaultValue={settings?.seo?.facebookPixelId}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  robots.txt Content
                </label>
                <textarea
                  name="robotsTxt"
                  rows="4"
                  defaultValue={settings?.seo?.robotsTxt}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateSettingsMutation.isPending}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {updateSettingsMutation.isPending ? 'Saving...' : 'Update SEO'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminSettings;

