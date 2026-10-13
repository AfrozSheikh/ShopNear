import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import {
  EnvelopeIcon,
  LockClosedIcon,
  UserIcon,
  BuildingStorefrontIcon,
  EyeIcon,
  EyeSlashIcon,
  ShoppingBagIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline';
import {
  FaMagnifyingGlass, FaBolt, FaRocket, FaUsers, FaChartLine, FaMoneyBillWave,
} from 'react-icons/fa6';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES, ROLE_HOME_PATH } from '../../utils/constants';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/ui/Loader';
import { parseError, parseFieldErrors } from '../../utils/helpers';

const Register = () => {
  const [searchParams] = useSearchParams();
  const defaultRole = searchParams.get('role') === 'shop_owner' ? USER_ROLES.SHOP_OWNER : USER_ROLES.CUSTOMER;
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState(defaultRole);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  
  const { register: registerUser, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  if (isAuthenticated) {
    return <Navigate to={ROLE_HOME_PATH[user?.role] || '/'} replace />;
  }
  
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    setValue,
    setError,
  } = useForm({
    defaultValues: {
      role: defaultRole,
    },
  });

  const password = watch('password', '');

  const calculatePasswordStrength = (pass) => {
    let strength = 0;
    if (pass.length >= 8) strength += 25;
    if (pass.match(/[a-z]+/)) strength += 25;
    if (pass.match(/[A-Z]+/)) strength += 25;
    if (pass.match(/[0-9]+/)) strength += 15;
    if (pass.match(/[$@#&!]+/)) strength += 10;
    return strength;
  };

  const handlePasswordChange = (e) => {
    setPasswordStrength(calculatePasswordStrength(e.target.value));
  };

  const getPasswordStrengthColor = () => {
    if (passwordStrength < 50) return 'bg-red-500';
    if (passwordStrength < 75) return 'bg-yellow-500';
    return 'bg-emerald-500';
  };

  const getPasswordStrengthText = () => {
    if (passwordStrength < 50) return 'Weak';
    if (passwordStrength < 75) return 'Medium';
    return 'Strong';
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const userData = {
        ...data,
        phone,
        role,
      };
      await registerUser(userData);
      navigate('/verify-otp', { state: { email: data.email } });
    } catch (error) {
      const fieldErrors = parseFieldErrors(error);

      fieldErrors.forEach(({ field, message }) => {
        setError(field, { type: 'server', message });
      });

      const message = parseError(error);

      if (!fieldErrors.length && message.toLowerCase().includes('email')) {
        setError('email', { type: 'server', message });
      }

      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (error) => `w-full px-4 py-3.5 pl-12 border-2 rounded-xl bg-white text-sm transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-primary-100 ${
    error ? 'border-red-400 focus:border-red-500' : 'border-secondary-200 focus:border-primary-500 hover:border-secondary-300'
  }`;

  const benefitsData = role === USER_ROLES.CUSTOMER
    ? [
        { title: 'Discover Shops', desc: 'Find shops and products near you', Icon: FaMagnifyingGlass, color: 'text-primary-600 bg-primary-50' },
        { title: 'Real-time Stock', desc: 'Check availability before visiting', Icon: FaBolt, color: 'text-amber-600 bg-amber-50' },
        { title: 'Quick Delivery', desc: 'Get items delivered or pick up', Icon: FaRocket, color: 'text-rose-600 bg-rose-50' },
      ]
    : [
        { title: 'Reach Customers', desc: 'Connect with nearby shoppers', Icon: FaUsers, color: 'text-primary-600 bg-primary-50' },
        { title: 'Grow Business', desc: 'Increase sales and visibility', Icon: FaChartLine, color: 'text-emerald-600 bg-emerald-50' },
        { title: 'Zero Setup Cost', desc: 'Free to register, pay on sales', Icon: FaMoneyBillWave, color: 'text-amber-600 bg-amber-50' },
      ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-white to-primary-50 py-8 sm:py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center space-x-2 mb-5 sm:mb-8"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <ShoppingBagIcon className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            <span className="gradient-text">Buy</span>
            <span className="text-secondary-800">ntra</span>
          </span>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl shadow-secondary-200/50 border border-secondary-100 p-3.5 sm:p-5 sm:p-8 md:p-10"
        >
          {/* Header */}
          <div className="text-center mb-5 sm:mb-8">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900 mb-2">Create an Account</h1>
            <p className="text-secondary-500">
              Join Buyntra and start exploring shops
            </p>
          </div>

          {/* Role Selection */}
          <div className="mb-5 sm:mb-8">
            <label className="block text-sm font-semibold text-secondary-700 mb-3">
              I want to join as
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole(USER_ROLES.CUSTOMER)}
                className={`p-3.5 sm:p-5 border-2 rounded-2xl text-center transition-all duration-200 ${
                  role === USER_ROLES.CUSTOMER
                    ? 'border-primary-500 bg-primary-50 shadow-lg shadow-primary-500/10'
                    : 'border-secondary-200 hover:border-secondary-300 bg-white'
                }`}
              >
                <div className={`w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center ${
                  role === USER_ROLES.CUSTOMER
                    ? 'bg-gradient-to-br from-primary-500 to-primary-500 shadow-lg'
                    : 'bg-secondary-100'
                }`}>
                  <UserIcon className={`h-6 w-6 ${role === USER_ROLES.CUSTOMER ? 'text-white' : 'text-secondary-400'}`} />
                </div>
                <span className={`font-bold text-sm ${
                  role === USER_ROLES.CUSTOMER ? 'text-primary-700' : 'text-secondary-600'
                }`}>Customer</span>
                <p className="text-xs text-secondary-500 mt-1">Shop from stores near you</p>
                {role === USER_ROLES.CUSTOMER && (
                  <CheckCircleIcon className="h-5 w-5 text-primary-600 mx-auto mt-2" />
                )}
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setRole(USER_ROLES.SHOP_OWNER)}
                className={`p-3.5 sm:p-5 border-2 rounded-2xl text-center transition-all duration-200 ${
                  role === USER_ROLES.SHOP_OWNER
                    ? 'border-primary-500 bg-primary-50 shadow-lg shadow-primary-500/10'
                    : 'border-secondary-200 hover:border-secondary-300 bg-white'
                }`}
              >
                <div className={`w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center ${
                  role === USER_ROLES.SHOP_OWNER
                    ? 'bg-gradient-to-br from-primary-500 to-primary-500 shadow-lg'
                    : 'bg-secondary-100'
                }`}>
                  <BuildingStorefrontIcon className={`h-6 w-6 ${role === USER_ROLES.SHOP_OWNER ? 'text-white' : 'text-secondary-400'}`} />
                </div>
                <span className={`font-bold text-sm ${
                  role === USER_ROLES.SHOP_OWNER ? 'text-primary-700' : 'text-secondary-600'
                }`}>Shop Owner</span>
                <p className="text-xs text-secondary-500 mt-1">List your shop online</p>
                {role === USER_ROLES.SHOP_OWNER && (
                  <CheckCircleIcon className="h-5 w-5 text-primary-600 mx-auto mt-2" />
                )}
              </motion.button>
            </div>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">Full Name</label>
              <div className="relative">
                <UserIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                <input
                  type="text"
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                    maxLength: { value: 50, message: 'Name cannot exceed 50 characters' },
                  })}
                  className={inputClass(errors.fullName)}
                  placeholder="Enter your full name"
                />
              </div>
              {errors.fullName && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.fullName.message}</p>}
            </div>

            {/* Email */}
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
                  className={inputClass(errors.email)}
                  placeholder="you@example.com"
                />
              </div>
              {errors.email && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.email.message}</p>}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">Phone Number</label>
              <PhoneInput
                country={'in'}
                value={phone}
                onChange={setPhone}
                inputProps={{ required: true }}
                containerClass="w-full"
                inputClass="!w-full !h-[52px] !pl-12 !border-2 !border-secondary-200 !rounded-xl !text-sm hover:!border-secondary-300 focus:!border-primary-500 focus:!ring-4 focus:!ring-primary-100 focus:!outline-none"
                buttonClass="!border-2 !border-secondary-200 !rounded-l-xl !bg-white"
                dropdownClass="!rounded-xl !shadow-xl !border-secondary-200"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">Password</label>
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
                  className={`${inputClass(errors.password)} !pr-12`}
                  placeholder="Create a strong password"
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

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-secondary-700 mb-2">Confirm Password</label>
              <div className="relative">
                <LockClosedIcon className="absolute left-4 top-3.5 h-5 w-5 text-secondary-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...register('confirmPassword', {
                    required: 'Please confirm your password',
                    validate: (value) => value === password || 'Passwords do not match',
                  })}
                  className={`${inputClass(errors.confirmPassword)} !pr-12`}
                  placeholder="Re-enter your password"
                />
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-3.5 text-secondary-400 hover:text-secondary-600 transition-colors">
                  {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="mt-1.5 text-sm text-red-500 font-medium">{errors.confirmPassword.message}</p>}
            </div>

            {/* DPDP-Compliant Consent Section */}
            <div className="space-y-3 bg-secondary-50 border border-secondary-200 rounded-xl p-4">
              <p className="text-xs font-bold text-secondary-500 uppercase tracking-widest mb-1">Consent &amp; Privacy (as required under DPDP Act, 2023)</p>

              {/* Consent 1: T&C + Privacy Policy — MANDATORY */}
              <div className="flex items-start gap-3">
                <input
                  id="consent-terms"
                  type="checkbox"
                  {...register('consentTerms', { required: 'You must accept the Terms & Conditions and Privacy Policy to continue.' })}
                  className="mt-0.5 w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500 focus:ring-offset-0 shrink-0"
                />
                <label htmlFor="consent-terms" className="text-sm text-secondary-700 leading-snug cursor-pointer">
                  I have read and agree to the{' '}
                  <Link to="/terms" target="_blank" className="text-primary-600 hover:text-primary-700 font-semibold underline">Terms &amp; Conditions</Link>{' '}
                  and{' '}
                  <Link to="/privacy" target="_blank" className="text-primary-600 hover:text-primary-700 font-semibold underline">Privacy Policy</Link>.{' '}
                  <span className="text-red-500 font-semibold">*</span>
                </label>
              </div>
              {errors.consentTerms && <p className="text-xs text-red-500 font-medium pl-7">{errors.consentTerms.message}</p>}

              {/* Consent 2: Data Processing — MANDATORY (DPDP Notice) */}
              <div className="flex items-start gap-3">
                <input
                  id="consent-data"
                  type="checkbox"
                  {...register('consentData', { required: 'Your consent to process personal data is required to create your account.' })}
                  className="mt-0.5 w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500 focus:ring-offset-0 shrink-0"
                />
                <label htmlFor="consent-data" className="text-sm text-secondary-700 leading-snug cursor-pointer">
                  I consent to Buyntra collecting and processing my personal data (name, email, phone, location) for the purpose of{' '}
                  <span className="font-medium text-secondary-800">account creation, order management, and providing Platform services</span>.
                  I understand I can withdraw this consent at any time by contacting{' '}
                  <a href="mailto:contact@buyntra.in" className="text-primary-600 underline font-medium">contact@buyntra.in</a>.{' '}
                  <span className="text-red-500 font-semibold">*</span>
                </label>
              </div>
              {errors.consentData && <p className="text-xs text-red-500 font-medium pl-7">{errors.consentData.message}</p>}

              {/* Consent 3: Marketing — OPTIONAL */}
              <div className="flex items-start gap-3">
                <input
                  id="consent-marketing"
                  type="checkbox"
                  {...register('consentMarketing')}
                  className="mt-0.5 w-4 h-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500 focus:ring-offset-0 shrink-0"
                />
                <label htmlFor="consent-marketing" className="text-sm text-secondary-600 leading-snug cursor-pointer">
                  <span className="font-medium text-secondary-700">(Optional)</span> I would like to receive promotional communications, offers, and updates from Buyntra via email/SMS. I can unsubscribe at any time.
                </label>
              </div>

              <p className="text-xs text-secondary-400 pt-1">
                Fields marked <span className="text-red-500 font-bold">*</span> are mandatory. By creating an account you acknowledge the above consents in accordance with the Digital Personal Data Protection Act, 2023.
              </p>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading || !phone}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <Spinner size="sm" />
                  <span>Creating Account...</span>
                </div>
              ) : 'Create Account'}
            </motion.button>
          </form>

          <p className="text-center text-sm text-secondary-600 mt-8">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 hover:text-primary-700 font-bold transition-colors">Sign in</Link>
          </p>
        </motion.div>

        {/* Benefits */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 grid grid-cols-3 gap-4">
          {benefitsData.map((b) => (
            <div key={b.title} className="text-center p-4 rounded-2xl bg-white/60 backdrop-blur-sm border border-secondary-100">
              <div className={`w-9 h-9 rounded-xl ${b.color} flex items-center justify-center mx-auto mb-2`}>
                <b.Icon size={16} />
              </div>
              <h4 className="font-bold text-sm text-secondary-900 mb-1">{b.title}</h4>
              <p className="text-xs text-secondary-500">{b.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
