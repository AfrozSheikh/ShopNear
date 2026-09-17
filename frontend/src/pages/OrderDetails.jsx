import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/@tanstack/react-query';
import { motion } from 'framer-motion';
import api from '../services/api';
import { format } from 'date-fns';
import {
  ShoppingBagIcon,
  MapPinIcon,
  CreditCardIcon,
  TruckIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  BuildingStorefrontIcon,
  SparklesIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

/* ── Status helpers ── */
const statusConfig = {
  pending:          { icon: ClockIcon,        bg: 'bg-amber-100',   text: 'text-amber-700',   gradient: 'from-amber-400 to-orange-500',  ring: 'ring-amber-200' },
  confirmed:        { icon: CheckCircleIcon,  bg: 'bg-primary-100',    text: 'text-primary-700',    gradient: 'from-primary-400 to-primary-500',   ring: 'ring-primary-200' },
  processing:       { icon: ShoppingBagIcon,  bg: 'bg-primary-100',    text: 'text-primary-700',    gradient: 'from-primary-400 to-primary-500',   ring: 'ring-primary-200' },
  out_for_delivery: { icon: TruckIcon,        bg: 'bg-primary-100',  text: 'text-primary-700',  gradient: 'from-primary-400 to-pink-500',   ring: 'ring-primary-200' },
  delivered:        { icon: CheckCircleIcon,  bg: 'bg-emerald-100', text: 'text-emerald-700', gradient: 'from-emerald-400 to-teal-500',  ring: 'ring-emerald-200' },
  completed:        { icon: CheckCircleIcon,  bg: 'bg-emerald-100', text: 'text-emerald-700', gradient: 'from-emerald-400 to-teal-500',  ring: 'ring-emerald-200' },
  cancelled:        { icon: XCircleIcon,      bg: 'bg-red-100',     text: 'text-red-700',     gradient: 'from-red-400 to-rose-500',      ring: 'ring-red-200' },
  rejected:         { icon: XCircleIcon,      bg: 'bg-red-100',     text: 'text-red-700',     gradient: 'from-red-400 to-rose-500',      ring: 'ring-red-200' },
};
const getConfig = (status) => statusConfig[status] || { icon: ClockIcon, bg: 'bg-secondary-100', text: 'text-secondary-600', gradient: 'from-secondary-400 to-secondary-500', ring: 'ring-secondary-200' };

const progressSteps = ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'];
const stepLabels = ['Placed', 'Confirmed', 'Processing', 'Out for Delivery', 'Delivered'];

const getStepIndex = (status) => {
  if (status === 'completed') return 4;
  const idx = progressSteps.indexOf(status);
  return idx >= 0 ? idx : -1;
};

function OrderDetails() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      const response = await api.get(`/orders/${orderId}`);
      return response.data;
    },
  });

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary-100 to-primary-100 flex items-center justify-center animate-pulse">
            <ShoppingBagIcon className="h-8 w-8 text-primary-400" />
          </div>
          <p className="text-secondary-500 text-sm font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  /* ── Not found ── */
  if (!order) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-secondary-100 to-secondary-200 flex items-center justify-center">
            <ShoppingBagIcon className="h-10 w-10 text-secondary-300" />
          </div>
          <h2 className="text-xl font-extrabold text-secondary-900 mb-2">Order not found</h2>
          <p className="text-secondary-500 text-sm mb-6">This order may have been removed or the link is invalid.</p>
          <motion.button
            onClick={() => navigate('/orders')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-primary-500/25"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" /> Back to Orders
          </motion.button>
        </div>
      </div>
    );
  }

  const cfg = getConfig(order.status);
  const StatusIcon = cfg.icon;
  const currentStepIdx = getStepIndex(order.status);
  const isCancelled = ['cancelled', 'rejected'].includes(order.status);

  return (
    <div className="min-h-screen bg-secondary-50">

      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-[10%] w-60 h-60 bg-primary-500/15 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-5 right-[15%] w-72 h-72 bg-primary-500/12 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 relative z-10">
          <motion.button
            onClick={() => navigate('/orders')}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-flex items-center text-white/60 hover:text-white text-sm font-medium mb-6 transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-1.5" /> Back to Orders
          </motion.button>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div>
              <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/80 text-sm font-medium mb-3">
                <SparklesIcon className="h-4 w-4 text-amber-400" />
                <span>Order #{order.orderNumber}</span>
              </div>
              <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-white">Order Details</h1>
              <p className="text-white/50 text-sm mt-1">
                Placed on {format(new Date(order.createdAt), 'MMMM dd, yyyy · h:mm a')}
              </p>
            </div>
            <div className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl ${cfg.bg} ${cfg.text} font-bold text-sm shadow-sm self-start`}>
              <StatusIcon className="h-5 w-5" />
              <span className="capitalize">{order.status.replace('_', ' ')}</span>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 space-y-6 pb-12">

        {/* ═══════════════════════════════════════════════════════════
             ORDER PROGRESS TRACKER
           ═══════════════════════════════════════════════════════════ */}
        {!isCancelled && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6 md:p-8"
          >
            <h2 className="text-sm font-bold text-secondary-400 uppercase tracking-wider mb-6">Order Progress</h2>
            <div className="relative">
              {/* Progress bar */}
              <div className="absolute top-5 left-0 right-0 h-1 bg-secondary-100 rounded-full mx-8">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary-500 to-primary-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${(currentStepIdx / (progressSteps.length - 1)) * 100}%` }}
                  transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                />
              </div>
              {/* Steps */}
              <div className="flex justify-between relative z-10">
                {progressSteps.map((step, i) => {
                  const isCompleted = i <= currentStepIdx;
                  const isCurrent = i === currentStepIdx;
                  return (
                    <motion.div
                      key={step}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.1 }}
                      className="flex flex-col items-center text-center"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 transition-all duration-500 ${
                        isCurrent
                          ? `bg-gradient-to-br ${cfg.gradient} text-white shadow-lg ring-4 ${cfg.ring}`
                          : isCompleted
                            ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-md'
                            : 'bg-secondary-100 text-secondary-400'
                      }`}>
                        {isCompleted ? <CheckCircleIcon className="h-5 w-5" /> : <span className="text-xs font-bold">{i + 1}</span>}
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider hidden sm:block ${
                        isCurrent ? cfg.text : isCompleted ? 'text-emerald-600' : 'text-secondary-400'
                      }`}>
                        {stepLabels[i]}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* Cancelled/Rejected banner */}
        {isCancelled && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start space-x-4"
          >
            <div className="w-12 h-12 flex-shrink-0 rounded-xl bg-gradient-to-br from-red-400 to-rose-500 flex items-center justify-center shadow-md">
              <XCircleIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-red-800">Order {order.status === 'cancelled' ? 'Cancelled' : 'Rejected'}</h3>
              <p className="text-sm text-red-600 mt-0.5">This order has been {order.status}. Contact support if you have any questions.</p>
            </div>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── LEFT COLUMN: Items & Summary ── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Order Items */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-secondary-100 flex items-center space-x-2">
                <ShoppingBagIcon className="h-5 w-5 text-primary-500" />
                <h2 className="font-bold text-secondary-900">Items</h2>
                <span className="text-xs text-secondary-400 font-medium">({order.items.length})</span>
              </div>
              <div className="divide-y divide-secondary-100">
                {order.items.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.15 + index * 0.05 }}
                    className="px-6 py-4 flex items-center justify-between hover:bg-secondary-50/50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-50 to-primary-50 border border-secondary-100 flex items-center justify-center flex-shrink-0">
                        <ShoppingBagIcon className="h-5 w-5 text-primary-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-secondary-900 text-sm">{item.productName}</p>
                        <p className="text-xs text-secondary-400 mt-0.5">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-secondary-900">₹{item.totalPrice}</span>
                  </motion.div>
                ))}
              </div>

              {/* Totals */}
              <div className="px-6 py-5 bg-secondary-50/50 border-t border-secondary-100 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Subtotal</span>
                  <span className="font-medium text-secondary-700">₹{order.subtotal}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-500">Tax</span>
                  <span className="font-medium text-secondary-700">₹{order.tax}</span>
                </div>
                {order.deliveryFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-secondary-500">Delivery Fee</span>
                    <span className="font-medium text-secondary-700">₹{order.deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t border-secondary-200">
                  <span className="font-extrabold text-secondary-900">Total</span>
                  <span className="text-xl font-extrabold text-primary-600">₹{order.totalAmount}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* ── RIGHT COLUMN: Delivery & Payment ── */}
          <div className="space-y-6">

            {/* Delivery Info */}
            {order.delivery && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
              >
                <div className="flex items-center space-x-2 mb-5">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-pink-600 flex items-center justify-center shadow-md">
                    <TruckIcon className="h-4 w-4 text-white" />
                  </div>
                  <h2 className="font-bold text-secondary-900 text-sm">Delivery</h2>
                </div>
                {order.delivery.type === 'delivery' ? (
                  <div className="space-y-4">
                    <div className="flex items-start space-x-3 p-3 bg-secondary-50 rounded-xl">
                      <MapPinIcon className="h-4 w-4 text-secondary-400 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-secondary-700 leading-relaxed">
                        {order.delivery.address.street}, {order.delivery.address.city}, {order.delivery.address.state} - {order.delivery.address.zipCode}
                      </p>
                    </div>
                    {order.delivery.instructions && (
                      <div className="flex items-start space-x-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                        <InformationCircleIcon className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <p className="text-sm text-amber-700">{order.delivery.instructions}</p>
                      </div>
                    )}
                    {order.delivery.estimatedTime && (
                      <div className="flex items-center space-x-2 text-sm text-secondary-500">
                        <ClockIcon className="h-4 w-4" />
                        <span>ETA: {format(new Date(order.delivery.estimatedTime), 'MMM dd, h:mm a')}</span>
                      </div>
                    )}
                    {order.delivery.deliveredAt && (
                      <div className="flex items-center space-x-2 text-sm text-emerald-600 font-medium">
                        <CheckCircleIcon className="h-4 w-4" />
                        <span>Delivered {format(new Date(order.delivery.deliveredAt), 'MMM dd, h:mm a')}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center space-x-3 p-3 bg-primary-50 rounded-xl border border-primary-100">
                    <BuildingStorefrontIcon className="h-4 w-4 text-primary-500" />
                    <p className="text-sm text-primary-700 font-medium">Pickup from store</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* Payment Info */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-white rounded-2xl border border-secondary-100 shadow-sm p-6"
            >
              <div className="flex items-center space-x-2 mb-5">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md">
                  <CreditCardIcon className="h-4 w-4 text-white" />
                </div>
                <h2 className="font-bold text-secondary-900 text-sm">Payment</h2>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-secondary-500">Method</span>
                  <span className="font-semibold text-secondary-900 uppercase text-xs bg-secondary-100 px-2.5 py-1 rounded-lg">{order.payment.method}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-secondary-500">Status</span>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${
                    order.payment.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                    order.payment.status === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {order.payment.status.toUpperCase()}
                  </span>
                </div>
                {order.payment.transactionId && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-secondary-500">Transaction</span>
                    <span className="text-xs text-secondary-600 font-mono bg-secondary-50 px-2 py-1 rounded">{order.payment.transactionId}</span>
                  </div>
                )}
                {order.payment.paidAt && (
                  <div className="flex items-center space-x-2 text-sm text-emerald-600 font-medium pt-2 border-t border-secondary-100">
                    <CheckCircleIcon className="h-4 w-4" />
                    <span>Paid {format(new Date(order.payment.paidAt), 'MMM dd, h:mm a')}</span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Back button */}
            <motion.button
              onClick={() => navigate('/orders')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 px-5 bg-secondary-100 hover:bg-secondary-200 text-secondary-700 rounded-xl text-sm font-semibold transition-all flex items-center justify-center space-x-2"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Back to All Orders</span>
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;