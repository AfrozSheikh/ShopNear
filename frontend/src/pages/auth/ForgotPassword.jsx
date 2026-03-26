import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { EnvelopeIcon, ArrowLeftIcon, ShoppingBagIcon, CheckCircleIcon, KeyIcon } from '@heroicons/react/24/outline';
import { authApi } from '../../api/auth';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      await authApi.forgotPassword(data.email);
      setSubmittedEmail(data.email);
      setEmailSent(true);
      toast.success('Password reset instructions sent to your email');
    } catch (error) {
      toast.error('Failed to send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-white to-primary-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center space-x-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <ShoppingBagIcon className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            <span className="gradient-text">Shop</span><span className="text-secondary-800">Near</span>
          </span>
        </motion.div>

        {/* Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl shadow-xl shadow-secondary-200/50 border border-secondary-100 p-8 md:p-10">
          {/* Back Button */}
          <Link to="/login" className="inline-flex items-center text-sm text-secondary-500 hover:text-primary-600 font-medium mb-6 transition-colors">
            <ArrowLeftIcon className="h-4 w-4 mr-1.5" />
            Back to Login
          </Link>

          {!emailSent ? (
            <>
              <div className="text-center mb-8">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-primary-500/25">
                  <KeyIcon className="h-10 w-10 text-white" />
                </div>
                <h1 className="text-3xl font-bold text-secondary-900 mb-2">Forgot Password?</h1>
                <p className="text-secondary-500">No worries! Enter your email and we'll send you reset instructions.</p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-secondary-700 mb-2">Email Address</label>
                  <div className="relative">
                    <EnvelopeIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                    <input
                      type="email"
                      {...register('email', {
                        required: 'Email is required',
                        pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email address' },
                      })}
                      className={`w-full px-4 py-3.5 pl-12 border-2 rounded-xl bg-white text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 ${
                        errors.email ? 'border-red-400 focus:border-red-500' : 'border-secondary-200 focus:border-primary-500 hover:border-secondary-300'
                      }`}
                      placeholder="you@example.com"
                    />
                  </div>
                  {errors.email && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.email.message}</p>}
                </div>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: loading ? 1 : 1.01 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                  className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300"
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span>Sending...</span>
                    </div>
                  ) : 'Send Reset Instructions'}
                </motion.button>
              </form>
            </>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-emerald-500/25">
                <CheckCircleIcon className="h-10 w-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-secondary-900 mb-2">Check Your Email</h1>
              <p className="text-secondary-500 mb-2">We've sent password reset instructions to:</p>
              <p className="font-bold text-primary-600 text-lg mb-8 bg-primary-50 inline-block px-4 py-1.5 rounded-lg">{submittedEmail}</p>
              <div className="space-y-3">
                <p className="text-sm text-secondary-500">Didn't receive the email? Check your spam folder or</p>
                <button onClick={() => setEmailSent(false)} className="text-primary-600 hover:text-primary-700 font-bold transition-colors">
                  Try another email address
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Help */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6 p-5 rounded-2xl bg-white/60 backdrop-blur-sm border border-secondary-100 text-center">
          <p className="text-sm text-secondary-500">
            Having trouble? Contact <a href="mailto:support@shopnear.com" className="text-primary-600 hover:text-primary-700 font-semibold">support@shopnear.com</a>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPassword;