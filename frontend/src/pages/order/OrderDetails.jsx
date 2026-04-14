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
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/24/solid';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { useAuth } from '../../context/AuthContext';
import { downloadBlob, formatCurrency, formatDate, formatRelativeTime, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { ORDER_STATUS, ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS, FULFILLMENT_TYPE } from '../../utils/constants';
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
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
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

  const handleDownloadInvoice = async () => {
    try {
      setDownloadingInvoice(true);
      const response = await paymentsApi.downloadInvoice(id);
      const filename =
        getFilenameFromDisposition(response.headers['content-disposition']) ||
        `invoice-${order.orderNumber}.pdf`;

      downloadBlob(response.data, filename);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to download invoice');
    } finally {
      setDownloadingInvoice(false);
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
  const canCancel = [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING].includes(order.status) && isCustomer;
  const canDownloadInvoice = order.paymentStatus === 'success' || Boolean(order.invoice?.url);

  // Build progress steps based on fulfillment type
  const isPickup = order.fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const deliverySteps = [
    { key: 'requested', label: 'Order Placed', icon: '📝' },
    { key: 'accepted', label: 'Accepted', icon: '✅' },
    { key: 'preparing', label: 'Preparing', icon: '🍳' },
    { key: isPickup ? 'ready_for_pickup' : 'out_for_delivery', label: isPickup ? 'Ready for Pickup' : 'Out for Delivery', icon: isPickup ? '🏪' : '🚚' },
    { key: 'completed', label: 'Completed', icon: isPickup ? '👏' : '🏠' },
  ];
  const rejectedOrCancelled = [ORDER_STATUS.REJECTED, ORDER_STATUS.CANCELLED].includes(order.status);
  const currentStepIndex = deliverySteps.findIndex(s => s.key === order.status);
  const effectiveStep = currentStepIndex === -1 ? -1 : currentStepIndex;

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

            {/* Status Badges & Fulfillment Type */}
            <div className="p-6 border-b">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Order Status</p>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${ORDER_STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-700'}`}>
                    {order.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-secondary-600 mb-1">Fulfillment</p>
                  {isPickup ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                      🏪 Store Pickup
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                      🚚 Home Delivery
                    </span>
                  )}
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
              {canDownloadInvoice && (
                <button
                  onClick={handleDownloadInvoice}
                  disabled={downloadingInvoice}
                  className="px-4 py-2 border border-emerald-600 text-emerald-700 rounded-lg hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                >
                  <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
                  {downloadingInvoice ? 'Downloading...' : 'Download Invoice'}
                </button>
              )}
            </div>
          </motion.div>

          {/* Order Progress Stepper */}
          {!rejectedOrCancelled && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg shadow-sm p-6 mb-6"
            >
              <h2 className="text-xl font-semibold mb-6 flex items-center">
                <TruckIcon className="h-5 w-5 mr-2 text-primary-600" />
                Order Progress
              </h2>

              {/* Stepper */}
              <div className="relative">
                {/* Connector line */}
                <div className="absolute top-5 left-0 right-0 h-0.5 bg-secondary-200" style={{ left: '10%', right: '10%' }} />
                <div
                  className="absolute top-5 h-0.5 bg-primary-500 transition-all duration-700"
                  style={{
                    left: '10%',
                    width: effectiveStep <= 0 ? '0%' : `${(effectiveStep / (deliverySteps.length - 1)) * 80}%`,
                  }}
                />

                <div className="relative z-10 flex justify-between">
                  {deliverySteps.map((step, index) => {
                    const isDone = index < effectiveStep || order.status === ORDER_STATUS.COMPLETED;
                    const isCurrent = index === effectiveStep && order.status !== ORDER_STATUS.COMPLETED;
                    return (
                      <div key={step.key} className="flex flex-col items-center" style={{ width: `${100 / deliverySteps.length}%` }}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-all ${
                          isDone
                            ? 'bg-primary-600 border-primary-600 text-white shadow-md shadow-primary-200'
                            : isCurrent
                              ? 'bg-white border-primary-500 ring-4 ring-primary-100 shadow-sm'
                              : 'bg-white border-secondary-300 text-secondary-400'
                        }`}>
                          {isDone ? <CheckCircleIconSolid className="h-5 w-5" /> : <span>{step.icon}</span>}
                        </div>
                        <p className={`text-xs mt-2 text-center font-medium ${
                          isDone || isCurrent ? 'text-primary-700' : 'text-secondary-400'
                        }`}>
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Current Status Message */}
              <div className="mt-6">
                {order.status === ORDER_STATUS.REQUESTED && (
                  <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-xl text-sm text-yellow-800">
                    ⏳ Waiting for the shop to accept your order...
                  </div>
                )}
                {order.status === ORDER_STATUS.ACCEPTED && (
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-800">
                    ✅ Your order has been accepted! The shop will start preparing it soon.
                  </div>
                )}
                {order.status === ORDER_STATUS.PREPARING && (
                  <div className="p-4 bg-orange-50 border border-orange-100 rounded-xl text-sm text-orange-800">
                    🍳 Your order is being prepared! Hang tight...
                  </div>
                )}
                {order.status === ORDER_STATUS.READY_FOR_PICKUP && (
                  <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-sm text-teal-800 font-medium">
                    🏪 <strong>Your order is ready for pickup!</strong> Please visit the shop to collect it.
                    {order.shop?.address && (
                      <p className="mt-1 text-teal-700 text-xs">{order.shop.address.street}, {order.shop.address.city}</p>
                    )}
                  </div>
                )}
                {order.status === ORDER_STATUS.OUT_FOR_DELIVERY && (
                  <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-sm text-indigo-800 font-medium">
                    🚚 <strong>Your order is on its way!</strong> Estimated arrival: 20-40 minutes.
                  </div>
                )}
                {order.status === ORDER_STATUS.COMPLETED && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-sm text-green-800 font-medium">
                    🎉 Order completed! Thank you for shopping with us.
                  </div>
                )}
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

          {/* Delivery / Pickup Details */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-sm p-6 mb-6"
          >
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              {isPickup ? (
                <BuildingStorefrontIcon className="h-5 w-5 mr-2 text-primary-600" />
              ) : (
                <MapPinIcon className="h-5 w-5 mr-2 text-primary-600" />
              )}
              {isPickup ? 'Pickup Information' : 'Delivery Details'}
            </h2>
            {isPickup ? (
              <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
                <p className="font-semibold text-purple-800">🏪 Store Pickup</p>
                <p className="text-sm text-purple-700 mt-1">
                  {order.shop?.address?.street}, {order.shop?.address?.city} — {order.shop?.address?.state} {order.shop?.address?.pincode}
                </p>
                {order.shop?.contactNumber && (
                  <p className="text-sm text-purple-700 mt-1">
                    <PhoneIcon className="h-4 w-4 inline mr-1" />
                    {order.shop.contactNumber}
                  </p>
                )}
              </div>
            ) : (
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
            )}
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
                Paid via {order.paymentMethod === 'razorpay' ? 'Online Payment' : (isPickup ? 'Cash on Pickup' : 'Cash on Delivery')}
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
