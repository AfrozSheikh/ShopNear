import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { Spinner } from '../../components/ui/Loader';
import { paymentsApi } from '../../api/payments';
import toast from 'react-hot-toast';

const PaymentCallback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    verifyPayment();
  }, []);

  const verifyPayment = async () => {
    const razorpay_order_id = searchParams.get('razorpay_order_id');
    const razorpay_payment_id = searchParams.get('razorpay_payment_id');
    const razorpay_signature = searchParams.get('razorpay_signature');

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      setStatus('failed');
      setMessage('Invalid payment response');
      return;
    }

    try {
      const response = await paymentsApi.verifyPayment({
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      });

      if (response.data.payment.status === 'success') {
        setStatus('success');
        setMessage('Payment verified successfully!');
        toast.success('Payment successful!');
        
        // Redirect to the order's tracking page after 3 seconds
        setTimeout(() => {
          navigate(`/orders/${response.data.payment.order}`, { replace: true, state: { justPlaced: true } });
        }, 3000);
      } else {
        setStatus('failed');
        setMessage('Payment verification failed');
      }
    } catch (error) {
      setStatus('failed');
      setMessage(error.response?.data?.message || 'Payment verification failed');
      toast.error('Payment verification failed');
    }
  };

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-md mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-3.5 sm:p-5 sm:p-8 text-center"
          >
            {status === 'processing' && (
              <div role="status" aria-live="polite">
                <div className="bg-primary-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 text-primary-600">
                  <Spinner size="xl" />
                </div>
                <h1 className="text-2xl font-bold mb-2">Verifying Payment</h1>
                <p className="text-secondary-600">
                  Please wait while we verify your payment...
                </p>
              </div>
            )}

            {status === 'success' && (
              <>
                <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircleIcon className="h-10 w-10 text-green-600" />
                </div>
                <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
                <p className="text-secondary-600 mb-4">{message}</p>
                <p className="text-sm text-secondary-500">
                  Redirecting to order confirmation...
                </p>
              </>
            )}

            {status === 'failed' && (
              <>
                <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <XCircleIcon className="h-10 w-10 text-red-600" />
                </div>
                <h1 className="text-2xl font-bold mb-2">Payment Failed</h1>
                <p className="text-secondary-600 mb-6">{message}</p>
                <div className="space-y-3">
                  <button
                    onClick={() => navigate('/cart')}
                    className="w-full btn-primary"
                  >
                    Return to Cart
                         </button>
                  <button
                    onClick={() => navigate('/orders')}
                    className="w-full btn-secondary"
                  >
                    View My Orders
                  </button>
                </div>
              </>
            )}
          </motion.div>

          {/* Support Info */}
          {status === 'failed' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 card p-4 bg-secondary-50 text-center"
            >
              <p className="text-sm text-secondary-600">
                Need help? Contact our support at{' '}
                <a href="mailto:support@buyntra.in" className="text-primary-600 hover:text-primary-700">
                  support@buyntra.in
                </a>
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentCallback;