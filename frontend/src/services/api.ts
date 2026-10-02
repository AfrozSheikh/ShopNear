import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { trackAxiosInstance } from '../utils/loadingTracker';

const API_URL = (typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_VITE_API_URL : '') || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Drive the top progress bar for user actions.
trackAxiosInstance(api);

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken') || (useAuthStore.getState() as any).token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshed = await (useAuthStore.getState() as any).refreshAccessToken();
        if (refreshed) {
          const token = (useAuthStore.getState() as any).token;
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
