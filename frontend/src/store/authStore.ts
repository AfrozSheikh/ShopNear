import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../services/api';
import type { User } from '../context/AuthContext';

type AuthResult = { success: boolean; error?: string };

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (userData: Record<string, unknown>) => Promise<AuthResult>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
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
        const { refreshToken } = get();
        if (!refreshToken) return false;

        try {
          const response = await api.post('/auth/refresh-token', { refreshToken });
          const { accessToken } = response.data;

          set({ token: accessToken });
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

          return true;
        } catch {
          set({ user: null, token: null, refreshToken: null });
          delete api.defaults.headers.common['Authorization'];
          return false;
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      // persist() stores { state, version } objects, so it needs a JSON
      // wrapper around localStorage. (localStorage itself was passed before,
      // which saved the string "[object Object]" and never restored anything.)
      // createJSONStorage returns undefined where localStorage does not exist (SSR).
      storage: createJSONStorage(() => localStorage),
      // The session only: never a stale isLoading/error after a reload.
      partialize: (state) => ({ user: state.user, token: state.token, refreshToken: state.refreshToken }),
    }
  )
);
