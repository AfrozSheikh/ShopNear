import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { loadScript } from '../../utils/razorpay';
import {
  MapPinIcon,
  CurrencyRupeeIcon,
  CreditCardIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';

function Checkout() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    state: user?.address?.state || '',
    zipCode: user?.address?.zipCode || '',
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      const response = await api.get(`/orders/${orderId}`);
      return response.data;
    },
    refetchInterval: 5000, // Poll every 5 seconds for status updates
  });

  const updateOrderMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.patch(`/orders/${orderId}`, data);
      return response.data;
    },
  });

  const initializeRazorpay = async () => {
    const res = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!res) {
      toast.error('Razorpay SDK failed to load. Please check your internet connection.');
      return false;
    }
    return true;
  };

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      // Update delivery address
      if (order.delivery.type === 'delivery') {
        await updateOrderMutation.mutateAsync({
          'delivery.address': deliveryAddress,
        });
      }

      if (paymentMethod === 'online') {
        const response = await api.post(`/payments/create-order/${orderId}`);
        const { key, order: razorpayOrder, customer } = response.data;

        const options = {
          key: key,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          name: 'Buyntra',
          description: `Order #${order.orderNumber}`,
          order_id: razorpayOrder.id,
          handler: async function (response) {
            try {
              const verifyResponse = await api.post('/payments/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });

              if (verifyResponse.data.success) {
                toast.success('Payment successful!');
                navigate(`/orders/${orderId}`);
              }
            } catch (error) {
              toast.error('Payment verification failed');
            }
          },
          prefill: {
            name: customer.name,
            email: customer.email,
            contact: customer.contact,
          },
          theme: {
            color: '#2563eb',
          },
        };

        const razorpay = new window.Razorpay(options);
        razorpay.open();
      } else {
        // Cash on delivery
        await api.post(`/orders/${orderId}/confirm`, {
          paymentMethod: 'cash',
        });
        toast.success('Order confirmed!');
        navigate(`/orders/${orderId}`);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-8 sm:py-12">
        <p className="text-gray-500">Order not found</p>
      </div>
    );
  }

  if (order.status !== 'pending') {
    return (
      <div className="text-center py-8 sm:py-12">
        <p className="text-gray-500">This order is no longer pending payment</p>
        <button
          onClick={() => navigate(`/orders/${orderId}`)}
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700"
        >
          View Order
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-semibold text-gray-900 mb-5 sm:mb-8">Checkout</h1>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12 xl:gap-x-16">
        {/* Left column - Form */}
        <div>
          {/* Delivery Address */}
          {order.delivery.type === 'delivery' && (
            <div className="bg-white shadow rounded-lg p-4 sm:p-6 mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <MapPinIcon className="h-5 w-5 mr-2 text-gray-400" />
                Delivery Address
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Street Address</label>
                  <input
                    type="text"
                    value={deliveryAddress.street}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">City</label>
                    <input
                      type="text"
                      value={deliveryAddress.city}
                      onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">State</label>
                    <input
                      type="text"
                      value={deliveryAddress.state}
                      onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                      className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">ZIP Code</label>
                  <input
                    type="text"
                    value={deliveryAddress.zipCode}
                    onChange={(e) => setDeliveryAddress({ ...deliveryAddress, zipCode: e.target.value })}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Payment Method */}
          <div className="bg-white shadow rounded-lg p-4 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <CreditCardIcon className="h-5 w-5 mr-2 text-gray-400" />
              Payment Method
            </h2>
            <div className="space-y-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="online"
                  checked={paymentMethod === 'online'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                />
                <span className="ml-3 block text-sm font-medium text-gray-700">
                  Online Payment (Credit Card / UPI / NetBanking)
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300"
                />
                <span className="ml-3 block text-sm font-medium text-gray-700">
                  Cash on Delivery
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Right column - Order Summary */}
        <div className="mt-10 lg:mt-0">
          <div className="bg-white shadow rounded-lg p-4 sm:p-6 sticky top-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>

            {/* Items */}
            <div className="flow-root">
              <ul className="-my-4 divide-y divide-gray-200">
                {order.items.map((item) => (
                  <li key={item.productId} className="py-4 flex">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{item.productName}</p>
                      <p className="mt-1 text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium text-gray-900">₹{item.totalPrice}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pricing */}
            <dl className="border-t border-gray-200 pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-600">Subtotal</dt>
                <dd className="text-sm font-medium text-gray-900">₹{order.subtotal}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-600">Tax</dt>
                <dd className="text-sm font-medium text-gray-900">₹{order.tax}</dd>
              </div>
              {order.deliveryFee > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-gray-600 flex items-center">
                    <TruckIcon className="h-4 w-4 mr-1 text-gray-400" />
                    Delivery Fee
                  </dt>
                  <dd className="text-sm font-medium text-gray-900">₹{order.deliveryFee}</dd>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-gray-200 pt-2">
                <dt className="text-base font-medium text-gray-900">Total</dt>
                <dd className="text-base font-medium text-gray-900">₹{order.totalAmount}</dd>
              </div>
            </dl>

            {/* Pay button */}
            <button
              onClick={handlePayment}
              disabled={isProcessing || (order.delivery.type === 'delivery' && !deliveryAddress.street)}
              className="mt-6 w-full bg-primary-600 border border-transparent rounded-md py-3 px-4 flex items-center justify-center text-base font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                `Pay ₹${order.totalAmount}`
              )}
            </button>

            <p className="mt-4 text-xs text-gray-500 text-center">
              By completing your purchase, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;