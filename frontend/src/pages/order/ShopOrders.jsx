import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShoppingBagIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
  EyeIcon,
  CheckIcon,
  XMarkIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  MapPinIcon,
  CreditCardIcon,
  BanknotesIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, formatRelativeTime } from '../../utils/helpers';
import { ORDER_STATUS, ORDER_STATUS_COLORS } from '../../utils/constants';
import toast from 'react-hot-toast';

const ShopOrders = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [orders, setOrders] = useState([]);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [activeTab, setActiveTab] = useState('requested'); // Default to pending (requested) orders
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    fromDate: '',
    toDate: '',
  });

  const [stats, setStats] = useState({
    total: 0,
    requested: 0,
    accepted: 0,
    completed: 0,
    revenue: 0,
  });

  useEffect(() => {
    fetchShopDetails();
    fetchOrders();
  }, [shopId, filters, activeTab]);

  const fetchShopDetails = async () => {
    try {
      const response = await shopsApi.getShopById(shopId);
      setShop(response.data.shop);
    } catch (error) {
      console.error('Failed to fetch shop details');
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: 100,
        ...filters,
        search: searchTerm,
      };

      if (activeTab === 'cancelled') {
        params.status = 'cancelled,rejected';
      } else if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const response = await ordersApi.getShopOrders(shopId, params);
      setOrders(response.data.orders);
      
      // Calculate stats
      const total = response.data.orders.length;
      const requested = response.data.orders.filter(o => o.status === ORDER_STATUS.REQUESTED).length;
      const accepted = response.data.orders.filter(o => o.status === ORDER_STATUS.ACCEPTED).length;
      const completed = response.data.orders.filter(o => o.status === ORDER_STATUS.COMPLETED).length;
      const revenue = response.data.orders
        .filter(o => o.status === ORDER_STATUS.COMPLETED)
        .reduce((sum, o) => sum + o.totalAmount, 0);

      setStats({ total, requested, accepted, completed, revenue });
    } catch (error) {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      setProcessingId(orderId);
      await ordersApi.acceptOrder(orderId, shopId);
      toast.success('Order accepted successfully');
      fetchOrders();
    } catch (error) {
      toast.error('Failed to accept order');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectOrder = async (orderId) => {
    const reason = prompt('Please provide reason for rejection:');
    if (!reason) return;

    try {
      setProcessingId(orderId);
      await ordersApi.rejectOrder(orderId, shopId, reason);
      toast.success('Order rejected');
      fetchOrders();
    } catch (error) {
      toast.error('Failed to reject order');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCompleteOrder = async (orderId) => {
    try {
      setProcessingId(orderId);
      await ordersApi.completeOrder(orderId, shopId);
      toast.success('Order completed successfully');
      fetchOrders();
    } catch (error) {
      toast.error('Failed to complete order');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status) => {
    const colors = {
      [ORDER_STATUS.REQUESTED]: 'bg-yellow-100 text-yellow-800',
      [ORDER_STATUS.ACCEPTED]: 'bg-blue-100 text-blue-800',
      [ORDER_STATUS.REJECTED]: 'bg-red-100 text-red-800',
      [ORDER_STATUS.COMPLETED]: 'bg-green-100 text-green-800',
      [ORDER_STATUS.CANCELLED]: 'bg-gray-100 text-gray-800',
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const isShopOwner = user && shop && (user._id === shop.owner || user._id === shop.owner?._id);

  if (!isShopOwner) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom text-center">
          <h1 className="text-2xl font-bold text-red-600">Access Denied</h1>
          <p className="text-secondary-600 mt-2">You don't have permission to view this page.</p>
          <button onClick={() => navigate(-1)} className="btn-primary mt-4">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {[1, 2, 3, 4, 5].map(i => (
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
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Shop Orders</h1>
            <p className="text-secondary-600">
              {shop?.name} - Manage and track customer orders
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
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
              <p className="text-2xl font-bold text-yellow-700">{stats.requested}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-4 bg-blue-50 border-blue-100"
            >
              <p className="text-sm text-blue-600 mb-1">Accepted</p>
              <p className="text-2xl font-bold text-blue-700">{stats.accepted}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-4 bg-green-50 border-green-100"
            >
              <p className="text-sm text-green-600 mb-1">Completed</p>
              <p className="text-2xl font-bold text-green-700">{stats.completed}</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Revenue</p>
              <p className="text-2xl font-bold text-primary-600">{formatCurrency(stats.revenue)}</p>
            </motion.div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm mb-6 overflow-hidden">
            <div className="border-b overflow-x-auto">
              <nav className="flex space-x-6 sm:space-x-8 px-4 sm:px-6 min-w-max">
                {[
                  { id: 'all', label: 'All Orders' },
                  { id: 'requested', label: 'Pending Action' },
                  { id: 'accepted', label: 'Processing' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'cancelled', label: 'Cancelled/Rejected' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setFilters({ ...filters, status: '' });
                    }}
                    className={`py-4 px-2 border-b-2 font-medium capitalize transition-colors whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-secondary-500 hover:text-secondary-700'
                    }`}
                  >
                    {tab.label}
                    {tab.id === 'requested' && stats.requested > 0 && (
                      <span className="ml-2 bg-yellow-100 text-yellow-800 py-0.5 px-2.5 rounded-full text-xs">
                        {stats.requested}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow-sm mb-6">
            <div className="p-4 border-b">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by order number or customer..."
                    className="w-full px-4 py-2 pl-10 border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-secondary-400" />
                </div>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="px-4 py-2 border border-secondary-300 rounded-lg hover:bg-secondary-50 flex items-center"
                >
                  <FunnelIcon className="h-5 w-5 mr-2" />
                  Filters
                  <ChevronDownIcon className={`h-4 w-4 ml-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="p-4 border-b">
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Status
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) => {
                        setFilters({ ...filters, status: e.target.value });
                        if (e.target.value) setActiveTab('all');
                      }}
                      className="input-field"
                    >
                      <option value="">All Status</option>
                      {Object.values(ORDER_STATUS).map(status => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      From Date
                    </label>
                    <input
                      type="date"
                      value={filters.fromDate}
                      onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      To Date
                    </label>
                    <input
                      type="date"
                      value={filters.toDate}
                      onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Orders List */}
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <ShoppingBagIcon className="h-16 w-16 text-secondary-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No orders found</h3>
              <p className="text-secondary-600">
                {searchTerm || filters.status || filters.fromDate
                  ? 'Try adjusting your filters'
                  : 'No orders have been placed yet'}
              </p>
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
                      <div>
                        <p className="text-sm text-secondary-600">Order #{order.orderNumber}</p>
                        <p className="text-xs text-secondary-500">
                          Placed {formatRelativeTime(order.createdAt)}
                        </p>
                      </div>
                      {getStatusBadge(order.status)}
                    </div>
                    <div className="flex items-center space-x-4">
                      <span className="font-bold text-primary-600">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      <Link
                        to={`/orders/${order._id}`}
                        className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </Link>
                    </div>
                  </div>

                  {/* Customer Info & Payment */}
                  <div className="p-4 border-b">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{order.customer?.fullName}</p>
                        <p className="text-sm text-secondary-600">{order.customer?.email}</p>
                        <p className="text-sm text-secondary-600">{order.customer?.phone}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        {order.paymentMethod === 'razorpay' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            <CreditCardIcon className="h-4 w-4" />
                            PAID ONLINE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            <BanknotesIcon className="h-4 w-4" />
                            CASH ON DELIVERY
                          </span>
                        )}
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          order.paymentStatus === 'success'
                            ? 'bg-green-100 text-green-700'
                            : order.paymentStatus === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          Payment: {order.paymentStatus?.charAt(0).toUpperCase() + order.paymentStatus?.slice(1)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Delivery Address */}
                  {order.deliveryDetails?.address && (
                    <div className="p-4 border-b bg-blue-50/50">
                      <div className="flex items-start space-x-2">
                        <MapPinIcon className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">Delivery Address</p>
                          <p className="text-sm text-secondary-700">
                            {order.deliveryDetails.address.street || order.deliveryDetails.address.fullAddress}
                          </p>
                          {order.deliveryDetails.address.city && (
                            <p className="text-sm text-secondary-500">
                              {order.deliveryDetails.address.city}, {order.deliveryDetails.address.state} - {order.deliveryDetails.address.pincode}
                            </p>
                          )}
                          {order.deliveryDetails.contactNumber && (
                            <p className="text-sm text-secondary-500 mt-1">
                              📞 {order.deliveryDetails.contactNumber}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Order Items Preview */}
                  <div className="p-4 border-b">
                    <div className="space-y-2">
                      {order.items.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-secondary-600">
                            {item.quantity}x {item.name}
                          </span>
                          <span>{formatCurrency(item.totalPrice)}</span>
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <p className="text-xs text-secondary-500">
                          +{order.items.length - 3} more items
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {order.status === ORDER_STATUS.REQUESTED && (
                    <div className="p-4 bg-yellow-50 flex flex-wrap gap-3">
                      <button
                        onClick={() => handleAcceptOrder(order._id)}
                        disabled={processingId === order._id}
                        className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        <CheckIcon className="h-4 w-4 mr-2" />
                        Accept Order
                      </button>
                      <button
                        onClick={() => handleRejectOrder(order._id)}
                        disabled={processingId === order._id}
                        className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                      >
                        <XMarkIcon className="h-4 w-4 mr-2" />
                        Reject Order
                      </button>
                    </div>
                  )}

                  {order.status === ORDER_STATUS.ACCEPTED && (
                    <div className="p-4 bg-blue-50">
                      <button
                        onClick={() => handleCompleteOrder(order._id)}
                        disabled={processingId === order._id}
                        className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        <CheckCircleIcon className="h-4 w-4 mr-2" />
                        Mark as Completed
                      </button>
                    </div>
                  )}

                  {/* Delivery Info */}
                  {order.status === ORDER_STATUS.ACCEPTED && (
                    <div className="px-4 pb-4">
                      <div className="bg-blue-50 p-3 rounded-lg flex items-center space-x-2">
                        <TruckIcon className="h-4 w-4 text-blue-600" />
                        <p className="text-sm text-blue-700">
                          Estimated delivery: 30-45 minutes
                        </p>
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

export default ShopOrders;