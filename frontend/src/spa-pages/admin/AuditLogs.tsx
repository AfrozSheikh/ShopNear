// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ClockIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
  UserCircleIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  CreditCardIcon,
  DocumentTextIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { formatDate, formatRelativeTime } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { Skeleton, SkeletonScreen } from '../../components/ui/Skeleton';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    entityType: '',
    action: '',
    fromDate: '',
    toDate: '',
  });
  const debounceTimer = useRef(null);

  const [stats, setStats] = useState({
    total: 0,
    today: 0,
    thisWeek: 0,
  });

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedSearch(value), 400);
  };

  useEffect(() => {
    fetchLogs();
  }, [filters, debouncedSearch]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = {
        page: 1,
        limit: 100,
        ...filters,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      };
      const response = await adminApi.getAuditLogs(params);
      const logsData = response.data.logs || [];
      setLogs(logsData);

      const today = new Date().setHours(0, 0, 0, 0);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      setStats({
        total: response.data.pagination?.total ?? logsData.length,
        today: logsData.filter(log => new Date(log.createdAt) >= today).length,
        thisWeek: logsData.filter(log => new Date(log.createdAt) >= weekAgo).length,
      });
    } catch (error) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const getEntityIcon = (entityType) => {
    switch (entityType) {
      case 'User':
        return <UserCircleIcon className="h-5 w-5 text-primary-500" />;
      case 'Shop':
        return <BuildingStorefrontIcon className="h-5 w-5 text-green-500" />;
      case 'Product':
        return <ShoppingBagIcon className="h-5 w-5 text-primary-500" />;
      case 'Order':
        return <DocumentTextIcon className="h-5 w-5 text-yellow-500" />;
      case 'Payment':
        return <CreditCardIcon className="h-5 w-5 text-red-500" />;
      default:
        return <ClockIcon className="h-5 w-5 text-secondary-500" />;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'create':
        return 'text-green-600 bg-green-100';
      case 'update':
        return 'text-primary-600 bg-primary-100';
      case 'delete':
        return 'text-red-600 bg-red-100';
      case 'approve':
        return 'text-green-600 bg-green-100';
      case 'reject':
        return 'text-red-600 bg-red-100';
      case 'suspend':
        return 'text-orange-600 bg-orange-100';
      default:
        return 'text-secondary-600 bg-secondary-100';
    }
  };

  if (loading) return <AuditLogsSkeleton />;

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-between items-center mb-5 sm:mb-8"
          >
            <div>
              <h1 className="text-3xl font-bold mb-2">Audit Logs</h1>
              <p className="text-secondary-600">
                Track all system activities and changes
              </p>
            </div>
            <button
              onClick={fetchLogs}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              <ArrowPathIcon className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </motion.div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5 sm:mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Total Events</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">Today</p>
              <p className="text-2xl font-bold">{stats.today}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-4"
            >
              <p className="text-sm text-secondary-600 mb-1">This Week</p>
              <p className="text-2xl font-bold">{stats.thisWeek}</p>
            </motion.div>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow-sm mb-6">
            <div className="p-4 border-b">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Search by email, description or action..."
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
              <div className="p-4">
                <div className="grid md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Entity Type
                    </label>
                    <select
                      value={filters.entityType}
                      onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}
                      className="input-field"
                    >
                      <option value="">All Types</option>
                      <option value="User">User</option>
                      <option value="Shop">Shop</option>
                      <option value="Product">Product</option>
                      <option value="Order">Order</option>
                      <option value="Payment">Payment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Action
                    </label>
                    <select
                      value={filters.action}
                      onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                      className="input-field"
                    >
                      <option value="">All Actions</option>
                      <option value="create">Create</option>
                      <option value="update">Update</option>
                      <option value="delete">Delete</option>
                      <option value="approve">Approve</option>
                      <option value="reject">Reject</option>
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

          {/* Logs Timeline */}
          <div className="space-y-4">
            {logs.map((log, index) => (
              <motion.div
                key={log._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start space-x-4">
                  {/* Icon */}
                  <div className="flex-shrink-0">
                    {getEntityIcon(log.entityType)}
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">
                          {log.user?.fullName || log.userEmail || 'Unknown'}
                        </span>
                        <span className="text-secondary-400">•</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                        <span className="text-secondary-400">•</span>
                        <span className="text-sm text-secondary-600">{log.entityType}</span>
                      </div>
                      <span className="text-xs text-secondary-500" title={formatDate(log.createdAt, 'dd MMM yyyy, hh:mm:ss a')}>
                        {formatRelativeTime(log.createdAt)}
                      </span>
                    </div>

                    <p className="text-secondary-700 mb-2">
                      {log.description || `${log.action} operation on ${log.entityType}`}
                    </p>

                    {/* Changes Preview */}
                    {log.changes && (
                      <div className="mt-2 p-3 bg-secondary-50 rounded-lg text-sm">
                        {log.changes.modified && (
                          <p className="text-secondary-600 mb-1">
                            Modified fields: {log.changes.modified.join(', ')}
                          </p>
                        )}
                        {log.changes.before && log.changes.after && (
                          <details className="text-xs">
                            <summary className="cursor-pointer text-primary-600 hover:text-primary-700">
                              View changes
                            </summary>
                            <div className="mt-2 grid grid-cols-2 gap-4">
                              <div>
                                <p className="font-medium text-red-600 mb-1">Before:</p>
                                <pre className="bg-white p-2 rounded overflow-x-auto">
                                  {JSON.stringify(log.changes.before, null, 2)}
                                </pre>
                              </div>
                              <div>
                                <p className="font-medium text-green-600 mb-1">After:</p>
                                <pre className="bg-white p-2 rounded overflow-x-auto">
                                  {JSON.stringify(log.changes.after, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </details>
                        )}
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-secondary-500">
                      {log.metadata?.ipAddress && (
                        <span>IP: {log.metadata.ipAddress}</span>
                      )}
                      {log.metadata?.method && (
                        <span>Method: {log.metadata.method}</span>
                      )}
                      {log.metadata?.url && (
                        <span>URL: {log.metadata.url}</span>
                      )}
                      {log.shop && (
                        <span>Shop: {log.shop?.name || log.shop?._id || log.shop}</span>
                      )}
                      {log.userRole && (
                        <span>Role: {log.userRole}</span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}

            {logs.length === 0 && (
              <div className="text-center py-8 sm:py-12">
                <p className="text-secondary-500">No audit logs found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AuditLogsSkeleton = () => (
  <SkeletonScreen label="Loading audit logs">
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-5 sm:mb-8">
            <div className="space-y-2">
              <Skeleton className="h-8 w-44" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
            <Skeleton rounded="rounded-lg" className="h-10 w-28" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5 sm:mb-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card p-4">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="mt-2 h-7 w-14" />
              </div>
            ))}
          </div>

          <div className="bg-white rounded-lg shadow-sm mb-6">
            <div className="p-4 border-b flex gap-2">
              <Skeleton rounded="rounded-lg" className="h-10 flex-1" />
              <Skeleton rounded="rounded-lg" className="h-10 w-32" />
            </div>
          </div>

          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex items-start gap-4">
                  <Skeleton rounded="rounded-full" className="h-5 w-5 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton rounded="rounded-full" className="h-5 w-14" />
                        <Skeleton className="h-3.5 w-16" />
                      </div>
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex gap-3 pt-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);

export default AuditLogs;
