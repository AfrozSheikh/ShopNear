import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  TruckIcon,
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-purple-100 text-purple-800';
      case 'out_for_delivery':
        return 'bg-indigo-100 text-indigo-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage and track customer orders
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex space-x-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="block w-48 pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
          >
            <option value="all">All Orders</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Stats summary */}
          <div className="flex space-x-4 ml-auto">
            {data?.stats?.map((stat) => (
              <div key={stat._id} className="text-sm">
                <span className="font-medium text-gray-900">{stat._id}:</span>{' '}
                <span className="text-gray-600">{stat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {data?.orders.map((order) => (
            <li key={order._id}>
              <div className="px-4 py-4 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <p className="text-sm font-medium text-blue-600 truncate">
                      Order #{order.orderNumber}
                    </p>
                    <span className={`ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(order.status)}`}>
                      {order.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  <div className="ml-2 flex-shrink-0 flex">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="mr-2 text-blue-600 hover:text-blue-900"
                    >
                      <EyeIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2 sm:flex sm:justify-between">
                  <div className="sm:flex">
                    <p className="flex items-center text-sm text-gray-500">
                      Customer: {order.customer.name}
                    </p>
                    <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                      Items: {order.items.length}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                    <p>
                      Total: ₹{order.totalAmount}
                    </p>
                    <p className="ml-6">
                      {format(new Date(order.createdAt), 'MMM dd, yyyy h:mm a')}
                    </p>
                  </div>
                </div>

                {/* Quick action buttons for pending orders */}
                {order.status === 'pending' && (
                  <div className="mt-4 flex space-x-2">
                    <button
                      onClick={() => updateStatusMutation.mutate({
                        orderId: order._id,
                        status: 'confirmed',
                      })}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircleIcon className="h-4 w-4 mr-1" />
                      Accept
                    </button>
                    <button
                      onClick={() => {
                        const reason = window.prompt('Please provide rejection reason:');
                        if (reason) {
                          updateStatusMutation.mutate({
                            orderId: order._id,
                            status: 'rejected',
                            reason,
                          });
                        }
                      }}
                      className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                    >
                      <XCircleIcon className="h-4 w-4 mr-1" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdateStatus={(status, reason) => 
            updateStatusMutation.mutate({ 
              orderId: selectedOrder._id, 
              status, 
              reason 
            })
          }
        />
      )}
    </div>
  );
}

// Order Details Modal
function OrderDetailsModal({ order, onClose, onUpdateStatus }) {
  const [reason, setReason] = useState('');

  const getNextStatuses = () => {
    switch (order.status) {
      case 'confirmed':
        return [
          { status: 'processing', label: 'Start Processing', color: 'blue' },
          { status: 'cancelled', label: 'Cancel', color: 'red' },
        ];
      case 'processing':
        return [
          { status: 'ready', label: 'Mark as Ready', color: 'green' },
          { status: 'cancelled', label: 'Cancel', color: 'red' },
        ];
      case 'ready':
        return [
          { status: 'out_for_delivery', label: 'Out for Delivery', color: 'indigo' },
        ];
      case 'out_for_delivery':
        return [
          { status: 'delivered', label: 'Mark as Delivered', color: 'green' },
        ];
      case 'delivered':
        return [
          { status: 'completed', label: 'Complete Order', color: 'green' },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900">
            Order #{order.orderNumber}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-4">
          {/* Status Timeline */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Order Timeline</h4>
            <div className="flow-root">
              <ul className="-mb-8">
                {order.statusHistory.map((event, idx) => (
                  <li key={idx}>
                    <div className="relative pb-8">
                      {idx !== order.statusHistory.length - 1 && (
                        <span
                          className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                          aria-hidden="true"
                        />
                      )}
                      <div className="relative flex space-x-3">
                        <div>
                          <span className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center ring-8 ring-white">
                            <CheckCircleIcon className="h-5 w-5 text-white" />
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                          <div>
                            <p className="text-sm text-gray-500">
                              {event.status.replace('_', ' ').toUpperCase()}
                              {event.note && (
                                <span className="font-medium text-gray-700">
                                  {' '} - {event.note}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="text-right text-sm whitespace-nowrap text-gray-500">
                            <time dateTime={event.timestamp}>
                              {format(new Date(event.timestamp), 'MMM dd, h:mm a')}
                            </time>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Customer Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Customer Details</h4>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-900 font-medium">{order.customer.name}</p>
                <p className="text-sm text-gray-500">{order.customer.email}</p>
                <p className="text-sm text-gray-500">{order.customer.phone}</p>
              </div>
            </div>

            {order.delivery.type === 'delivery' && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Delivery Address</h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-900">{order.delivery.address.street}</p>
                  <p className="text-sm text-gray-500">
                    {order.delivery.address.city}, {order.delivery.address.state} - {order.delivery.address.zipCode}
                  </p>
                  {order.delivery.instructions && (
                    <p className="text-sm text-gray-500 mt-2">
                      Instructions: {order.delivery.instructions}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Order Items */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Order Items</h4>
            <div className="bg-gray-50 rounded-lg overflow-hidden overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Price</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Quantity</th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-sm text-gray-900">{item.productName}</td>
                      <td className="px-4 py-2 text-sm text-gray-900 text-right">₹{item.price}</td>
                      <td className="px-4 py-2 text-sm text-gray-900 text-right">{item.quantity}</td>
                      <td className="px-4 py-2 text-sm text-gray-900 text-right">₹{item.totalPrice}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-100">
                  <tr>
                    <td colSpan="3" className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                      Subtotal:
                    </td>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                      ₹{order.subtotal}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan="3" className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                      Tax:
                    </td>
                    <td className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                      ₹{order.tax}
                    </td>
                  </tr>
                  {order.deliveryFee > 0 && (
                    <tr>
                      <td colSpan="3" className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                        Delivery Fee:
                      </td>
                      <td className="px-4 py-2 text-sm font-medium text-gray-900 text-right">
                        ₹{order.deliveryFee}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td colSpan="3" className="px-4 py-2 text-base font-bold text-gray-900 text-right">
                      Total:
                    </td>
                    <td className="px-4 py-2 text-base font-bold text-gray-900 text-right">
                      ₹{order.totalAmount}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment Information */}
          <div className="mb-6">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Payment Information</h4>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Method</p>
                  <p className="text-sm font-medium text-gray-900">
                    {order.payment.method.toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <p className="text-sm font-medium text-gray-900">
                    {order.payment.status.toUpperCase()}
                  </p>
                </div>
                {order.payment.transactionId && (
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Transaction ID</p>
                    <p className="text-sm text-gray-900">{order.payment.transactionId}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          {getNextStatuses().length > 0 && (
            <div className="border-t border-gray-200 pt-4">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Update Status</h4>
              <div className="flex space-x-2">
                {getNextStatuses().map((action) => (
                  <button
                    key={action.status}
                    onClick={() => {
                      if (action.status === 'cancelled') {
                        const reason = window.prompt('Please provide cancellation reason:');
                        if (reason) onUpdateStatus(action.status, reason);
                      } else {
                        onUpdateStatus(action.status);
                      }
                    }}
                    className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-${action.color}-600 hover:bg-${action.color}-700`}
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShopOrders;