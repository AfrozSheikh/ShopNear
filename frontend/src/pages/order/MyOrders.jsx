import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingBagIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
  EyeIcon,
  StarIcon,
  CreditCardIcon,
  BanknotesIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { downloadBlob, formatCurrency, formatDate, formatRelativeTime, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { ORDER_STATUS, ORDER_STATUS_COLORS, FULFILLMENT_TYPE, ORDER_TYPE } from '../../utils/constants';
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

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    completed: 0,
    cancelled: 0,
  });

  useEffect(() => {
    fetchOrders();
  }, [activeTab]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: 50,
      };

      if (activeTab === 'cancelled') {
        params.status = 'cancelled,rejected';
      } else if (activeTab === 'active') {
        params.status = 'accepted,preparing,ready_for_pickup,out_for_delivery';
      } else if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const response = await ordersApi.getMyOrders(params);
      setOrders(response.data.orders);
      
      // Calculate stats
      const total = response.data.pagination.total;
      const pending = response.data.orders.filter(o => 
        [ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.PREPARING,
         ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.OUT_FOR_DELIVERY].includes(o.status)
      ).length;
      const completed = response.data.orders.filter(o => o.status === ORDER_STATUS.COMPLETED).length;
      const cancelled = response.data.orders.filter(o => 
        [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED].includes(o.status)
      ).length;

      setStats({ total, pending, completed, cancelled });
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case ORDER_STATUS.REQUESTED:
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
      case ORDER_STATUS.ACCEPTED:
        return <CheckCircleIcon className="h-5 w-5 text-blue-500" />;
      case ORDER_STATUS.PREPARING:
        return <span className="text-xl leading-none">🍳</span>;
      case ORDER_STATUS.READY_FOR_PICKUP:
        return <span className="text-xl leading-none">🏪</span>;
      case ORDER_STATUS.OUT_FOR_DELIVERY:
        return <TruckIcon className="h-5 w-5 text-indigo-500" />;
      case ORDER_STATUS.COMPLETED:
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case ORDER_STATUS.REJECTED:
      case ORDER_STATUS.CANCELLED:
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      [ORDER_STATUS.REQUESTED]: 'Pending',
      [ORDER_STATUS.ACCEPTED]: 'Accepted',
      [ORDER_STATUS.PREPARING]: '🍳 Being Prepared',
      [ORDER_STATUS.READY_FOR_PICKUP]: '🏪 Ready for Pickup',
      [ORDER_STATUS.OUT_FOR_DELIVERY]: '🚚 Out for Delivery',
      [ORDER_STATUS.COMPLETED]: 'Completed',
      [ORDER_STATUS.CANCELLED]: 'Cancelled',
      [ORDER_STATUS.REJECTED]: 'Rejected',
    };
    return labels[status] || status;
  };

  const handleRateOrder = (orderId) => {
    // Navigate to rating page or open modal
    toast.success('Rating feature coming soon!');
  };

  const handleReorder = async (order) => {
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
      fetchOrders();
    } catch (error) {
      toast.error('Failed to reorder');
    }
  };

  const handleCancelOrder = async (orderId) => {
    const reason = prompt('Please tell us why you want to cancel:');
    if (!reason) return;
    try {
      await ordersApi.cancelOrder(orderId, reason);
      toast.success('Order cancelled successfully');
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel order');
    }
  };

  const handleDownloadInvoice = async (order) => {
    try {
      setDownloadingInvoiceId(order._id);
      const response = await paymentsApi.downloadInvoice(order._id);
      const filename =
        getFilenameFromDisposition(response.headers['content-disposition']) ||
        `invoice-${order.orderNumber}.pdf`;

      downloadBlob(response.data, filename);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to download invoice');
    } finally {
      setDownloadingInvoiceId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse space-y-6">
              <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
              <div className="grid grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-20 bg-secondary-200 rounded"></div>
                ))}
              </div>
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-32 bg-secondary-200 rounded"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">My Orders</h1>
            <p className="text-secondary-600">
              Track and manage your orders
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Total Orders</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-4 bg-yellow-50 border-yellow-100"
            >
              <p className="text-sm text-yellow-600 mb-1">Pending</p>
              <p className="text-2xl font-bold text-yellow-700">{stats.pending}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-4 bg-green-50 border-green-100"
            >
              <p className="text-sm text-green-600 mb-1">Completed</p>
              <p className="text-2xl font-bold text-green-700">{stats.completed}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-4 bg-red-50 border-red-100"
            >
              <p className="text-sm text-red-600 mb-1">Cancelled</p>
              <p className="text-2xl font-bold text-red-700">{stats.cancelled}</p>
            </motion.div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm mb-6">
            <div className="border-b">
              <nav className="flex space-x-1 px-4 overflow-x-auto">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'requested', label: 'Pending' },
                  { id: 'active', label: 'In Progress' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'cancelled', label: 'Cancelled' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-4 px-3 border-b-2 font-medium whitespace-nowrap capitalize transition-colors text-sm ${
                      activeTab === tab.id
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-secondary-500 hover:text-secondary-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Orders List */}
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <ShoppingBagIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No orders found</h3>
              <p className="text-secondary-600 mb-6">
                {activeTab === 'all' 
                  ? "You haven't placed any orders yet"
                  : `No ${activeTab} orders found`}
              </p>
              <Link to="/" className="btn-primary inline-flex items-center">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order, index) => (
                <motion.div
                  key={order._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Order Header */}
                  <div className="p-4 bg-secondary-50 border-b flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      {getStatusIcon(order.status)}
                      <div>
                        <p className="text-sm text-secondary-600">Order #{order.orderNumber}</p>
                        <p className="text-xs text-secondary-500">
                          Placed {formatRelativeTime(order.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 flex-wrap gap-2">
                      {order.fulfillmentType === FULFILLMENT_TYPE.PICKUP ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
                          🏪 Pickup
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          🚚 Delivery
                        </span>
                      )}
                      {order.orderType === ORDER_TYPE.LIST && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-gradient-to-r from-purple-100 to-primary-100 text-purple-800 border border-purple-300">
                          📋 List
                        </span>
                      )}
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${ORDER_STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-700'}`}>
                        {getStatusLabel(order.status)}
                      </span>
                      <span className="font-bold text-primary-600">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Shop Info */}
                  <div className="p-4 border-b">
                    <Link 
                      to={`/shops/${order.shop._id}`}
                      className="flex items-center space-x-3 hover:text-primary-600"
                    >
                      <img
                        src={getImageUrl(order.shop.images?.[0]?.url)}
                        alt={order.shop.name}
                        className="w-10 h-10 object-cover rounded-lg"
                        onError={handleImgError}
                      />
                      <div>
                        <p className="font-semibold">{order.shop.name}</p>
                        <p className="text-xs text-secondary-500">{order.shop.address?.city}</p>
                      </div>
                    </Link>
                  </div>

                  {/* Order Items Preview + Payment */}
                  <div className="p-4 border-b">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-secondary-500">Items</span>
                      {order.paymentMethod === 'razorpay' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-800">
                          <CreditCardIcon className="h-3.5 w-3.5" />
                          Paid Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">
                          <BanknotesIcon className="h-3.5 w-3.5" />
                          Cash on Delivery
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {order.items.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-secondary-600">
                            {item.quantity}x {item.name}
                          </span>
                          <span>{formatCurrency(item.totalPrice)}</span>
                        </div>
                      ))}
                      {order.items.length > 2 && (
                        <p className="text-xs text-secondary-500">
                          +{order.items.length - 2} more items
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Order Footer */}
                  <div className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      {order.status === ORDER_STATUS.COMPLETED && !order.isRated && (
                        <button
                          onClick={() => handleRateOrder(order._id)}
                          className="flex items-center space-x-1 text-yellow-600 hover:text-yellow-700"
                        >
                          <StarIcon className="h-4 w-4" />
                          <span className="text-sm">Rate Order</span>
                        </button>
                      )}
                      {order.status === ORDER_STATUS.COMPLETED && order.isRated && (
                        <div className="flex items-center space-x-1 text-green-600">
                          <StarIconSolid className="h-4 w-4" />
                          <span className="text-sm">Rated</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-3">
                      {(order.paymentStatus === 'success' || order.invoice?.url) && (
                        <button
                          onClick={() => handleDownloadInvoice(order)}
                          disabled={downloadingInvoiceId === order._id}
                          className="inline-flex items-center space-x-1 text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                          title="Download invoice"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4" />
                          <span className="text-sm">
                            {downloadingInvoiceId === order._id ? 'Downloading...' : 'Invoice'}
                          </span>
                        </button>
                      )}
                      {[ORDER_STATUS.REQUESTED, ORDER_STATUS.ACCEPTED].includes(order.status) && (
                        <button
                          onClick={() => handleCancelOrder(order._id)}
                          className="text-sm text-red-600 hover:text-red-700 font-medium"
                        >
                          Cancel Order
                        </button>
                      )}
                      {order.status === ORDER_STATUS.COMPLETED && (
                        <button
                          onClick={() => handleReorder(order)}
                          className="text-sm text-primary-600 hover:text-primary-700"
                        >
                          Reorder
                        </button>
                      )}
                      <Link
                        to={`/orders/${order._id}`}
                        className="inline-flex items-center space-x-1 text-primary-600 hover:text-primary-700"
                      >
                        <EyeIcon className="h-4 w-4" />
                        <span className="text-sm">View Details</span>
                      </Link>
                    </div>
                  </div>

                  {/* Fulfillment Status Banner */}
                  {order.status === ORDER_STATUS.PREPARING && (
                    <div className="px-4 pb-4">
                      <div className="bg-orange-50 border border-orange-100 p-3 rounded-lg flex items-center space-x-2">
                        <span className="text-xl">🍳</span>
                        <p className="text-sm text-orange-700 font-medium">Your order is being prepared</p>
                      </div>
                    </div>
                  )}
                  {order.status === ORDER_STATUS.ACCEPTED && (
                    <div className="px-4 pb-4">
                      <div className="bg-blue-50 p-3 rounded-lg flex items-center space-x-2">
                        <CheckCircleIcon className="h-4 w-4 text-blue-600" />
                        <p className="text-sm text-blue-700">
                          Your order has been accepted and will be prepared soon
                        </p>
                      </div>
                    </div>
                  )}
                  {order.status === ORDER_STATUS.OUT_FOR_DELIVERY && (
                    <div className="px-4 pb-4">
                      <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg flex items-center space-x-2">
                        <TruckIcon className="h-4 w-4 text-indigo-600" />
                        <p className="text-sm text-indigo-700 font-medium">🚚 Your order is out for delivery!</p>
                      </div>
                    </div>
                  )}
                  {order.status === ORDER_STATUS.READY_FOR_PICKUP && (
                    <div className="px-4 pb-4">
                      <div className="bg-teal-50 border border-teal-100 p-3 rounded-lg flex items-center space-x-2">
                        <span className="text-xl">🏪</span>
                        <p className="text-sm text-teal-700 font-medium">Your order is ready! Visit the shop to collect it.</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyOrders;
