import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';
import toast from 'react-hot-toast';
import LocationPickerModal from '../components/location/LocationPickerModal';
import {
  UserCircleIcon,
  EnvelopeIcon,
  PhoneIcon,
  MapPinIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  CheckBadgeIcon,
  HomeIcon,
  BriefcaseIcon,
  XMarkIcon,
  CalendarDaysIcon,
  ShieldCheckIcon,
  SparklesIcon,
  BuildingStorefrontIcon,
  CubeIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';

function Profile() {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
  });

  const [addresses, setAddresses] = useState([]);
  const [addressLoading, setAddressLoading] = useState(true);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [pinPickerOpen, setPinPickerOpen] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    street: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    location: null,
    isDefault: false,
  });

  useEffect(() => { fetchAddresses(); }, []);

  const fetchAddresses = async () => {
    try {
      setAddressLoading(true);
      const response = await authApi.getAddresses();
      setAddresses(response.data.addresses || []);
    } catch (error) {
      console.error('Failed to fetch addresses:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await updateProfile(profileForm);
      setIsEditing(false);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally { setIsLoading(false); }
  };

  const openAddressModal = (address = null) => {
    if (address) {
      setEditingAddress(address);
      setAddressForm({
        label: address.label || 'Home',
        street: address.street || '',
        area: address.area || '',
        city: address.city || '',
        state: address.state || '',
        pincode: address.pincode || '',
        location: address.location?.lat != null && address.location?.lng != null ? { lat: address.location.lat, lng: address.location.lng } : null,
        isDefault: address.isDefault || false,
      });
    } else {
      setEditingAddress(null);
      setAddressForm({ label: 'Home', street: '', area: '', city: '', state: '', pincode: '', location: null, isDefault: addresses.length === 0 });
    }
    setShowAddressModal(true);
  };

  // A map pin for the address: makes delivery-radius and delivery-charge checks
  // exact, and fills the fields the customer has not typed yet.
  const handleAddressPinned = ({ lat, lng, address, details }) => {
    setAddressForm((current) => ({
      ...current,
      location: { lat, lng, address },
      street: current.street || details?.street || '',
      area: current.area || details?.area || '',
      city: details?.city || current.city,
      state: details?.state || current.state,
      pincode: details?.pincode || current.pincode,
    }));
  };

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingAddress) {
        const response = await authApi.updateAddress(editingAddress._id, addressForm);
        setAddresses(response.data.addresses);
        toast.success('Address updated successfully');
      } else {
        const response = await authApi.addAddress(addressForm);
        setAddresses(response.data.addresses);
        toast.success('Address added successfully');
      }
      setShowAddressModal(false);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to save address');
    } finally { setIsLoading(false); }
  };

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      const response = await authApi.deleteAddress(addressId);
      setAddresses(response.data.addresses);
      toast.success('Address deleted successfully');
    } catch (error) { toast.error('Failed to delete address'); }
  };

  const handleSetDefault = async (addressId) => {
    try {
      const response = await authApi.updateAddress(addressId, { isDefault: true });
      setAddresses(response.data.addresses);
      toast.success('Default address updated');
    } catch (error) { toast.error('Failed to update default address'); }
  };

  const getLabelIcon = (label) => {
    switch (label) {
      case 'Work': return <BriefcaseIcon className="h-5 w-5" />;
      case 'Home': default: return <HomeIcon className="h-5 w-5" />;
    }
  };

  const inputClass = "w-full px-4 py-3 border-2 border-secondary-200 rounded-xl bg-secondary-50/50 text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 focus:border-primary-500 focus:bg-white hover:border-secondary-300";

  return (
    <div className="min-h-screen bg-secondary-50">

      <div className="hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-[10%] w-60 h-60 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-5 right-[15%] w-80 h-80 bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-10 sm:pb-24 relative z-10">
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white"
          >
            Welcome back, {user?.fullName?.split(' ')[0] || 'there'}!
          </motion.h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-20 space-y-4 sm:space-y-6 pb-12">

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
        >
          <div className="px-8 py-7">
            <div className="flex items-center space-x-5 mb-5 sm:mb-8">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-extrabold shadow-xl shadow-primary-500/30 flex-shrink-0 ring-4 ring-white">
                {user?.fullName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-secondary-900">{user?.fullName}</h2>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-primary-100 text-primary-700 uppercase tracking-wider">
                    <ShieldCheckIcon className="h-3 w-3 mr-1" />
                    {user?.role?.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-secondary-400 flex items-center">
                    <CalendarDaysIcon className="h-3 w-3 mr-1" />
                    Joined {new Date(user?.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>

            {!isEditing ? (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-xs font-bold text-secondary-400 uppercase tracking-wider">Contact Information</h3>
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center px-4 py-2 bg-secondary-50 hover:bg-secondary-100 border border-secondary-200 text-secondary-700 text-sm font-semibold rounded-xl transition-colors"
                  >
                    <PencilIcon className="h-4 w-4 mr-1.5" /> Edit Profile
                  </motion.button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-3 p-4 rounded-xl bg-secondary-50/70 border border-secondary-100 group hover:border-primary-200 hover:bg-primary-50/30 transition-all duration-200">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 shadow-md group-hover:scale-110 transition-transform">
                      <EnvelopeIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">Email</p>
                      <p className="text-sm font-medium text-secondary-900">{user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 p-4 rounded-xl bg-secondary-50/70 border border-secondary-100 group hover:border-emerald-200 hover:bg-emerald-50/30 transition-all duration-200">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md group-hover:scale-110 transition-transform">
                      <PhoneIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-wider">Phone</p>
                      <p className="text-sm font-medium text-secondary-900">{user?.phone || 'Not provided'}</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Full Name</label>
                  <input type="text" value={profileForm.fullName}
                    onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    required className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Phone Number</label>
                  <input type="tel" value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className={inputClass} />
                </div>
                <div className="flex justify-end space-x-3 pt-4 border-t border-secondary-100">
                  <button type="button" onClick={() => setIsEditing(false)} className="px-5 py-2.5 border-2 border-secondary-200 rounded-xl text-sm font-semibold text-secondary-700 hover:bg-secondary-50 transition-colors">Cancel</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={isLoading}
                    className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-primary-500/30 disabled:opacity-60 transition-all">
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </motion.button>
                </div>
              </form>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="grid grid-cols-2 gap-4"
        >
          {[
            { icon: CubeIcon, title: 'My Orders', desc: 'Track your orders', href: '/orders', gradient: 'from-primary-500 to-primary-600' },
            { icon: BuildingStorefrontIcon, title: 'Explore Shops', desc: 'Discover nearby stores', href: '/search?type=shops', gradient: 'from-emerald-500 to-teal-600' },
          ].map((link, i) => (
            <motion.a key={i} href={link.href} whileHover={{ y: -4 }}
              className="bg-white rounded-2xl p-3.5 sm:p-5 border border-secondary-100 shadow-sm hover:shadow-lg transition-all duration-300 group flex items-center space-x-4"
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${link.gradient} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform flex-shrink-0`}>
                <link.icon className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-secondary-900 text-sm group-hover:text-primary-600 transition-colors">{link.title}</h3>
                <p className="text-xs text-secondary-400 truncate">{link.desc}</p>
              </div>
              <ArrowRightIcon className="h-4 w-4 text-secondary-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
            </motion.a>
          ))}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
        >
          <div className="px-8 py-5 border-b border-secondary-100 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-extrabold text-secondary-900 flex items-center">
                <MapPinIcon className="h-5 w-5 mr-2 text-primary-600" />
                Saved Addresses
              </h2>
              <p className="text-xs text-secondary-400 mt-0.5">Manage your delivery addresses (max 5)</p>
            </div>
            {addresses.length < 5 && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => openAddressModal()}
                className="inline-flex items-center px-4 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-primary-500/30 transition-all">
                <PlusIcon className="h-4 w-4 mr-1.5" /> Add Address
              </motion.button>
            )}
          </div>

          <div className="px-8 py-6">
            {addressLoading ? (
              <div className="space-y-4">{[1, 2].map((i) => (
                <div key={i} className="animate-pulse rounded-2xl border border-secondary-100 overflow-hidden">
                  <div className="h-24 bg-gradient-to-r from-secondary-100 via-secondary-200 to-secondary-100 bg-[length:200%_100%]" style={{ animation: 'shimmer 1.5s infinite' }} />
                </div>
              ))}</div>
            ) : addresses.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary-100 to-secondary-200 flex items-center justify-center mx-auto mb-4">
                  <MapPinIcon className="h-8 w-8 text-secondary-300" />
                </div>
                <p className="text-secondary-500 font-medium mb-1">No saved addresses yet</p>
                <p className="text-xs text-secondary-400 mb-5">Add an address for faster checkout</p>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => openAddressModal()}
                  className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-primary-500/30 transition-all">
                  <PlusIcon className="h-4 w-4 mr-1.5" /> Add Your First Address
                </motion.button>
              </div>
            ) : (
              <div className="space-y-3">
                {addresses.map((address, i) => (
                  <motion.div
                    key={address._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -2 }}
                    className={`border-2 rounded-2xl p-3.5 sm:p-5 transition-all duration-200 ${
                      address.isDefault ? 'border-primary-400 bg-primary-50/50 shadow-sm' : 'border-secondary-200 hover:border-secondary-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <div className={`p-2.5 rounded-xl ${address.isDefault ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-md' : 'bg-secondary-100 text-secondary-500'}`}>
                          {getLabelIcon(address.label)}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-bold text-secondary-900">{address.label}</span>
                            {address.isDefault && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-100 text-primary-700 uppercase tracking-wider">
                                <CheckBadgeIcon className="h-3 w-3 mr-0.5" /> Default
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-secondary-700">{address.street}</p>
                          <p className="text-sm text-secondary-500">{address.city}, {address.state} - {address.pincode}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5">
                        {!address.isDefault && (
                          <button onClick={() => handleSetDefault(address._id)} className="text-xs px-3 py-1.5 border border-primary-200 text-primary-600 rounded-lg hover:bg-primary-50 font-semibold transition-colors">
                            Set Default
                          </button>
                        )}
                        <button onClick={() => openAddressModal(address)} className="p-2 text-secondary-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors" title="Edit">
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleDeleteAddress(address._id)} className="p-2 text-secondary-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors" title="Delete">
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showAddressModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white rounded-2xl max-w-md w-full p-3.5 sm:p-5 sm:p-8 relative shadow-2xl">
              <button onClick={() => setShowAddressModal(false)} className="absolute top-4 right-4 p-1.5 text-secondary-400 hover:text-secondary-600 hover:bg-secondary-100 rounded-lg transition-colors">
                <XMarkIcon className="h-5 w-5" />
              </button>

              <h3 className="text-xl font-extrabold text-secondary-900 mb-6">
                {editingAddress ? 'Edit Address' : 'Add New Address'}
              </h3>

              <form onSubmit={handleAddressSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Address Type</label>
                  <div className="flex space-x-2">
                    {['Home', 'Work', 'Other'].map((label) => (
                      <button key={label} type="button" onClick={() => setAddressForm({ ...addressForm, label })}
                        className={`px-4 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                          addressForm.label === label ? 'bg-gradient-to-r from-primary-600 to-primary-600 text-white border-transparent shadow-lg shadow-primary-500/30' : 'bg-white text-secondary-600 border-secondary-200 hover:border-secondary-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-secondary-200 bg-secondary-50 p-3">
                  <MapPinIcon className={`h-5 w-5 mt-0.5 shrink-0 ${addressForm.location ? 'text-primary-600' : 'text-secondary-400'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-secondary-800">Map pin</p>
                    <p className="text-xs text-secondary-500 line-clamp-2">
                      {addressForm.location
                        ? addressForm.location.address || 'Pinned on the map'
                        : 'Pin this address on the map for accurate delivery distance and charges.'}
                    </p>
                  </div>
                  <button type="button" onClick={() => setPinPickerOpen(true)} className="shrink-0 text-sm font-semibold text-primary-600 hover:text-primary-700">
                    {addressForm.location ? 'Change' : 'Set pin'}
                  </button>
                </div>
                <LocationPickerModal
                  open={pinPickerOpen}
                  onClose={() => setPinPickerOpen(false)}
                  onSelect={handleAddressPinned}
                  initialPlace={addressForm.location}
                  title="Pin This Address"
                />

                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Street Address</label>
                  <input type="text" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} required placeholder="House No., Building, Street, Area" className={inputClass} />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Area / Locality <span className="font-normal text-secondary-400">(optional)</span></label>
                  <input type="text" value={addressForm.area} onChange={(e) => setAddressForm({ ...addressForm, area: e.target.value })} placeholder="Area, locality or landmark" className={inputClass} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-secondary-700 mb-2">City</label>
                    <input type="text" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} required placeholder="City" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-secondary-700 mb-2">State</label>
                    <input type="text" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} required placeholder="State" className={inputClass} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Pincode</label>
                  <input type="text" value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} required pattern="[0-9]{6}" placeholder="6-digit pincode" className={inputClass} />
                </div>

                <label className="flex items-center space-x-2.5 p-3 rounded-xl bg-secondary-50 border border-secondary-100">
                  <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-secondary-300 rounded" />
                  <span className="text-sm font-medium text-secondary-700">Set as default address</span>
                </label>

                <div className="flex justify-end space-x-3 pt-4 border-t border-secondary-100">
                  <button type="button" onClick={() => setShowAddressModal(false)} className="px-5 py-2.5 border-2 border-secondary-200 rounded-xl text-sm font-semibold text-secondary-700 hover:bg-secondary-50 transition-colors">Cancel</button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={isLoading}
                    className="px-5 py-2.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-primary-500/30 disabled:opacity-60 transition-all">
                    {isLoading ? 'Saving...' : editingAddress ? 'Update Address' : 'Add Address'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Profile;