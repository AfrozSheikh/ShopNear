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
  CurrencyRupeeIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { paymentsApi } from '../../api/payments';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { downloadBlob, formatCurrency, formatDate, formatRelativeTime, getFilenameFromDisposition, parseError } from '../../utils/helpers';
import { ORDER_STATUS, ORDER_STATUS_COLORS, FULFILLMENT_TYPE, ORDER_TYPE } from '../../utils/constants';
import toast from 'react-hot-toast';

const ShopOrders = () => {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [orders, setOrders] = useState([]);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState(null);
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
    preparing: 0,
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
      } else if (activeTab === 'active') {
        params.status = 'accepted,preparing,ready_for_pickup,out_for_delivery';
      } else if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const response = await ordersApi.getShopOrders(shopId, params);
      setOrders(response.data.orders);
      
      // Calculate stats
      const total = response.data.orders.length;
      const requested = response.data.orders.filter(o => o.status === ORDER_STATUS.REQUESTED).length;
      const accepted = response.data.orders.filter(o => o.status === ORDER_STATUS.ACCEPTED).length;
      const preparing = response.data.orders.filter(o =>
        [ORDER_STATUS.PREPARING, ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.OUT_FOR_DELIVERY].includes(o.status)
      ).length;
      const completed = response.data.orders.filter(o => o.status === ORDER_STATUS.COMPLETED).length;
      const revenue = response.data.orders
        .filter(o => o.status === ORDER_STATUS.COMPLETED)
        .reduce((sum, o) => sum + o.totalAmount, 0);

      setStats({ total, requested, accepted, preparing, completed, revenue });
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

  const handleUpdateFulfillmentStatus = async (orderId, newStatus) => {
    const statusLabels = {
      preparing: 'Started preparing',
      ready_for_pickup: 'Marked ready for pickup',
      out_for_delivery: 'Marked out for delivery',
      completed: 'Order completed',
    };
    try {
      setProcessingId(orderId);
      await ordersApi.updateFulfillmentStatus(orderId, shopId, newStatus);
      toast.success(statusLabels[newStatus] || 'Status updated');
      fetchOrders();
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to update status');
    } finally {
      setProcessingId(null);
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

  const getStatusBadge = (status) => {
    const config = {
      [ORDER_STATUS.REQUESTED]: { cls: 'bg-yellow-50 text-yellow-700 border-yellow-200', label: 'Pending' },
      [ORDER_STATUS.ACCEPTED]: { cls: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Accepted' },
      [ORDER_STATUS.PREPARING]: { cls: 'bg-orange-50 text-orange-700 border-orange-200', label: '🍳 Preparing' },
      [ORDER_STATUS.READY_FOR_PICKUP]: { cls: 'bg-teal-50 text-teal-700 border-teal-200', label: '🏪 Ready for Pickup' },
      [ORDER_STATUS.OUT_FOR_DELIVERY]: { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', label: '🚚 Out for Delivery' },
      [ORDER_STATUS.REJECTED]: { cls: 'bg-red-50 text-red-700 border-red-200', label: 'Rejected' },
      [ORDER_STATUS.COMPLETED]: { cls: 'bg-green-50 text-green-700 border-green-200', label: '✓ Completed' },
      [ORDER_STATUS.CANCELLED]: { cls: 'bg-secondary-100 text-secondary-700 border-secondary-200', label: 'Cancelled' },
    };
    const { cls, label } = config[status] || { cls: 'bg-gray-50 text-gray-700 border-gray-200', label: status };
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold border uppercase tracking-wider ${cls}`}>
        {label}
      </span>
    );
  };

  const getFulfillmentBadge = (order) => {
    if (order.fulfillmentType === FULFILLMENT_TYPE.PICKUP) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
          🏪 Pickup
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
        🚚 Delivery
      </span>
    );
  };

  const getOrderTypeBadge = (order) => {
    if (order.orderType === ORDER_TYPE.LIST) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-gradient-to-r from-purple-100 to-primary-100 text-purple-800 border border-purple-300">
          📋 List Order
        </span>
      );
    }
    return null;
  };

  const isShopOwner = user && shop && (user._id === shop.owner || user._id === shop.owner?._id);

  if (!isShopOwner) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-white/80 backdrop-blur-xl p-10 rounded-3xl shadow-xl border border-red-100 text-center max-w-md">
          <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircleIcon className="h-10 w-10 text-red-500" />
          </div>
          <h1 className="text-3xl font-extrabold text-red-600 mb-3">Access Denied</h1>
          <p className="text-secondary-600 mb-8 max-w-sm mx-auto">
            You don't have permission to view these orders.
          </p>
          <button 
            onClick={() => navigate(-1)} 
            className="w-full py-3.5 px-6 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-sm shadow-red-600/20"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="animate-pulse space-y-8">
          <div className="h-10 bg-secondary-200 rounded w-1/3"></div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-32 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
          <div className="h-16 bg-secondary-200 rounded-2xl"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-secondary-200 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold tracking-tight text-secondary-900 mb-2">Shop Orders</h1>
        <p className="text-secondary-500 text-sm">
          {shop?.name} - Manage and track customer orders
        </p>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-5 gap-4"
      >
        <div className="bg-white/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-secondary-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider">Total Orders</p>
             <div className="bg-secondary-50 p-2 rounded-xl group-hover:bg-secondary-100 transition-colors hidden sm:block"><ShoppingBagIcon className="h-5 w-5 text-secondary-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-secondary-900">{stats.total}</p>
        </div>

        <div className="bg-yellow-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-yellow-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-yellow-600 uppercase tracking-wider">Pending</p>
             <div className="bg-yellow-100 p-2 rounded-xl group-hover:bg-yellow-200 transition-colors hidden sm:block"><ClockIcon className="h-5 w-5 text-yellow-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-yellow-700">{stats.requested}</p>
        </div>

        <div className="bg-blue-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-blue-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Accepted</p>
             <div className="bg-blue-100 p-2 rounded-xl group-hover:bg-blue-200 transition-colors hidden sm:block"><CheckIcon className="h-5 w-5 text-blue-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-blue-700">{stats.accepted}</p>
        </div>

        <div className="bg-green-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-green-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-green-600 uppercase tracking-wider">Completed</p>
             <div className="bg-green-100 p-2 rounded-xl group-hover:bg-green-200 transition-colors hidden sm:block"><CheckCircleIcon className="h-5 w-5 text-green-600" /></div>
          </div>
          <p className="text-2xl md:text-3xl font-extrabold text-green-700">{stats.completed}</p>
        </div>

        <div className="col-span-2 md:col-span-1 bg-emerald-50/80 backdrop-blur-xl p-5 md:p-6 rounded-2xl shadow-sm border border-emerald-100 hover:-translate-y-1 transition-transform group">
          <div className="flex items-center justify-between mb-3">
             <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Revenue</p>
             <div className="bg-emerald-100 p-2 rounded-xl group-hover:bg-emerald-200 transition-colors hidden sm:block"><CurrencyRupeeIcon className="h-5 w-5 text-emerald-600" /></div>
          </div>
          <p className="text-xl md:text-2xl font-extrabold text-emerald-700 truncate" title={formatCurrency(stats.revenue)}>
            {formatCurrency(stats.revenue)}
          </p>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="bg-white/60 backdrop-blur-md rounded-2xl p-1.5 shadow-sm border border-secondary-100 overflow-x-auto no-scrollbar mb-6">
        <nav className="flex space-x-2 min-w-max">
          {[
            { id: 'all', label: 'All Orders' },
            { id: 'requested', label: 'Pending Action' },
            { id: 'active', label: 'In Progress' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled / Rejected' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setFilters({ ...filters, status: '' });
              }}
              className={`py-2 px-5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center ${
                activeTab === tab.id
                  ? 'bg-white text-primary-600 shadow-sm border border-secondary-100'
                  : 'text-secondary-500 hover:text-secondary-800 hover:bg-white/50 border border-transparent'
              }`}
            >
              {tab.label}
              {tab.id === 'requested' && stats.requested > 0 && (
                <span className={`ml-2 py-0.5 px-2.5 rounded-full text-xs font-bold ${activeTab === tab.id ? 'bg-primary-100 text-primary-700' : 'bg-yellow-100 text-yellow-800'}`}>
                  {stats.requested}
                </span>
              )}
              {tab.id === 'active' && (stats.accepted + stats.preparing) > 0 && (
                <span className={`ml-2 py-0.5 px-2.5 rounded-full text-xs font-bold ${activeTab === tab.id ? 'bg-primary-100 text-primary-700' : 'bg-blue-100 text-blue-800'}`}>
                  {stats.accepted + stats.preparing}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Search and Filters */}
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-sm border border-secondary-100 overflow-hidden mb-6">
        <div className="p-4 border-b border-secondary-100 bg-secondary-50/50">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by order number or customer..."
                className="w-full px-4 py-2.5 pl-11 bg-white border border-secondary-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-shadow"
              />
              <MagnifyingGlassIcon className="absolute left-4 top-3 h-5 w-5 text-secondary-400" />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-5 py-2.5 bg-white border border-secondary-200 text-secondary-700 font-semibold rounded-xl hover:bg-secondary-50 hover:text-secondary-900 transition-colors flex items-center justify-center whitespace-nowrap"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
              <ChevronDownIcon className={`h-4 w-4 ml-2 transition-transform duration-300 ${showFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="p-4 border-b border-secondary-100"
          >
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-bold text-secondary-700 mb-2">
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
                <label className="block text-sm font-bold text-secondary-700 mb-2">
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
                <label className="block text-sm font-bold text-secondary-700 mb-2">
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
          </motion.div>
        )}
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white/80 backdrop-blur-xl p-16 rounded-2xl border border-secondary-100 shadow-sm text-center flex flex-col items-center justify-center"
        >
          <div className="bg-primary-50 p-6 rounded-full border-4 border-primary-100 mb-6">
            <ShoppingBagIcon className="h-16 w-16 text-primary-500 mx-auto" />
          </div>
          <h3 className="text-2xl font-bold text-secondary-900 mb-2">No orders found</h3>
          <p className="text-secondary-500 max-w-sm mx-auto">
            {searchTerm || filters.status || filters.fromDate
              ? "We couldn't find any orders matching your filters."
              : "When customers place orders, they will appear here."}
          </p>
        </motion.div>
      ) : (
        <div className="space-y-5">
          {orders.map((order, index) => (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 relative group"
            >
              <div className="absolute inset-y-0 left-0 w-1 bg-primary-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              {/* Order Header */}
              <div className="p-4 sm:p-5 bg-secondary-50/50 border-b border-secondary-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                       <p className="text-sm font-bold text-secondary-900 bg-white px-2.5 py-1 rounded-md border border-secondary-200 shadow-sm font-mono">#{order.orderNumber}</p>
                       {getStatusBadge(order.status)}
                       {getFulfillmentBadge(order)}
                       {getOrderTypeBadge(order)}
                    </div>
                    <p className="text-xs font-semibold text-secondary-500 mt-2 flex items-center">
                      <ClockIcon className="w-3.5 h-3.5 mr-1" />
                      Placed {formatRelativeTime(order.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4 ml-auto">
                  <span className="text-xl font-extrabold text-primary-600">
                    {formatCurrency(order.totalAmount)}
                  </span>
                  {(order.paymentStatus === 'success' || order.invoice?.url) && (
                    <button
                      onClick={() => handleDownloadInvoice(order)}
                      disabled={downloadingInvoiceId === order._id}
                      className="p-2.5 bg-white border border-emerald-200 text-emerald-700 hover:text-emerald-800 hover:border-emerald-300 hover:bg-emerald-50 rounded-xl transition-all shadow-sm disabled:opacity-50"
                      title={downloadingInvoiceId === order._id ? 'Downloading invoice' : 'Download invoice'}
                    >
                      <ArrowDownTrayIcon className="h-5 w-5" />
                    </button>
                  )}
                  <Link
                    to={`/orders/${order._id}`}
                    className="p-2.5 bg-white border border-secondary-200 text-secondary-700 hover:text-primary-600 hover:border-primary-200 hover:bg-primary-50 rounded-xl transition-all shadow-sm"
                    title="View details"
                  >
                    <EyeIcon className="h-5 w-5" />
                  </Link>
                </div>
              </div>

              {/* Customer Info & Payment */}
              <div className="p-4 sm:p-5 border-b border-secondary-100">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="font-extrabold text-secondary-900 text-lg">{order.customer?.fullName}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-sm font-medium text-secondary-500">
                       <span className="flex items-center">📧 {order.customer?.email}</span>
                       <span className="flex items-center">📞 {order.customer?.phone}</span>
                    </div>
                  </div>
                  <div className="flex flex-col sm:items-end gap-2">
                    {order.paymentMethod === 'razorpay' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-blue-100/80 text-blue-800 border border-blue-200">
                        <CreditCardIcon className="h-4 w-4" />
                        PAID ONLINE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-100/80 text-amber-800 border border-amber-200">
                        <BanknotesIcon className="h-4 w-4" />
                        CASH ON DELIVERY
                      </span>
                    )}
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      order.paymentStatus === 'success'
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : order.paymentStatus === 'pending'
                        ? 'bg-yellow-50 border-yellow-200 text-yellow-700'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}>
                      Payment: {order.paymentStatus?.charAt(0).toUpperCase() + order.paymentStatus?.slice(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              {order.deliveryDetails?.address && (
                <div className="p-4 sm:p-5 border-b border-secondary-100 bg-indigo-50/30">
                  <div className="flex items-start space-x-3">
                    <div className="bg-indigo-100 p-1.5 rounded-lg mt-0.5">
                       <MapPinIcon className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-1">Delivery Address</p>
                      <p className="text-sm font-medium text-secondary-800">
                        {order.deliveryDetails.address.street || order.deliveryDetails.address.fullAddress}
                      </p>
                      {order.deliveryDetails.address.city && (
                        <p className="text-sm text-secondary-500 mt-0.5">
                          {order.deliveryDetails.address.city}, {order.deliveryDetails.address.state} - {order.deliveryDetails.address.pincode}
                        </p>
                      )}
                      {order.deliveryDetails.contactNumber && (
                        <p className="text-sm font-semibold text-secondary-600 mt-1.5">
                          📞 {order.deliveryDetails.contactNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Order Items Preview */}
              <div className="p-4 sm:p-5 border-b border-secondary-100 bg-white">
                <div className="space-y-3">
                  {order.items.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-sm">
                      <div className="flex items-center space-x-3">
                         <span className="bg-secondary-100 text-secondary-700 font-bold px-2 py-0.5 rounded-md text-xs">{item.quantity}x</span>
                         <span className="font-medium text-secondary-800">{item.name}</span>
                      </div>
                      <span className="font-bold text-secondary-900">{formatCurrency(item.totalPrice)}</span>
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <div className="pt-2 border-t border-dashed border-secondary-200">
                      <p className="text-xs font-bold text-secondary-500 uppercase tracking-wider text-center">
                        + {order.items.length - 3} more items
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              {order.status === ORDER_STATUS.REQUESTED && (
                <div className="p-4 sm:p-5 bg-amber-50/30 flex flex-wrap gap-3">
                  <button
                    onClick={() => handleAcceptOrder(order._id)}
                    disabled={processingId === order._id}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm shadow-emerald-600/20"
                  >
                    <CheckIcon className="h-5 w-5 mr-2" />
                    Accept Order
                  </button>
                  <button
                    onClick={() => handleRejectOrder(order._id)}
                    disabled={processingId === order._id}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center px-5 py-2.5 bg-white border border-red-200 text-red-600 font-bold rounded-xl hover:bg-red-50 hover:border-red-300 disabled:opacity-50 transition-colors shadow-sm"
                  >
                    <XMarkIcon className="h-5 w-5 mr-2" />
                    Reject Order
                  </button>
                </div>
              )}

              {/* Fulfillment lifecycle buttons — accepted */}
              {order.status === ORDER_STATUS.ACCEPTED && (
                <div className="p-4 sm:p-5 bg-blue-50/30 flex flex-wrap gap-3 items-center">
                  <div className="flex-1">
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">Order Accepted ✓</p>
                    <p className="text-xs text-blue-500">Start preparing the items to proceed.</p>
                  </div>
                  <button
                    onClick={() => handleUpdateFulfillmentStatus(order._id, ORDER_STATUS.PREPARING)}
                    disabled={processingId === order._id}
                    className="inline-flex items-center px-5 py-2.5 bg-orange-500 text-white font-bold rounded-xl hover:bg-orange-600 disabled:opacity-50 transition-colors shadow-sm shadow-orange-500/20"
                  >
                    🍳 Start Preparing
                  </button>
                </div>
              )}

              {/* Fulfillment lifecycle — preparing */}
              {order.status === ORDER_STATUS.PREPARING && (
                <div className="p-4 sm:p-5 bg-orange-50/40 flex flex-wrap gap-3 items-center">
                  <div className="flex-1">
                    <p className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">Preparing Order...</p>
                    <p className="text-xs text-orange-500">
                      {order.fulfillmentType === FULFILLMENT_TYPE.PICKUP
                        ? 'Once packed, mark it ready for the customer to collect.'
                        : 'Once packed, hand it to the delivery person.'}
                    </p>
                  </div>
                  {order.fulfillmentType === FULFILLMENT_TYPE.PICKUP ? (
                    <button
                      onClick={() => handleUpdateFulfillmentStatus(order._id, ORDER_STATUS.READY_FOR_PICKUP)}
                      disabled={processingId === order._id}
                      className="inline-flex items-center px-5 py-2.5 bg-teal-600 text-white font-bold rounded-xl hover:bg-teal-700 disabled:opacity-50 transition-colors shadow-sm"
                    >
                      🏪 Ready for Pickup
                    </button>
                  ) : (
                    <button
                      onClick={() => handleUpdateFulfillmentStatus(order._id, ORDER_STATUS.OUT_FOR_DELIVERY)}
                      disabled={processingId === order._id}
                      className="inline-flex items-center px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors shadow-sm"
                    >
                      🚚 Out for Delivery
                    </button>
                  )}
                </div>
              )}

              {/* Final completion step */}
              {(order.status === ORDER_STATUS.READY_FOR_PICKUP || order.status === ORDER_STATUS.OUT_FOR_DELIVERY) && (
                <div className={`p-4 sm:p-5 flex flex-wrap gap-3 items-center ${
                  order.status === ORDER_STATUS.READY_FOR_PICKUP ? 'bg-teal-50/40' : 'bg-indigo-50/40'
                }`}>
                  <div className="flex-1">
                    <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                      order.status === ORDER_STATUS.READY_FOR_PICKUP ? 'text-teal-700' : 'text-indigo-700'
                    }`}>
                      {order.status === ORDER_STATUS.READY_FOR_PICKUP ? '🏪 Waiting for customer collection' : '🚚 Out for delivery'}
                    </p>
                    <p className={`text-xs ${
                      order.status === ORDER_STATUS.READY_FOR_PICKUP ? 'text-teal-600' : 'text-indigo-600'
                    }`}>
                      {order.status === ORDER_STATUS.READY_FOR_PICKUP
                        ? 'Once the customer collects the order, mark it completed.'
                        : 'Once delivered to the customer, mark it completed.'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleUpdateFulfillmentStatus(order._id, ORDER_STATUS.COMPLETED)}
                    disabled={processingId === order._id}
                    className="inline-flex items-center px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm shadow-emerald-600/20"
                  >
                    <CheckCircleIcon className="h-5 w-5 mr-2" />
                    Mark Completed
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ShopOrders;
