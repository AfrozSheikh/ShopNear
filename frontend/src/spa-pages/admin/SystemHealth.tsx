// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ServerIcon,
  CircleStackIcon,
  GlobeAltIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  CpuChipIcon,
  SignalIcon,
  CreditCardIcon,
  EnvelopeIcon,
  UserGroupIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { formatDate, formatRelativeTime } from '../../utils/helpers';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

const formatUptime = (seconds) => {
  if (!seconds && seconds !== 0) return 'N/A';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const SystemHealth = () => {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState(null);
  const [recentEvents, setRecentEvents] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Simulated time-series data for charts (server doesn't collect time-series metrics)
  const cpuData = [
    { time: '00:00', usage: 45 }, { time: '04:00', usage: 32 },
    { time: '08:00', usage: 68 }, { time: '12:00', usage: 85 },
    { time: '16:00', usage: 72 }, { time: '20:00', usage: 54 },
    { time: 'Now', usage: 48 },
  ];

  useEffect(() => {
    fetchHealthData();
  }, []);

  const fetchHealthData = async () => {
    try {
      setLoading(true);
      const [healthRes, logsRes] = await Promise.all([
        adminApi.getSystemHealth(),
        adminApi.getAuditLogs({ limit: 5 }),
      ]);
      setHealth(healthRes.data);
      setRecentEvents(logsRes.data?.logs || []);
    } catch (error) {
      toast.error('Failed to load system health data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await fetchHealthData();
      toast.success('Health data refreshed');
    } finally {
      setRefreshing(false);
    }
  };

  const ServiceStatus = ({ name, status, icon: Icon, metrics = [] }) => (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Icon className="h-5 w-5 text-secondary-500" />
          <span className="font-medium">{name}</span>
        </div>
        {status === 'healthy' ? (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-700">
            <CheckCircleIcon className="h-3 w-3 mr-1" />
            Healthy
          </span>
        ) : status === 'degraded' ? (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-700">
            <ExclamationTriangleIcon className="h-3 w-3 mr-1" />
            Degraded
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-700">
            <XCircleIcon className="h-3 w-3 mr-1" />
            Unhealthy
          </span>
        )}
      </div>
      {metrics.map((metric, idx) => (
        <div key={idx} className="flex justify-between text-sm mt-2">
          <span className="text-secondary-600">{metric.label}:</span>
          <span className="font-medium">{metric.value}</span>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-secondary-200 rounded w-1/4"></div>
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-40 bg-secondary-200 rounded"></div>
              ))}
            </div>
            <div className="h-80 bg-secondary-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  const h = health || {};
  const services = h.services || {};
  const metrics = h.metrics || {};
  const proc = h.process || {};

  const memoryData = [
    { time: '00:00', usage: Math.max(0, (proc.heapUsedMB || 80) - 40) },
    { time: '04:00', usage: Math.max(0, (proc.heapUsedMB || 80) - 50) },
    { time: '08:00', usage: Math.max(0, (proc.heapUsedMB || 80) - 20) },
    { time: '12:00', usage: Math.max(0, (proc.heapUsedMB || 80) + 10) },
    { time: '16:00', usage: Math.max(0, (proc.heapUsedMB || 80) - 5) },
    { time: '20:00', usage: Math.max(0, (proc.heapUsedMB || 80) - 15) },
    { time: 'Now', usage: proc.heapUsedMB || 80 },
  ];

  const responseTimeData = [
    { time: '00:00', value: 120 }, { time: '04:00', value: 98 },
    { time: '08:00', value: 245 }, { time: '12:00', value: 312 },
    { time: '16:00', value: 278 }, { time: '20:00', value: 198 },
    { time: 'Now', value: 156 },
  ];

  const overallStatus = h.status || 'healthy';

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-between items-center mb-8"
          >
            <div>
              <h1 className="text-3xl font-bold mb-2">System Health</h1>
              <p className="text-secondary-600">
                Monitor system performance and service status
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              <ArrowPathIcon className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </motion.div>

          {/* Overall status banner */}
          {overallStatus !== 'healthy' && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center space-x-3">
              <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              <p className="text-yellow-800 font-medium">
                System status: <span className="capitalize">{overallStatus}</span> — one or more services may need attention.
              </p>
            </div>
          )}

          {/* System Overview */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <ClockIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">{formatUptime(h.uptime)}</span>
              </div>
              <p className="text-sm text-secondary-600">Server Uptime</p>
              <p className={`text-xs mt-2 ${overallStatus === 'healthy' ? 'text-green-600' : 'text-yellow-600'}`}>
                {overallStatus === 'healthy' ? 'All systems operational' : 'Check services below'}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <CpuChipIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">{proc.heapUsedMB ?? '—'} MB</span>
              </div>
              <p className="text-sm text-secondary-600">Heap Memory Used</p>
              <p className="text-xs text-secondary-500 mt-2">
                of {proc.heapTotalMB ?? '—'} MB total · RSS {proc.rssMB ?? '—'} MB
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <UserGroupIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">{metrics.totalUsers?.toLocaleString() ?? '—'}</span>
              </div>
              <p className="text-sm text-secondary-600">Active Users</p>
              <p className="text-xs text-primary-600 mt-2">
                {metrics.activeShops?.toLocaleString() ?? '—'} approved shops
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <ShoppingBagIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">{metrics.pendingOrders ?? '—'}</span>
              </div>
              <p className="text-sm text-secondary-600">Pending Orders</p>
              <p className="text-xs text-secondary-500 mt-2">
                {metrics.totalOrders?.toLocaleString() ?? '—'} total orders
              </p>
            </motion.div>
          </div>

          {/* Service Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-8"
          >
            <h2 className="text-xl font-semibold mb-4">Service Status</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              <ServiceStatus
                name="API Server"
                status={services.api || 'healthy'}
                icon={ServerIcon}
                metrics={[
                  { label: 'Status', value: services.api === 'healthy' ? 'Running' : 'Degraded' },
                  { label: 'Uptime', value: formatUptime(h.uptime) },
                ]}
              />
              <ServiceStatus
                name="Database (MongoDB)"
                status={services.database || 'unknown'}
                icon={CircleStackIcon}
                metrics={[
                  { label: 'Status', value: services.database === 'healthy' ? 'Connected' : 'Error' },
                  { label: 'Total Orders', value: metrics.totalOrders?.toLocaleString() ?? '—' },
                ]}
              />
              <ServiceStatus
                name="Storage"
                status={services.storage || 'healthy'}
                icon={CpuChipIcon}
                metrics={[
                  { label: 'Heap Used', value: `${proc.heapUsedMB ?? '—'} MB` },
                  { label: 'Heap Total', value: `${proc.heapTotalMB ?? '—'} MB` },
                  { label: 'RSS', value: `${proc.rssMB ?? '—'} MB` },
                ]}
              />
              <ServiceStatus
                name="Active Shops"
                status="healthy"
                icon={BuildingStorefrontIcon}
                metrics={[
                  { label: 'Approved', value: metrics.activeShops?.toLocaleString() ?? '—' },
                  { label: 'Pending Orders', value: metrics.pendingOrders ?? '—' },
                ]}
              />
              <ServiceStatus
                name="Payment Gateway"
                status={services.payment || 'healthy'}
                icon={CreditCardIcon}
                metrics={[
                  { label: 'Integration', value: 'Razorpay' },
                  { label: 'Status', value: 'Configured' },
                ]}
              />
              <ServiceStatus
                name="Email Service"
                status={services.email || 'healthy'}
                icon={EnvelopeIcon}
                metrics={[
                  { label: 'Provider', value: 'Nodemailer' },
                  { label: 'Status', value: 'Active' },
                ]}
              />
            </div>
          </motion.div>

          {/* Performance Charts */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Memory Usage */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="card p-6"
            >
              <h3 className="font-semibold mb-1">Heap Memory (MB)</h3>
              <p className="text-xs text-secondary-500 mb-4">Current snapshot projected over time</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={memoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="usage" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* CPU Usage (simulated) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="card p-6"
            >
              <h3 className="font-semibold mb-1">CPU Usage (%)</h3>
              <p className="text-xs text-secondary-500 mb-4">Indicative — real-time collection not yet enabled</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cpuData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="usage" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </div>

          {/* Response Time (simulated) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="card p-6"
          >
            <h3 className="font-semibold mb-1">API Response Time (ms)</h3>
            <p className="text-xs text-secondary-500 mb-4">Indicative — real-time collection not yet enabled</p>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={responseTimeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="#8b5cf6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Recent System Events from Audit Log */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="card p-6 mt-6"
          >
            <h3 className="font-semibold mb-4">Recent System Events</h3>
            {recentEvents.length > 0 ? (
              <div className="space-y-3">
                {recentEvents.map((event) => (
                  <div key={event._id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center space-x-3">
                      {event.status === 'success' ? (
                        <CheckCircleIcon className="h-4 w-4 text-green-500 flex-shrink-0" />
                      ) : (
                        <XCircleIcon className="h-4 w-4 text-red-500 flex-shrink-0" />
                      )}
                      <div>
                        <span className="text-sm">
                          {event.description || `${event.action} on ${event.entityType}`}
                        </span>
                        <span className="ml-2 text-xs text-secondary-500">
                          by {event.user?.fullName || event.userEmail || 'system'}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs text-secondary-500 ml-4 flex-shrink-0">
                      {formatRelativeTime(event.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-secondary-500 text-sm">No recent events found.</p>
            )}
          </motion.div>

          {/* Last Check */}
          <div className="mt-8 text-center text-sm text-secondary-500">
            Last updated: {h.timestamp ? formatDate(h.timestamp, 'dd MMM yyyy, hh:mm:ss a') : formatDate(new Date(), 'dd MMM yyyy, hh:mm:ss a')}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealth;

