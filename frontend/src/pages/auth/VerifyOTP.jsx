import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EnvelopeIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth';
import toast from 'react-hot-toast';
import { Spinner } from '../../components/ui/Loader';
import { parseError } from '../../utils/helpers';
import { trackConversion } from '../../utils/referral';

const VerifyOTP = () => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { verifyEmail } = useAuth();

  const purpose = searchParams.get('purpose') || location.state?.purpose || 'email-verification';
  const email = searchParams.get('email') || location.state?.email;
  const isPasswordResetFlow = purpose === 'password-reset';

  useEffect(() => {
    if (!email) {
      navigate(isPasswordResetFlow ? '/forgot-password' : '/register', { replace: true });
    }
  }, [email, isPasswordResetFlow, navigate]);

  useEffect(() => {
    let interval;

    if (timer > 0 && !canResend) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }

    return () => clearInterval(interval);
  }, [timer, canResend]);

  const handleChange = (index, value) => {
    if (Number.isNaN(Number(value)) || value.length > 1) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && index > 0 && otp[index] === '') {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pastedData = event.clipboardData.getData('text/plain').slice(0, 6);

    if (/^\d+$/.test(pastedData)) {
      const digits = pastedData.split('');
      const newOtp = [...otp];

      digits.forEach((digit, index) => {
        if (index < 6) {
          newOtp[index] = digit;
        }
      });

      setOtp(newOtp);
      inputRefs.current[Math.min(digits.length, 5)]?.focus();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const otpString = otp.join('');
    if (otpString.length !== 6) {
      toast.error('Please enter complete 6-digit OTP');
      return;
    }

    try {
      setLoading(true);

      if (isPasswordResetFlow) {
        const response = await authApi.verifyPasswordResetOTP({ email, otp: otpString });
        const resetToken = response?.data?.resetToken;

        if (!resetToken) {
          throw new Error('Reset token was not returned by the server');
        }

        navigate(`/reset-password?token=${encodeURIComponent(resetToken)}`, {
          replace: true,
          state: { email },
        });
      } else {
        await verifyEmail(email, otpString);
        trackConversion('signup');
        navigate('/login', {
          replace: true,
          state: { message: 'Email verified successfully! Please login.' },
        });
      }
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!canResend) {
      return;
    }

    try {
      setResendLoading(true);

      if (isPasswordResetFlow) {
        await authApi.forgotPassword(email);
      } else {
        await authApi.resendOTP(email);
      }

      setTimer(60);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      toast.success('OTP resent successfully!');
    } catch (error) {
      toast.error(parseError(error));
    } finally {
      setResendLoading(false);
    }
  };

  if (!email) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary-50 via-white to-primary-50 flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center space-x-2 mb-5 sm:mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <ShoppingBagIcon className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            <span className="gradient-text">Buy</span>
            <span className="text-secondary-800">ntra</span>
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl shadow-xl shadow-secondary-200/50 border border-secondary-100 p-3.5 sm:p-5 sm:p-8 md:p-10">
          <div className="text-center mb-5 sm:mb-8">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-primary-500/25">
              <EnvelopeIcon className="h-10 w-10 text-white" />
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900 mb-2">
              {isPasswordResetFlow ? 'Verify Reset OTP' : 'Verify Your Email'}
            </h1>
            <p className="text-secondary-500">
              {isPasswordResetFlow ? 'Enter the OTP sent to' : "We've sent a verification code to"}
            </p>
            <p className="font-bold text-primary-600 mt-1 bg-primary-50 inline-block px-4 py-1 rounded-lg text-sm">{email}</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="flex justify-center space-x-3 mb-5 sm:mb-8">
              {otp.map((digit, index) => (
                <motion.input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength="1"
                  value={digit}
                  onChange={(event) => handleChange(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                  onPaste={index === 0 ? handlePaste : undefined}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                  className={`w-13 h-14 text-center text-2xl font-bold border-2 rounded-xl focus:ring-4 focus:ring-primary-100 outline-none transition-all duration-200 ${
                    digit ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-secondary-200 hover:border-secondary-300 focus:border-primary-500'
                  }`}
                  style={{ width: '52px' }}
                  disabled={loading}
                />
              ))}
            </div>

            {!canResend && (
              <div className="flex justify-center mb-6">
                <div className="px-4 py-2 rounded-full bg-secondary-50 border border-secondary-200 inline-flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-full border-2 border-primary-500 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-primary-600">{timer}</span>
                  </div>
                  <span className="text-xs text-secondary-500 font-medium">seconds remaining</span>
                </div>
              </div>
            )}

            <motion.button
              type="submit"
              disabled={loading || otp.join('').length !== 6}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-semibold shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-300"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <Spinner size="sm" />
                  <span>Verifying...</span>
                </div>
              ) : (
                isPasswordResetFlow ? 'Verify OTP' : 'Verify Email'
              )}
            </motion.button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-secondary-500 mb-2">Did not receive the code?</p>
            <button
              onClick={handleResendOTP}
              disabled={!canResend || resendLoading}
              className="text-primary-600 hover:text-primary-700 font-bold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center transition-colors"
            >
              {resendLoading ? (
                <>
                  <Spinner size="sm" className="mr-1.5" />
                  Resending...
                </>
              ) : canResend ? (
                'Resend OTP'
              ) : (
                `Resend in ${timer}s`
              )}
            </button>
          </div>

          <div className="mt-5 text-center">
            <Link to={isPasswordResetFlow ? '/forgot-password' : '/register'} className="text-sm text-secondary-400 hover:text-primary-600 font-medium transition-colors">
              {isPasswordResetFlow ? 'Back to Forgot Password' : 'Back to Registration'}
            </Link>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6 p-3.5 sm:p-5 rounded-2xl bg-white/60 backdrop-blur-sm border border-secondary-100">
          <h4 className="font-bold text-sm text-secondary-900 mb-2">Quick Tips</h4>
          <ul className="text-xs text-secondary-500 space-y-1.5">
            <li>Check your spam folder if you do not see the email.</li>
            <li>The OTP expires in 10 minutes.</li>
            <li>You can request a new OTP after 60 seconds.</li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
};

export default VerifyOTP;
