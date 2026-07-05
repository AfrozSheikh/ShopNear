import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/login', { email, password });
          const { user, accessToken, refreshToken } = response.data;
          
          set({ 
            user, 
            token: accessToken, 
            refreshToken,
            isLoading: false 
          });
          
          // Store token in api instance
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          
          return { success: true };
        } catch (error) {
          set({ 
            error: error.response?.data?.error || 'Login failed', 
            isLoading: false 
          });
          return { success: false, error: error.response?.data?.error };
        }
      },

      register: async (userData) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/register', userData);
          const { user, accessToken, refreshToken } = response.data;
          
          set({ 
            user, 
            token: accessToken, 
            refreshToken,
            isLoading: false 
          });
          
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          
          return { success: true };
        } catch (error) {
          set({ 
            error: error.response?.data?.error || 'Registration failed', 
            isLoading: false 
          });
          return { success: false, error: error.response?.data?.error };
        }
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({ user: null, token: null, refreshToken: null });
          delete api.defaults.headers.common['Authorization'];
        }
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get() as any;
        if (!refreshToken) return false;

        try {
          const response = await api.post('/auth/refresh-token', { refreshToken });
          const { accessToken } = response.data;
          
          set({ token: accessToken });
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          
          return true;
        } catch (error) {
          set({ user: null, token: null, refreshToken: null });
          delete api.defaults.headers.common['Authorization'];
          return false;
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      storage: typeof window !== 'undefined' ? localStorage : {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
      } as any,
    }
  )
);
