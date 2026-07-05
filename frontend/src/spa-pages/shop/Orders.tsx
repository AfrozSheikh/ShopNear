// @ts-nocheck
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { FaClipboardList, FaHourglassHalf, FaCircleCheck, FaGears, FaTruck, FaBoxOpen, FaCircleXmark } from 'react-icons/fa6';
import { format } from 'date-fns';
import {
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ShoppingBagIcon,
  XMarkIcon,
  CreditCardIcon,
  MapPinIcon,
  UserCircleIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

function ShopOrders() {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['shop-orders', statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      const response = await api.get(`/orders/shop?${params}`);
      return response.data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status, reason }) => {
      const response = await api.patch(`/orders/${orderId}/status`, { status, reason });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop-orders'] });
      toast.success('Order status updated');
      setSelectedOrder(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to update order');
    },
  });

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-amber-100/50 text-amber-800 border-amber-200',
      confirmed: 'bg-primary-100/50 text-primary-800 border-primary-200',
      processing: 'bg-primary-100/50 text-primary-800 border-primary-200',
      out_for_delivery: 'bg-primary-100/50 text-primary-800 border-primary-200',
      delivered: 'bg-emerald-100/50 text-emerald-800 border-emerald-200',
      completed: 'bg-emerald-100/50 text-emerald-800 border-emerald-200',
      cancelled: 'bg-red-100/50 text-red-800 border-red-200',
      rejected: 'bg-red-100/50 text-red-800 border-red-200',
    };
    return styles[status] || 'bg-secondary-100/50 text-secondary-800 border-secondary-200';
  };

  const statusTabs = [
    { value: 'all', label: 'All Log', Icon: FaClipboardList },
    { value: 'pending', label: 'Pending', Icon: FaHourglassHalf },
    { value: 'confirmed', label: 'Confirmed', Icon: FaCircleCheck },
    { value: 'processing', label: 'In Assembly', Icon: FaGears },
    { value: 'out_for_delivery', label: 'In Transit', Icon: FaTruck },
    { value: 'delivered', label: 'Arrived', Icon: FaBoxOpen },
    { value: 'completed', label: 'Finalized', Icon: FaPartyPopper },
    { value: 'cancelled', label: 'Voided', Icon: FaCircleXmark },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="hero-gradient h-48" />
        <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-24 pb-12">
          <div className="animate-pulse space-y-6">
            <div className="h-10 bg-white/20 rounded-xl w-1/3 mb-4"></div>
            <div className="flex space-x-2 mb-8">
              {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-10 w-24 bg-white/20 rounded-xl" />)}
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-white rounded-2xl border border-secondary-100 shadow-sm" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 pb-10">
      
      {/* ═══════════════════════════════════════════════════════════
           HERO HEADER
         ═══════════════════════════════════════════════════════════ */}
      <div className="hero-gradient relative border-b border-white/10 pb-28 pt-10">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-[20%] w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-[-10%] left-[5%] w-64 h-64 bg-teal-500/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, white 1.5px, transparent 1.5px)', backgroundSize: '32px 32px' }} />
        </div>
        
        <div className="relative z-10 px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white/95 text-xs font-bold uppercase tracking-wider mb-4 shadow-sm">
              <ShoppingBagIcon className="h-4 w-4 text-emerald-300" />
              <span>Fulfilment Center</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-2">Order Dispatch Hub</h1>
            <p className="text-white/80 text-sm max-w-xl font-medium mb-8">
              Track, approve, and assemble customer purchases from entry to delivery.
            </p>

            {/* Status Tabs */}
            <div className="flex space-x-2 overflow-x-auto custom-scrollbar pb-2 pt-1">
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`flex items-center space-x-2 px-5 py-2.5 rounded-full text-sm font-extrabold transition-all duration-300 shadow-sm whitespace-nowrap shrink-0 border ${
                    statusFilter === tab.value
                      ? 'bg-white text-primary-700 border-white shadow-md shadow-black/10'
                      : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur-md border-white/15'
                  }`}
                >
                  <tab.Icon size={13} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 space-y-4">

        {/* ═══════════════════════════════════════════════════════════
             ORDERS LIST
           ═══════════════════════════════════════════════════════════ */}
        {!data?.orders?.length ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white px-8 py-20 rounded-3xl border border-secondary-200 shadow-sm text-center flex flex-col items-center justify-center mt-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-b from-secondary-50/50 to-transparent pointer-events-none"></div>
            <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-secondary-50 to-secondary-100 rounded-full border border-secondary-200 shadow-sm flex items-center justify-center mb-6">
              <ShoppingBagIcon className="h-10 w-10 text-secondary-400" />
            </div>
            <h3 className="text-2xl font-extrabold text-secondary-900 mb-2">No Matching Manifests</h3>
            <p className="text-secondary-500 font-medium text-sm">There are no orders currently registered under the "{statusTabs.find(t => t.value === statusFilter)?.label}" filter.</p>
          </motion.div>
        ) : (
          <div className="space-y-4 pt-4">
            {data.orders.map((order, index) => (
              <motion.div
                key={order._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl border border-secondary-200 shadow-sm p-5 hover:shadow-xl hover:border-primary-300 transition-all duration-300 group relative overflow-hidden"
              >
                {/* Accent Status Line */}
                <div className={`absolute top-0 left-0 w-1.5 h-full scale-y-0 group-hover:scale-y-100 origin-top transition-transform duration-300 ${order.status === 'pending' ? 'bg-amber-400' : order.status === 'completed' || order.status === 'delivered' ? 'bg-emerald-500' : 'bg-primary-500'}`}></div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pl-2">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-sm font-black text-primary-700 bg-primary-50 px-2 py-1 rounded-md border border-primary-100">#{order.orderNumber}</span>
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold tracking-widest uppercase border ${getStatusBadge(order.status)}`}>
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-4 text-sm font-bold text-secondary-700">
                      <span className="flex items-center bg-secondary-50 px-2.5 py-1 rounded-lg border border-secondary-100">
                         <UserCircleIcon className="h-4 w-4 mr-1.5 text-secondary-400" />
                         {order.customer.name}
                      </span>
                      <span className="flex items-center text-sm">
                         <ShoppingBagIcon className="h-4 w-4 mr-1.5 text-primary-400" />
                         {order.items.length} Parcel Items
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end md:w-80 gap-6">
                    <div className="text-left md:text-right">
                       <p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest mb-0.5">Manifest Total</p>
                       <span className="font-black text-xl text-secondary-900">₹{order.totalAmount.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex flex-col items-end space-y-2">
                      <p className="text-[10px] font-bold text-secondary-500 flex items-center bg-secondary-50 px-2 py-1 rounded-md mb-1 border border-secondary-100">
                         <ClockIcon className="h-3 w-3 mr-1 text-secondary-400" />
                         {format(new Date(order.createdAt), 'MMM dd, h:mm a')}
                      </p>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="w-10 h-10 flex items-center justify-center text-secondary-500 hover:text-white bg-white hover:bg-primary-600 rounded-xl transition-all shadow-sm border border-secondary-200 hover:border-transparent group/btn"
                        title="Inspect Manifest"
                      >
                        <EyeIcon className="h-5 w-5 group-hover/btn:scale-110 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick actions for pending orders */}
                {order.status === 'pending' && (
                  <div className="mt-5 pt-4 border-t border-secondary-100 flex flex-wrap gap-3 pl-2">
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => updateStatusMutation.mutate({ orderId: order._id, status: 'confirmed' })}
                      className="inline-flex items-center px-6 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-sm font-extrabold rounded-xl hover:shadow-lg hover:shadow-emerald-500/30 transition-all border border-emerald-400"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-2" /> Approve Request
                    </motion.button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        const reason = window.prompt('Please provide rejection reason (Customer will see this):');
                        if (reason) updateStatusMutation.mutate({ orderId: order._id, status: 'rejected', reason });
                      }}
                      className="inline-flex items-center px-6 py-2 bg-white border-2 border-red-200 text-red-600 text-sm font-extrabold rounded-xl hover:bg-red-50 hover:border-red-300 hover:text-red-700 transition-all shadow-sm"
                    >
                      <XCircleIcon className="h-4 w-4 mr-2" /> Decline Request
                    </motion.button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
             ORDER DETAILS MODAL
           ═══════════════════════════════════════════════════════════ */}
        <AnimatePresence>
          {selectedOrder && (
            <OrderDetailsModal
              order={selectedOrder}
              onClose={() => setSelectedOrder(null)}
              onUpdateStatus={(status, reason) => updateStatusMutation.mutate({ orderId: selectedOrder._id, status, reason })}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function OrderDetailsModal({ order, onClose, onUpdateStatus }) {
  const getNextStatuses = () => {
    switch (order.status) {
      case 'confirmed': return [{ status: 'processing', label: 'Commence Fulfillment', color: 'bg-gradient-to-r from-primary-500 to-primary-600 border-primary-500' }, { status: 'cancelled', label: 'Halt & Void', color: 'bg-white border-2 border-red-200 text-red-600 hover:bg-red-50', isOutline: true }];
      case 'processing': return [{ status: 'ready', label: 'Mark Ready to Dispatch', color: 'bg-gradient-to-r from-emerald-500 to-teal-600 border-teal-500' }, { status: 'cancelled', label: 'Halt & Void', color: 'bg-white border-2 border-red-200 text-red-600 hover:bg-red-50', isOutline: true }];
      case 'ready': return [{ status: 'out_for_delivery', label: 'Out for Local Delivery', color: 'bg-gradient-to-r from-primary-500 to-primary-600 border-primary-500' }];
      case 'out_for_delivery': return [{ status: 'delivered', label: 'Confirm Final Delivery', color: 'bg-gradient-to-r from-emerald-500 to-teal-600 border-teal-500' }];
      case 'delivered': return [{ status: 'completed', label: 'Formalize Completion', color: 'bg-gradient-to-r from-emerald-500 to-teal-600 border-teal-500' }];
      default: return [];
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-secondary-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-secondary-50 flex flex-col rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto relative z-10 shadow-2xl">
        
        {/* Sticky Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-xl border-b border-secondary-200 px-8 py-5 flex justify-between items-center z-20 shadow-sm">
          <div>
            <h3 className="text-2xl font-extrabold text-secondary-900 flex items-center">
              Manifest #{order.orderNumber}
              <span className="ml-3 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest bg-primary-50 text-primary-700 border border-primary-200 rounded-md">Live Trace</span>
            </h3>
            <p className="text-xs font-bold text-secondary-500 tracking-wider">INITIATED {format(new Date(order.createdAt), 'MMM dd, yyyy @ h:mm a').toUpperCase()}</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 bg-white hover:bg-secondary-100 border border-secondary-200 rounded-full flex items-center justify-center text-secondary-500 hover:text-secondary-900 transition-colors shadow-sm">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="p-8 space-y-8 flex-1">
          {/* Tracking Pipeline */}
          <div className="bg-white rounded-2xl p-6 border border-secondary-200 shadow-sm relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50 rounded-full blur-3xl opacity-50 pointer-events-none -mr-10 -mt-10" />
            <h4 className="text-xs font-extrabold text-secondary-400 uppercase tracking-widest mb-6 border-b border-secondary-100 pb-2">Status Escalation Pipeline</h4>
            <div className="space-y-4">
              {order.statusHistory.map((event, idx) => (
                <div key={idx} className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-500 flex items-center justify-center flex-shrink-0 shadow-inner">
                    <CheckCircleIcon className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1 flex flex-col border border-secondary-100 rounded-xl bg-secondary-50/50 p-3 shadow-sm">
                    <div className="flex justify-between items-center">
                       <p className="text-sm font-black text-secondary-900 uppercase tracking-wider">{event.status.replace(/_/g, ' ')}</p>
                       <time className="text-[10px] font-bold text-secondary-400 bg-white px-2 py-0.5 rounded-md border border-secondary-200">{format(new Date(event.timestamp), 'MMM dd, h:mm a')}</time>
                    </div>
                    {event.note && <p className="text-sm text-secondary-600 mt-1 font-medium bg-white p-2 text-primary-700 rounded-lg mt-2 border border-secondary-100 shadow-sm flex items-start"><CheckCircleIcon className="h-4 w-4 mr-1.5 mt-0.5 flex-shrink-0" /> {event.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grid Layout properties */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             {/* Customer Protocol */}
             <div className="bg-white rounded-2xl p-6 border border-secondary-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-primary-500 to-primary-600"></div>
                <h4 className="text-xs font-extrabold text-secondary-400 uppercase tracking-widest mb-4 flex items-center border-b border-secondary-100 pb-2">
                   <UserCircleIcon className="h-5 w-5 mr-2 text-primary-500" /> Buyer Demographics
                </h4>
                <div className="space-y-4 pt-2">
                   <div className="bg-secondary-50 p-4 rounded-xl border border-secondary-100">
                      <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1.5">Registered Identity</p>
                      <p className="text-lg font-extrabold text-secondary-900">{order.customer.name}</p>
                   </div>
                   <div className="grid grid-cols-2 gap-3">
                      <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 overflow-hidden">
                         <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Direct Line</p>
                         <p className="text-sm font-bold text-secondary-900 truncate">{order.customer.phone}</p>
                      </div>
                      <div className="bg-secondary-50 p-3 rounded-xl border border-secondary-100 overflow-hidden">
                         <p className="text-[10px] font-bold text-secondary-400 uppercase tracking-widest mb-1">Electronic Mail</p>
                         <p className="text-sm font-bold text-secondary-900 truncate">{order.customer.email}</p>
                      </div>
                   </div>
                </div>
             </div>

             {/* Logistics Vectors */}
             {order.delivery.type === 'delivery' && (
                <div className="bg-white rounded-2xl p-6 border border-secondary-200 shadow-sm relative overflow-hidden">
                   <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-amber-500 to-orange-600"></div>
                   <h4 className="text-xs font-extrabold text-secondary-400 uppercase tracking-widest mb-4 flex items-center border-b border-secondary-100 pb-2">
                      <MapPinIcon className="h-5 w-5 mr-2 text-amber-500" /> Operational Vectors
                   </h4>
                   <div className="space-y-4 pt-2">
                      <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-100/50">
                         <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-1.5">Delivery Coordinates</p>
                         <p className="text-sm font-black text-secondary-900 leading-relaxed mb-2">{order.delivery.address.street}</p>
                         <p className="text-xs font-bold text-amber-900">{order.delivery.address.city}, {order.delivery.address.state} - <span className="underline decoration-amber-300">{order.delivery.address.zipCode}</span></p>
                      </div>
                      {order.delivery.instructions && (
                        <div className="bg-red-50 p-3 rounded-xl border border-red-100 border-l-4 border-l-red-500">
                           <p className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-0.5">Special Directives</p>
                           <p className="text-xs font-bold text-red-900 italic">"{order.delivery.instructions}"</p>
                        </div>
                      )}
                   </div>
                </div>
             )}
          </div>

          {/* Commodity Ledger */}
          <div className="bg-white rounded-2xl p-6 border border-secondary-200 shadow-sm p-0 overflow-hidden">
             <div className="px-6 py-4 border-b border-secondary-100 bg-secondary-50/50">
               <h4 className="text-xs font-extrabold text-secondary-900 uppercase tracking-widest flex items-center">
                  <ShoppingBagIcon className="h-4 w-4 mr-2 text-primary-500" /> Commodity Ledger
               </h4>
             </div>
             <table className="min-w-full divide-y divide-secondary-200">
               <thead className="bg-white">
                 <tr>
                   <th className="px-6 py-4 text-left text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Article</th>
                   <th className="px-6 py-4 text-right text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Base Rate</th>
                   <th className="px-6 py-4 text-right text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Multiplier (Qty)</th>
                   <th className="px-6 py-4 text-right text-[10px] font-extrabold text-secondary-400 uppercase tracking-widest">Gross Line</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-secondary-100 bg-white">
                 {order.items.map((item, idx) => (
                   <tr key={idx} className="hover:bg-primary-50/30 transition-colors">
                     <td className="px-6 py-4 text-sm font-black text-secondary-900">{item.productName}</td>
                     <td className="px-6 py-4 text-sm font-bold text-secondary-600 text-right">₹{item.price.toLocaleString()}</td>
                     <td className="px-6 py-4 text-sm font-black text-secondary-900 text-right bg-secondary-50/50 w-24 text-center border-l border-r border-secondary-100/50">x{item.quantity}</td>
                     <td className="px-6 py-4 text-sm font-black text-primary-700 text-right">₹{item.totalPrice.toLocaleString()}</td>
                   </tr>
                 ))}
               </tbody>
               <tfoot className="bg-secondary-50">
                 <tr><td colSpan="3" className="px-6 py-3 text-xs font-bold text-secondary-500 text-right uppercase tracking-wider">Subtotal Extracted</td><td className="px-6 py-3 text-sm font-black text-secondary-900 text-right border-l border-secondary-200/50">₹{order.subtotal.toLocaleString()}</td></tr>
                 <tr><td colSpan="3" className="px-6 py-3 text-xs font-bold text-secondary-500 text-right uppercase tracking-wider">State Tariff (Tax)</td><td className="px-6 py-3 text-sm font-black text-secondary-900 text-right border-l border-secondary-200/50">₹{order.tax.toLocaleString()}</td></tr>
                 {order.deliveryFee > 0 && <tr><td colSpan="3" className="px-6 py-3 text-xs font-bold text-secondary-500 text-right uppercase tracking-wider">Logistics Assessment (Delivery)</td><td className="px-6 py-3 text-sm font-black text-secondary-900 text-right border-l border-secondary-200/50">₹{order.deliveryFee.toLocaleString()}</td></tr>}
                 <tr className="border-t-2 border-secondary-200 bg-gradient-to-r from-primary-900 to-primary-900"><td colSpan="3" className="px-6 py-5 text-sm font-black text-white text-right uppercase tracking-widest">Aggregate Total Settlement</td><td className="px-6 py-5 text-2xl font-black text-white text-right shadow-inner">₹{order.totalAmount.toLocaleString()}</td></tr>
               </tfoot>
             </table>
          </div>

          {/* Financials Protocol */}
          <div className="bg-white rounded-2xl p-6 border border-secondary-200 shadow-sm relative overflow-hidden">
             <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-400 to-teal-500"></div>
             <h4 className="text-xs font-extrabold text-secondary-400 uppercase tracking-widest mb-4 flex items-center border-b border-secondary-100 pb-2">
                <CreditCardIcon className="h-5 w-5 mr-2 text-emerald-500" /> Financials Settlement Protocol
             </h4>
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100"><p className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider mb-1">Clearing Mode</p><p className="text-sm font-black text-secondary-900">{order.payment.method.toUpperCase()}</p></div>
                <div className="bg-secondary-50/50 p-3 rounded-xl border border-secondary-100"><p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-wider mb-1">Clearing Ledger</p><p className="text-sm font-black text-secondary-900">{order.payment.status.toUpperCase()}</p></div>
                {order.payment.transactionId && <div className="col-span-2 bg-secondary-50 p-3 rounded-xl border border-secondary-100"><p className="text-[10px] font-extrabold text-secondary-400 uppercase tracking-wider mb-1">Authorization Receipt (TXN-ID)</p><p className="text-sm font-mono font-bold text-secondary-700">{order.payment.transactionId}</p></div>}
             </div>
          </div>

        </div>

        {/* Action Footer - Sticky */}
        {getNextStatuses().length > 0 && (
          <div className="sticky bottom-0 bg-white/95 backdrop-blur-xl border-t border-secondary-200 p-6 flex items-center justify-end space-x-4 z-20 shadow-[0_-10px_20px_-5px_rgba(0,0,0,0.05)]">
            {getNextStatuses().map((action) => (
              <motion.button
                key={action.status}
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => {
                  if (action.status === 'cancelled') { const reason = window.prompt('Provide Cancellation Protocol Code/Reason:'); if (reason) onUpdateStatus(action.status, reason); }
                  else onUpdateStatus(action.status);
                }}
                className={`inline-flex items-center px-8 py-3.5 text-sm font-extrabold rounded-xl shadow-sm transition-all border ${action.color} ${action.isOutline ? '' : 'text-white hover:shadow-lg'}`}
              >
                {action.label}
              </motion.button>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default ShopOrders;

