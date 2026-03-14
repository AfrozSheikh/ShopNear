import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeftIcon,
  BuildingStorefrontIcon,
  MapPinIcon,
  PhoneIcon,
  CreditCardIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
  PrinterIcon,
  ShareIcon,
  ChatBubbleLeftIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/24/solid';
import { ordersApi } from '../../api/orders';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, formatRelativeTime } from '../../utils/helpers';
import { ORDER_STATUS, ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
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

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [trackingInfo, setTrackingInfo] = useState(null);

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getOrderById(id);
      setOrder(response.data.order);
      
      // Mock tracking info
      if (response.data.order.status === ORDER_STATUS.ACCEPTED) {
        setTrackingInfo({
          estimatedDelivery: new Date(Date.now() + 45 * 60000),
          currentStatus: 'Preparing your order',
          steps: [
            { label: 'Order Placed', completed: true, time: response.data.order.createdAt },
            { label: 'Order Accepted', completed: true, time: response.data.order.acceptedAt },
            { label: 'Preparing', completed: true, time: new Date() },
            { label: 'Out for Delivery', completed: false },
            { label: 'Delivered', completed: false },
          ],
        });
      }
    } catch (error) {
      toast.error('Failed to load order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelReason) {
      toast.error('Please provide a reason for cancellation');
      return;
    }

    try {
      setCancelling(true);
      await ordersApi.cancelOrder(id, cancelReason);
      toast.success('Order cancelled successfully');
      setShowCancelModal(false);
      fetchOrderDetails();
    } catch (error) {
      toast.error('Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    try {
      const orderData = {
        shopId: order.shop._id,
        items: order.items.map(item => ({
          productId: item.product,
          quantity: item.quantity,
        })),
        paymentMethod: order.paymentMethod,
        deliveryDetails: order.deliveryDetails,
      };

      await ordersApi.createOrder(orderData);
      toast.success('Order placed successfully!');
      navigate('/orders');
    } catch (error) {
      toast.error('Failed to reorder');
    }
  };

  const handleContactShop = () => {
    window.location.href = `tel:${order.shop.contactNumber}`;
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

  const getTimelineIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIconSolid className="h-6 w-6 text-green-500" />;
      case 'current':
        return <ClockIcon className="h-6 w-6 text-blue-500" />;
      default:
        return <div className="h-6 w-6 rounded-full border-2 border-secondary-300"></div>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
              <div className="h-40 bg-secondary-200 rounded"></div>
              <div className="h-60 bg-secondary-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const isCustomer = order.customer._id === user?._id;
  const isShopOwner = user && order.shop && (order.shop.owner === user._id || order.shop.owner?._id === user._id);
  const canCancel = [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED].includes(order.status) && isCustomer;

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-3xl mx-auto">
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-secondary-600 hover:text-primary-600 mb-6"
          >
            <ChevronLeftIcon className="h-5 w-5 mr-1" />
            Back to Orders
          </button>

          {/* Order Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-sm overflow-hidden mb-6"
          >
            <div className="bg-primary-600 text-white p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm opacity-90 mb-1">Order Number</p>
                  <p className="text-2xl font-bold">#{order.orderNumber}</p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handlePrint}
                    className="p-2 text-white hover:bg-primary-700 rounded-lg transition-colors"
                    title="Print"
                  >
                    <PrinterIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={handleShare}
                    className="p-2 text-white hover:bg-primary-700 rounded-lg transition-colors"
                    title="Share"
                  >
                    <ShareIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="flex justify-between mt-4">
                <div>
                  <p className="text-sm opacity-90">Order Date</p>
                  <p className="font-semibold">{formatDate(order.createdAt, 'dd MMM yyyy')}</p>
                </div>
                <div>
                  <p className="text-sm opacity-90">Order Time</p>
                  <p className="font-semibold">{formatDate(order.createdAt, 'hh:mm a')}</p>
                </div>
                <div>
                  <p className="text-sm opacity-90">Total Amount</p>
                  <p className="font-semibold">{formatCurrency(order.totalAmount)}</p>
                </div>
              </div>
            </div>

            {/* Status Badges */}
            <div className="p-6 border-b">
              <div className="flex flex-wrap items-center gap-4">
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
                {order.paymentMethod === 'razorpay' && order.paymentDetails?.razorpayPaymentId && (
                  <div>
                    <p className="text-sm text-secondary-600 mb-1">Payment ID</p>
                    <p className="text-sm font-mono">{order.paymentDetails.razorpayPaymentId}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-6 bg-secondary-50 flex flex-wrap gap-3">
              {canCancel && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Cancel Order
                </button>
              )}
              {order.status === ORDER_STATUS.COMPLETED && isCustomer && (
                <button
                  onClick={handleReorder}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Reorder
                </button>
              )}
              {isCustomer && (
                <button
                  onClick={handleContactShop}
                  className="px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                >
                  Contact Shop
                </button>
              )}
              {isShopOwner && (
                <button
                  onClick={() => window.location.href = `tel:${order.customer.phone}`}
                  className="px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                >
                  Contact Customer
                </button>
              )}
            </div>
          </motion.div>

          {/* Tracking Timeline */}
          {trackingInfo && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg shadow-sm p-6 mb-6"
            >
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <TruckIcon className="h-5 w-5 mr-2 text-primary-600" />
                Tracking Information
              </h2>
              
              <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                <p className="text-blue-700">
                  Estimated delivery: {formatRelativeTime(trackingInfo.estimatedDelivery)}
                </p>
                <p className="text-sm text-blue-600 mt-1">{trackingInfo.currentStatus}</p>
              </div>

              <div className="space-y-4">
                {trackingInfo.steps.map((step, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      {getTimelineIcon(step.completed ? 'completed' : step.current ? 'current' : 'pending')}
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${step.completed ? 'text-secondary-900' : 'text-secondary-400'}`}>
                        {step.label}
                      </p>
                      {step.time && (
                        <p className="text-sm text-secondary-500">
                          {formatDate(step.time, 'hh:mm a')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Shop Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-sm p-6 mb-6"
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-primary-600" />
              Shop Details
            </h2>
            <div className="flex items-start space-x-4">
              <img
                src={getImageUrl(order.shop.images?.[0]?.url)}
                alt={order.shop.name}
                className="w-16 h-16 object-cover rounded-lg"
                onError={handleImgError}
              />
              <div className="flex-1">
                <Link to={`/shops/${order.shop._id}`} className="font-semibold hover:text-primary-600 text-lg">
                  {order.shop.name}
                </Link>
                <p className="text-sm text-secondary-600 mt-1">{order.shop.address?.fullAddress}</p>
                <p className="text-sm text-secondary-600 mt-1">
                  <PhoneIcon className="h-4 w-4 inline mr-1" />
                  {order.shop.contactNumber}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Order Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-sm p-6 mb-6"
          >
            <h2 className="text-xl font-semibold mb-4">Order Items</h2>
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <img
                      src={getImageUrl(item.product?.images?.[0]?.url)}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded-lg"
                      onError={handleImgError}
                    />
                    <span className="text-sm text-secondary-600 w-8">{item.quantity}x</span>
                    <div>
                      <Link 
                        to={`/products/${typeof item.product === 'object' ? item.product._id : item.product}`}
                        className="font-medium hover:text-primary-600"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-secondary-500">{item.unit}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCurrency(item.totalPrice)}</p>
                    {item.mrp > item.price && (
                      <p className="text-xs text-secondary-400 line-through">
                        {formatCurrency(item.mrp * item.quantity)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Delivery Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-sm p-6 mb-6"
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <MapPinIcon className="h-5 w-5 mr-2 text-primary-600" />
              Delivery Details
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-secondary-600">Delivery Address</p>
                {order.deliveryDetails?.address?.street ? (
                  <div>
                    <p className="font-medium">{order.deliveryDetails.address.street}</p>
                    <p className="text-secondary-600">
                      {order.deliveryDetails.address.city}, {order.deliveryDetails.address.state} - {order.deliveryDetails.address.pincode}
                    </p>
                  </div>
                ) : (
                  <p className="font-medium">{order.deliveryDetails?.address?.fullAddress || 'N/A'}</p>
                )}
              </div>
              <div>
                <p className="text-sm text-secondary-600">Contact Number</p>
                <p className="font-medium">{order.deliveryDetails?.contactNumber || 'N/A'}</p>
              </div>
              {order.deliveryDetails?.instructions && (
                <div>
                  <p className="text-sm text-secondary-600">Special Instructions</p>
                  <p className="text-secondary-700 bg-secondary-50 p-3 rounded-lg mt-1">
                    {order.deliveryDetails.instructions}
                  </p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Payment Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white rounded-lg shadow-sm p-6"
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <CreditCardIcon className="h-5 w-5 mr-2 text-primary-600" />
              Payment Summary
            </h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-secondary-600">Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-600">Delivery Charge</span>
                <span>{order.deliveryCharge > 0 ? formatCurrency(order.deliveryCharge) : 'Free'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-600">Tax</span>
                <span>{formatCurrency(order.taxTotal)}</span>
              </div>
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span>
                <span className="text-primary-600">{formatCurrency(order.totalAmount)}</span>
              </div>
              <p className="text-sm text-secondary-500 mt-2">
                Paid via {order.paymentMethod === 'razorpay' ? 'Online Payment' : 'Cash on Delivery'}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg max-w-md w-full p-6"
          >
            <h3 className="text-xl font-bold mb-4">Cancel Order</h3>
            <p className="text-secondary-600 mb-4">
              Are you sure you want to cancel this order? This action cannot be undone.
            </p>
            
            <label className="block text-sm font-medium text-secondary-700 mb-2">
              Reason for cancellation *
            </label>
            <select
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="input-field mb-4"
            >
              <option value="">Select a reason</option>
              <option value="changed_mind">Changed my mind</option>
              <option value="found_cheaper">Found cheaper elsewhere</option>
              <option value="delivery_time">Delivery time too long</option>
              <option value="wrong_item">Ordered wrong item</option>
              <option value="other">Other</option>
            </select>

            {cancelReason === 'other' && (
              <input
                type="text"
                placeholder="Please specify"
                className="input-field mb-4"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            )}

            <div className="flex space-x-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 btn-secondary"
              >
                No, Keep Order
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={cancelling || !cancelReason}
                className="flex-1 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default OrderDetails;