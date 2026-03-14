import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  CreditCardIcon,
  PrinterIcon,
  ShareIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const handleImgError = (e) => {
  e.target.onerror = null;
  e.target.src = PLACEHOLDER_IMAGE;
};

const OrderConfirmation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getOrderById(id);
      setOrder(response.data.order);
    } catch (error) {
      toast.error('Failed to load order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: `Order #${order.orderNumber}`,
        text: `Check out my order from ${order.shop.name}`,
        url: window.location.href,
      });
    } catch (error) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/3 mx-auto"></div>
              <div className="h-40 bg-secondary-200 rounded"></div>
              <div className="h-60 bg-secondary-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-3xl mx-auto">
          {/* Success Message */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircleIcon className="h-10 w-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Order Placed Successfully!</h1>
            <p className="text-secondary-600">
              Thank you for your order. We'll notify you once it's confirmed.
            </p>
          </motion.div>

          {/* Order Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-sm overflow-hidden print:shadow-none"
          >
            {/* Order Header */}
            <div className="bg-primary-600 text-white p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm opacity-90 mb-1">Order Number</p>
                  <p className="text-2xl font-bold">#{order.orderNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm opacity-90 mb-1">Order Date</p>
                  <p className="font-semibold">{formatDate(order.createdAt, 'dd MMM yyyy, hh:mm a')}</p>
                </div>
              </div>
            </div>

            {/* Order Status */}
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Order Status</p>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${ORDER_STATUS_COLORS[order.status]}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Payment Status</p>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${PAYMENT_STATUS_COLORS[order.paymentStatus]}`}>
                    {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                  </span>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handlePrint}
                    className="p-2 text-secondary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                    title="Print"
                  >
                    <PrinterIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 text-secondary-600 hover:bg-secondary-100 rounded-lg transition-colors"
                    title="Share"
                  >
                    <ShareIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Shop Info */}
            <div className="p-6 border-b">
              <h3 className="font-semibold mb-3 flex items-center">
                <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-primary-600" />
                Shop Details
              </h3>
              <div className="flex items-center space-x-4">
                <img
                  src={getImageUrl(order.shop.images?.[0]?.url)}
                  alt={order.shop.name}
                  className="w-16 h-16 object-cover rounded-lg"
                  onError={handleImgError}
                />
                <div>
                  <Link to={`/shops/${order.shop._id}`} className="font-semibold hover:text-primary-600">
                    {order.shop.name}
                  </Link>
                  <p className="text-sm text-secondary-600">{order.shop.address?.fullAddress}</p>
                  <p className="text-sm text-secondary-600">{order.shop.contactNumber}</p>
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="p-6 border-b">
              <h3 className="font-semibold mb-3">Order Items</h3>
              <div className="space-y-3">
                {order.items.map((item, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm text-secondary-600">{item.quantity}x</span>
                      <Link to={`/products/${item.product}`} className="hover:text-primary-600">
                        {item.name}
                      </Link>
                    </div>
                    <span className="font-medium">{formatCurrency(item.totalPrice)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Details */}
            <div className="p-6 border-b">
              <h3 className="font-semibold mb-3 flex items-center">
                <MapPinIcon className="h-5 w-5 mr-2 text-primary-600" />
                Delivery Details
              </h3>
              <div className="space-y-2">
                <p className="text-sm">
                  <span className="text-secondary-600">Address:</span>{' '}
                  {order.deliveryDetails?.address?.fullAddress || 'N/A'}
                </p>
                <p className="text-sm">
                  <span className="text-secondary-600">Contact:</span>{' '}
                  {order.deliveryDetails?.contactNumber || 'N/A'}
                </p>
                {order.deliveryDetails?.instructions && (
                  <p className="text-sm">
                    <span className="text-secondary-600">Instructions:</span>{' '}
                    {order.deliveryDetails.instructions}
                  </p>
                )}
              </div>
            </div>

            {/* Payment Summary */}
            <div className="p-6">
              <h3 className="font-semibold mb-3 flex items-center">
                <CreditCardIcon className="h-5 w-5 mr-2 text-primary-600" />
                Payment Summary
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-600">Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-600">Delivery Charge</span>
                  <span>{order.deliveryCharge > 0 ? formatCurrency(order.deliveryCharge) : 'Free'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-600">Tax</span>
                  <span>{formatCurrency(order.taxTotal)}</span>
                </div>
                <div className="flex justify-between font-bold pt-2 border-t">
                  <span>Total</span>
                  <span className="text-primary-600">{formatCurrency(order.totalAmount)}</span>
                </div>
                <p className="text-xs text-secondary-500 mt-2">
                  Payment Method: {order.paymentMethod === 'razorpay' ? 'Online Payment' : 'Cash on Delivery'}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              to={`/orders/${order._id}`}
              className="btn-primary"
            >
              Track Order
            </Link>
            <Link
              to="/"
              className="btn-secondary"
            >
              Continue Shopping
            </Link>
            <Link
              to={`/shops/${order.shop._id}`}
              className="btn-outline"
            >
              Visit Shop Again
            </Link>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;