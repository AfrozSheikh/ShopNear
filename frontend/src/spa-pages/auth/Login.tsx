// @ts-nocheck
import React, { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { parseError, parseFieldErrors } from '../../utils/helpers';

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, setError, formState: { errors } } = useForm();

  const from = location.state?.from?.pathname || '/';

  if (isAuthenticated) {
    if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user?.role === 'shop_owner') return <Navigate to="/dashboard/my-shops" replace />;
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const res = await login(data.email, data.password);
      
      let redirectPath = from;
      // Admin and shop_owner should ALWAYS go to their respective dashboards
      if (res.user.role === 'admin') {
        redirectPath = '/admin/dashboard';
      } else if (res.user.role === 'shop_owner') {
        redirectPath = '/dashboard/my-shops';
      }
      // Customers go to their intended page or home
      
      navigate(redirectPath, { replace: true });
    } catch (error) {
      const fieldErrors = parseFieldErrors(error);

      fieldErrors.forEach(({ field, message }) => {
        setError(field, { type: 'server', message });
      });

      const message = parseError(error);

      if (!fieldErrors.length) {
        if (message === 'User does not exist with this email') {
          setError('email', { type: 'server', message });
        } else if (message === 'Incorrect password') {
          setError('password', { type: 'server', message });
        } else if (message.toLowerCase().includes('email')) {
          setError('email', { type: 'server', message });
        } else if (message.toLowerCase().includes('password')) {
          setError('password', { type: 'server', message });
        }
      }

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Gradient Illustration */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 via-purple-600 to-pink-600 relative overflow-hidden">
        {/* Floating decorative shapes */}
        <div className="absolute inset-0">
          <motion.div
            animate={{ y: [-20, 20, -20], x: [-10, 10, -10] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-20 left-20 w-32 h-32 rounded-3xl bg-white/10 backdrop-blur-sm rotate-12"
          />
          <motion.div
            animate={{ y: [15, -15, 15], x: [8, -8, 8] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="absolute bottom-32 right-20 w-24 h-24 rounded-full bg-white/10 backdrop-blur-sm"
          />
          <motion.div
            animate={{ y: [-12, 12, -12] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute top-1/2 left-1/3 w-16 h-16 rounded-2xl bg-white/5 backdrop-blur-sm -rotate-12"
          />
          <motion.div
            animate={{ y: [10, -10, 10], rotate: [0, 180, 360] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
            className="absolute bottom-1/4 left-16 w-12 h-12 rounded-xl bg-white/5"
          />
        </div>

        {/* Content overlay */}
        <div className="relative z-10 flex flex-col justify-center px-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <ShoppingBagIcon className="h-7 w-7 text-white" />
              </div>
              <span className="text-3xl font-extrabold text-white tracking-tight">ShopNear</span>
            </div>
            <h1 className="text-4xl xl:text-5xl font-bold text-white mb-6 leading-tight">
              Welcome back to <br />your nearby<br />marketplace
            </h1>
            <p className="text-lg text-white/70 max-w-md leading-relaxed">
              Sign in to discover nearby shops, check real-time stock, and support businesses in your neighbourhood.
            </p>

            {/* Stats */}
            <div className="flex space-x-8 mt-12">
              {[
                { value: '500+', label: 'Nearby Shops' },
                { value: '10K+', label: 'Products' },
                { value: '3', label: 'Cities' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-sm text-white/60">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 bg-secondary-50">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center space-x-2 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
              <ShoppingBagIcon className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight">
              <span className="gradient-text">Shop</span>
              <span className="text-secondary-800">Near</span>
            </span>
          </div>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-secondary-900 mb-2">Sign in</h2>
            <p className="text-secondary-500">
              Enter your credentials to access your account
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email Field */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                <input
                  type="email"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address'
                    }
                  })}
                  className={`w-full px-4 py-3.5 pl-12 border-2 rounded-xl bg-white text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 ${
                    errors.email ? 'border-red-400 focus:border-red-500' : 'border-secondary-200 focus:border-primary-500 hover:border-secondary-300'
                  }`}
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.email.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">
                Password
              </label>
              <div className="relative">
                <LockClosedIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 8,
                      message: 'Password must be at least 8 characters'
                    }
                  })}
                  className={`w-full px-4 py-3.5 pl-12 pr-12 border-2 rounded-xl bg-white text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 ${
                    errors.password ? 'border-red-400 focus:border-red-500' : 'border-secondary-200 focus:border-primary-500 hover:border-secondary-300'
                  }`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-secondary-400 hover:text-secondary-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500 focus:ring-offset-0"
                />
                <span className="text-sm text-secondary-600">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm text-primary-600 hover:text-primary-700 font-semibold transition-colors"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Signing in...</span>
                </div>
              ) : (
                'Sign In'
              )}
            </motion.button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-secondary-100"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="bg-secondary-50 px-4 text-sm text-secondary-400">or</span>
            </div>
          </div>

          {/* Register Link */}
          <p className="text-center text-sm text-secondary-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 hover:text-primary-700 font-bold transition-colors">
              Create account
            </Link>
          </p>

          {/* Shop Owner CTA */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-primary-50 to-primary-50 border border-primary-100"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-primary-900 text-sm">Own a shop?</h3>
                <p className="text-xs text-primary-600/70 mt-0.5">Join thousands of nearby businesses</p>
              </div>
              <Link
                to="/register?role=shop_owner"
                className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-primary-500 to-primary-500 rounded-xl shadow-md shadow-primary-500/20 hover:shadow-primary-500/40 transition-all duration-300"
              >
                Register Shop
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;

