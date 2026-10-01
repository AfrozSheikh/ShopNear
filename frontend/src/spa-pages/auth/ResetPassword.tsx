// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { LockClosedIcon, EyeIcon, EyeSlashIcon, CheckCircleIcon, ShoppingBagIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { authApi } from '../../api/auth';
import toast from 'react-hot-toast';
import { parseError } from '../../utils/helpers';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password', '');

  useEffect(() => {
    if (!token) { toast.error('Invalid reset link'); navigate('/forgot-password'); }
  }, [token, navigate]);

  const calculatePasswordStrength = (pass) => {
    let strength = 0;
    if (pass.length >= 8) strength += 25;
    if (pass.match(/[a-z]+/)) strength += 25;
    if (pass.match(/[A-Z]+/)) strength += 25;
    if (pass.match(/[0-9]+/)) strength += 15;
    if (pass.match(/[$@#&!]+/)) strength += 10;
    return strength;
  };

  const handlePasswordChange = (e) => setPasswordStrength(calculatePasswordStrength(e.target.value));
  const getPasswordStrengthColor = () => passwordStrength < 50 ? 'bg-red-500' : passwordStrength < 75 ? 'bg-yellow-500' : 'bg-emerald-500';
  const getPasswordStrengthText = () => passwordStrength < 50 ? 'Weak' : passwordStrength < 75 ? 'Medium' : 'Strong';

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      await authApi.resetPassword({ token, password: data.password });
      setResetSuccess(true);
      toast.success('Password reset successfully!');
      setTimeout(() => navigate('/login'), 3000);
    } catch (error) {
      toast.error(parseError(error));
    } finally { setLoading(false); }
  };

  const inputClass = (error) => `w-full px-4 py-3.5 pl-12 pr-12 border-2 rounded-xl bg-white text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 ${
    error ? 'border-red-400 focus:border-red-500' : 'border-secondary-200 focus:border-primary-500 hover:border-secondary-300'
  }`;

  if (!token) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-white to-primary-50 flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center space-x-2 mb-5 sm:mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <ShoppingBagIcon className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            <span className="gradient-text">Buy</span><span className="text-secondary-800">ntra</span>
          </span>
        </motion.div>

        {/* Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl shadow-secondary-200/50 border border-secondary-100 p-3.5 sm:p-5 sm:p-8 md:p-10">
          {!resetSuccess ? (
            <>
              <div className="text-center mb-5 sm:mb-8">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-primary-500/25">
                  <ShieldCheckIcon className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900 mb-2">Reset Password</h1>
                <p className="text-secondary-500">Enter your new password below</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">New Password</label>
                  <div className="relative">
                    <LockClosedIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      {...register('password', {
                        required: 'Password is required',
                        minLength: { value: 8, message: 'Password must be at least 8 characters' },
                        pattern: {
                          value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                          message: 'Must include uppercase, lowercase, number, and special character',
                        },
                      })}
                      onChange={(e) => { register('password').onChange(e); handlePasswordChange(e); }}
                      className={inputClass(errors.password)}
                      placeholder="Enter new password"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-3.5 text-secondary-400 hover:text-secondary-600 transition-colors">
                      {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex space-x-1 flex-1">
                          {[25, 50, 75, 90].map((threshold, i) => (
                            <div key={threshold} className={`h-1.5 flex-1 ${i === 0 ? 'rounded-l-full' : ''} ${i === 3 ? 'rounded-r-full' : ''} ${passwordStrength >= threshold ? getPasswordStrengthColor() : 'bg-secondary-200'} transition-colors`} />
                          ))}
                        </div>
                        <span className={`ml-3 text-xs font-bold ${passwordStrength < 50 ? 'text-red-600' : passwordStrength < 75 ? 'text-yellow-600' : 'text-emerald-600'}`}>
                          {getPasswordStrengthText()}
                        </span>
                      </div>
                    </div>
                  )}
                  {errors.password && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.password.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Confirm New Password</label>
                  <div className="relative">
                    <LockClosedIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      {...register('confirmPassword', {
                        required: 'Please confirm your password',
                        validate: (value) => value === password || 'Passwords do not match',
                      })}
                      className={inputClass(errors.confirmPassword)}
                      placeholder="Re-enter new password"
                    />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-3.5 text-secondary-400 hover:text-secondary-600 transition-colors">
                      {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.confirmPassword.message}</p>}
                </div>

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
                      <span>Resetting...</span>
                    </div>
                  ) : 'Reset Password'}
                </motion.button>
              </form>
            </>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-emerald-500/25">
                <CheckCircleIcon className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900 mb-2">Password Reset!</h1>
              <p className="text-secondary-500 mb-6">Your password has been successfully reset.</p>
              <div className="inline-flex items-center space-x-2 px-4 py-2 bg-primary-50 rounded-full">
                <svg className="animate-spin h-4 w-4 text-primary-600" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <span className="text-sm font-semibold text-primary-700">Redirecting to login...</span>
              </div>
            </motion.div>
          )}

          {!resetSuccess && (
            <p className="text-center text-sm text-secondary-500 mt-8">
              Remember your password?{' '}
              <Link to="/login" className="text-primary-600 hover:text-primary-700 font-bold transition-colors">Sign in</Link>
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ResetPassword;

