import axios from './axios';

export const authApi = {
  // Register new user
  register: async (userData) => {
    const response = await axios.post('/auth/register', userData);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await axios.post('/auth/login', credentials);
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
};