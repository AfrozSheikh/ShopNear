import axios from './axios';

export const authApi = {
  // Register new user
  register: async (userData) => {
    const response = await axios.post('/auth/register', userData, {
      skipAuthRefresh: true,
      skipErrorToast: true,
    } as any);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await axios.post('/auth/login', credentials, {
      skipAuthRefresh: true,
      skipErrorToast: true,
    } as any);
    return response.data;
  },

  // Verify email OTP
  verifyEmail: async (data) => {
    const response = await axios.post('/auth/verify-email', data);
    return response.data;
  },

  // Resend OTP
  resendOTP: async (email) => {
    const response = await axios.post('/auth/resend-otp', { email });
    return response.data;
  },

  // Refresh token
  refreshToken: async (refreshToken) => {
    const response = await axios.post('/auth/refresh-token', { refreshToken });
    return response.data;
  },

  // Logout
  logout: async () => {
    const response = await axios.post('/auth/logout');
    return response.data;
  },

  // Forgot password
  forgotPassword: async (email) => {
    const response = await axios.post('/auth/forgot-password', { email });
    return response.data;
  },

  verifyPasswordResetOTP: async (data) => {
    const response = await axios.post('/auth/verify-password-reset-otp', data);
    return response.data;
  },

  // Reset password
  resetPassword: async (data) => {
    const response = await axios.post('/auth/reset-password', data);
    return response.data;
  },

  // Change password
  changePassword: async (data) => {
    const response = await axios.post('/auth/change-password', data);
    return response.data;
  },

  // Get current user
  getMe: async () => {
    const response = await axios.get('/auth/me');
    return response.data;
  },

  // Update profile
  updateProfile: async (data) => {
    const response = await axios.patch('/auth/profile', data);
    return response.data;
  },

  // ── Address Management ──

  // Get saved addresses
  getAddresses: async () => {
    const response = await axios.get('/auth/addresses');
    return response.data;
  },

  // Add a new address
  addAddress: async (data) => {
    const response = await axios.post('/auth/addresses', data);
    return response.data;
  },

  // Update an address
  updateAddress: async (addressId, data) => {
    const response = await axios.patch(`/auth/addresses/${addressId}`, data);
    return response.data;
  },

  // Delete an address
  deleteAddress: async (addressId) => {
    const response = await axios.delete(`/auth/addresses/${addressId}`);
    return response.data;
  },

  // Favorite shops
  getFavoriteShops: async (params = {}) => {
    const response = await axios.get('/auth/favorites', { params });
    return response.data;
  },

  addFavoriteShop: async (shopId) => {
    const response = await axios.post(`/auth/favorites/${shopId}`);
    return response.data;
  },

  removeFavoriteShop: async (shopId) => {
    const response = await axios.delete(`/auth/favorites/${shopId}`);
    return response.data;
  },
};

