'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { authApi } from '../api/auth';
import toast from 'react-hot-toast';
import { jwtDecode } from 'jwt-decode';
import { USER_ROLES } from '../utils/constants';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  role: 'customer' | 'shop_owner' | 'admin';
  favoriteShops?: any[];
  [key: string]: any;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (userData: any) => Promise<any>;
  logout: () => Promise<void>;
  verifyEmail: (email: string, otp: string) => Promise<any>;
  updateProfile: (data: any) => Promise<any>;
  refreshUser: () => Promise<User>;
  isShopFavorited: (shopId: string) => boolean;
  toggleFavoriteShop: (shopId: string) => Promise<any>;
  refreshAccessToken: (refreshToken: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      if (typeof window === 'undefined') return;
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setLoading(false);
        return;
      }

      // Check if token is expired
      const decoded: any = jwtDecode(token);
      if (decoded.exp * 1000 < Date.now()) {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          await refreshAccessToken(refreshToken);
        } else {
          logout();
        }
        return;
      }

      const response = await authApi.getMe();
      setUser(response.data.user);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Auth check failed:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const refreshAccessToken = async (refreshToken: string) => {
    try {
      const response = await authApi.refreshToken(refreshToken);
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', response.data.accessToken);
        localStorage.setItem('refreshToken', response.data.refreshToken);
      }
      await checkAuth();
    } catch (error) {
      logout();
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setLoading(true);
      const response = await authApi.login({ email, password });
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', response.data.accessToken);
        localStorage.setItem('refreshToken', response.data.refreshToken);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      
      setUser(response.data.user);
      setIsAuthenticated(true);
      
      toast.success('Login successful!');
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: any) => {
    try {
      setLoading(true);
      const response = await authApi.register(userData);
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', response.data.accessToken);
        localStorage.setItem('refreshToken', response.data.refreshToken);
      }
      
      toast.success('Registration successful! Please verify your email.');
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
      }
      setUser(null);
      setIsAuthenticated(false);
      toast.success('Logged out successfully');
    }
  };

  const verifyEmail = async (email: string, otp: string) => {
    try {
      setLoading(true);
      const response = await authApi.verifyEmail({ email, otp });
      toast.success('Email verified successfully!');
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data: any) => {
    try {
      setLoading(true);
      const response = await authApi.updateProfile(data);
      setUser(response.data.user);
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      toast.success('Profile updated successfully!');
      return response.data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    const response = await authApi.getMe();
    setUser(response.data.user);
    setIsAuthenticated(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data.user;
  };

  const isShopFavorited = (shopId: string) => {
    if (!shopId || !user?.favoriteShops?.length) {
      return false;
    }

    return user.favoriteShops.some((favorite) => {
      const favoriteShopId = favorite?.shop?._id || favorite?.shop;
      return favoriteShopId === shopId;
    });
  };

  const toggleFavoriteShop = async (shopId: string) => {
    if (!shopId) {
      return null;
    }

    const response = isShopFavorited(shopId)
      ? await authApi.removeFavoriteShop(shopId)
      : await authApi.addFavoriteShop(shopId);

    setUser(response.data.user);
    setIsAuthenticated(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }

    return response.data;
  };

  const role = user?.role || null;
  const isCustomer = role === USER_ROLES.CUSTOMER;
  const isShopOwner = role === USER_ROLES.SHOP_OWNER;
  const isAdmin = role === USER_ROLES.ADMIN;

  const value = {
    user,
    loading,
    isAuthenticated,
    role,
    isCustomer,
    isShopOwner,
    isAdmin,
    login,
    register,
    logout,
    verifyEmail,
    updateProfile,
    refreshUser,
    isShopFavorited,
    toggleFavoriteShop,
    refreshAccessToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

