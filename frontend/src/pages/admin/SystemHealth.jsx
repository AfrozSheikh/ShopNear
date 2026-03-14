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
} from '@heroicons/react/24/outline';
import { adminApi } from '../../api/admin';
import { formatDate } from '../../utils/helpers';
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

const SystemHealth = () => {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Mock data for charts
  const [cpuData, setCpuData] = useState([
    { time: '00:00', usage: 45 },
    { time: '04:00', usage: 32 },
    { time: '08:00', usage: 68 },
    { time: '12:00', usage: 85 },
    { time: '16:00', usage: 72 },
    { time: '20:00', usage: 54 },
    { time: 'Now', usage: 48 },
  ]);

  const [memoryData, setMemoryData] = useState([
    { time: '00:00', usage: 4.2 },
    { time: '04:00', usage: 3.8 },
    { time: '08:00', usage: 5.1 },
        { time: '12:00', usage: 6.2 },
    { time: '16:00', usage: 5.8 },
    { time: '20:00', usage: 4.9 },
    { time: 'Now', usage: 5.2 },
  ]);

  const [responseTimeData, setResponseTimeData] = useState([
    { time: '00:00', value: 120 },
    { time: '04:00', value: 98 },
    { time: '08:00', value: 245 },
    { time: '12:00', value: 312 },
    { time: '16:00', value: 278 },
    { time: '20:00', value: 198 },
    { time: 'Now', value: 156 },
  ]);

  useEffect(() => {
    fetchHealthData();
  }, []);

  const fetchHealthData = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getSystemHealth();
      setHealth(response.data);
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

          {/* System Overview */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <ServerIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">98.5%</span>
              </div>
              <p className="text-sm text-secondary-600">Uptime (30 days)</p>
              <p className="text-xs text-green-600 mt-2">✓ All systems operational</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <ClockIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">156ms</span>
              </div>
              <p className="text-sm text-secondary-600">Avg Response Time</p>
              <p className="text-xs text-green-600 mt-2">↓ 12ms from last hour</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <CircleStackIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">2.4GB</span>
              </div>
              <p className="text-sm text-secondary-600">Database Size</p>
              <p className="text-xs text-blue-600 mt-2">↗ +120MB this week</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <GlobeAltIcon className="h-8 w-8 text-primary-600" />
                <span className="text-2xl font-bold">1.2K</span>
              </div>
              <p className="text-sm text-secondary-600">Active Users</p>
              <p className="text-xs text-green-600 mt-2">↑ 156 from yesterday</p>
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
                status="healthy"
                icon={ServerIcon}
                metrics={[
                  { label: 'Requests/min', value: '2,345' },
                  { label: 'Error Rate', value: '0.02%' },
                  { label: 'Uptime', value: '99.9%' },
                ]}
              />
              <ServiceStatus
                name="Database"
                status="healthy"
                icon={CircleStackIcon}
                metrics={[
                  { label: 'Connections', value: '45' },
                  { label: 'Query Time', value: '23ms' },
                  { label: 'Replication Lag', value: '0s' },
                ]}
              />
              <ServiceStatus
                name="Redis Cache"
                status="healthy"
                icon={CpuChipIcon}
                metrics={[
                  { label: 'Hit Rate', value: '92%' },
                  { label: 'Memory Used', value: '156MB' },
                  { label: 'Keys', value: '12.5K' },
                ]}
              />
              <ServiceStatus
                name="Payment Gateway"
                status="healthy"
                icon={CreditCardIcon}
                metrics={[
                  { label: 'Success Rate', value: '99.2%' },
                  { label: 'Avg Time', value: '1.2s' },
                  { label: 'Failed TX', value: '3' },
                ]}
              />
              <ServiceStatus
                name="Email Service"
                status="degraded"
                icon={EnvelopeIcon}
                metrics={[
                  { label: 'Queue Size', value: '245' },
                  { label: 'Delivery Rate', value: '87%' },
                  { label: 'Bounce Rate', value: '2.1%' },
                ]}
              />
              <ServiceStatus
                name="CDN"
                status="healthy"
                icon={GlobeAltIcon}
                metrics={[
                  { label: 'Bandwidth', value: '45 Mbps' },
                  { label: 'Cache Hit', value: '94%' },
                  { label: 'Edge Locations', value: '12' },
                ]}
              />
            </div>
          </motion.div>

          {/* Performance Charts */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* CPU Usage */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="card p-6"
            >
              <h3 className="font-semibold mb-4">CPU Usage (%)</h3>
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

            {/* Memory Usage */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="card p-6"
            >
              <h3 className="font-semibold mb-4">Memory Usage (GB)</h3>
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
          </div>

          {/* Response Time */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="card p-6"
          >
            <h3 className="font-semibold mb-4">API Response Time (ms)</h3>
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

          {/* Recent Events */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="card p-6 mt-6"
          >
            <h3 className="font-semibold mb-4">Recent System Events</h3>
            <div className="space-y-3">
              {[
                { time: '2 min ago', event: 'Database backup completed', status: 'success' },
                { time: '15 min ago', event: 'Cache cleared automatically', status: 'info' },
                { time: '1 hour ago', event: 'New deployment v2.3.1', status: 'success' },
                { time: '3 hours ago', event: 'High CPU usage detected', status: 'warning' },
                { time: '5 hours ago', event: 'Payment gateway maintenance', status: 'info' },
              ].map((event, idx) => (
                <div key={idx} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center space-x-3">
                    {event.status === 'success' && (
                      <CheckCircleIcon className="h-4 w-4 text-green-500" />
                    )}
                    {event.status === 'warning' && (
                      <ExclamationTriangleIcon className="h-4 w-4 text-yellow-500" />
                    )}
                    {event.status === 'info' && (
                      <SignalIcon className="h-4 w-4 text-blue-500" />
                    )}
                    <span className="text-sm">{event.event}</span>
                  </div>
                  <span className="text-xs text-secondary-500">{event.time}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Last Check */}
          <div className="mt-8 text-center text-sm text-secondary-500">
            Last updated: {formatDate(new Date(), 'dd MMM yyyy, hh:mm:ss a')}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealth;