import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/@tanstack/react-query';
import api from '../../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  ShoppingBagIcon,
  MapPinIcon,
  CreditCardIcon,
  TruckIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  StarIcon,
} from '@heroicons/react/24/outline';

function OrderDetails() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const { data: order, isLoading, refetch } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      const response = await api.get(`/orders/${orderId}`);
      return response.data;
    },
    refetchInterval: 30000, // Poll every 30 seconds for updates
  });

  const cancelOrderMutation = useMutation({
    mutationFn: async () => {
      const response = await api.patch(`/orders/${orderId}/status`, {
        status: 'cancelled',
        reason: 'Cancelled by customer',
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Order cancelled successfully');
      refetch();
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to cancel order');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/orders', {
        shopId: order.shop.id,
        items: order.items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        delivery: order.delivery,
        payment: { method: 'online' },
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Order placed successfully!');
      navigate(`/checkout/${data.order._id}`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.error || 'Failed to reorder');
    },
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
      case 'confirmed':
      case 'processing':
        return <ShoppingBagIcon className="h-5 w-5 text-primary-500" />;
      case 'out_for_delivery':
        return <TruckIcon className="h-5 w-5 text-primary-500" />;
      case 'delivered':
      case 'completed':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'cancelled':
      case 'rejected':
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      default:
        return <ClockIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'confirmed':
      case 'processing':
        return 'bg-primary-100 text-primary-800';
      case 'out_for_delivery':
        return 'bg-primary-100 text-primary-800';
      case 'delivered':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-8 sm:py-12">
        <p className="text-gray-500">Order not found</p>
        <button
          onClick={() => navigate('/orders')}
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const canReorder = ['delivered', 'completed', 'cancelled', 'rejected'].includes(order.status);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header with Actions */}
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Order #{order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Placed on {format(new Date(order.createdAt), 'MMMM dd, yyyy')}
          </p>
        </div>
        <div className="flex space-x-3">
          {canCancel && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to cancel this order?')) {
                  cancelOrderMutation.mutate();
                }
              }}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <XCircleIcon className="h-4 w-4 mr-2 text-red-500" />
              Cancel Order
            </button>
          )}
          {canReorder && (
            <button
              onClick={() => reorderMutation.mutate()}
              disabled={reorderMutation.isPending}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
            >
              <ArrowPathIcon className="h-4 w-4 mr-2" />
              {reorderMutation.isPending ? 'Processing...' : 'Reorder'}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        {/* Status Banner */}
        <div className={`px-6 py-4 ${getStatusColor(order.status)}`}>
          <div className="flex items-center">
            {getStatusIcon(order.status)}
            <span className="ml-2 font-medium">
              Order Status: {order.status.replace('_', ' ').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Order Progress */}
        <div className="px-6 py-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Order Progress</h2>
          <div className="relative">
            <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-gray-200">
              <div
                style={{
                  width: `${
                    order.status === 'delivered' || order.status === 'completed'
                      ? 100
                      : order.status === 'confirmed'
                      ? 25
                      : order.status === 'processing'
                      ? 50
                      : order.status === 'out_for_delivery'
                      ? 75
                      : order.status === 'cancelled' || order.status === 'rejected'
                      ? 0
                      : 0
                  }%`,
                }}
                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${
                  order.status === 'cancelled' || order.status === 'rejected'
                    ? 'bg-red-600'
                    : 'bg-primary-600'
                }`}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span className={order.status !== 'cancelled' ? 'text-primary-600 font-medium' : ''}>Pending</span>
              <span className={['confirmed', 'processing', 'out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-primary-600 font-medium' : ''}>Confirmed</span>
              <span className={['processing', 'out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-primary-600 font-medium' : ''}>Processing</span>
              <span className={['out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-primary-600 font-medium' : ''}>Out for Delivery</span>
              <span className={['delivered', 'completed'].includes(order.status) ? 'text-primary-600 font-medium' : ''}>Delivered</span>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="px-6 py-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Timeline</h2>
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
                        <span className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                          event.status === 'delivered' || event.status === 'completed'
                            ? 'bg-green-500'
                            : event.status === 'cancelled' || event.status === 'rejected'
                            ? 'bg-red-500'
                            : 'bg-primary-500'
                        }`}>
                          {event.status === 'delivered' || event.status === 'completed' ? (
                            <CheckCircleIcon className="h-5 w-5 text-white" />
                          ) : event.status === 'cancelled' || event.status === 'rejected' ? (
                            <XCircleIcon className="h-5 w-5 text-white" />
                          ) : (
                            <ClockIcon className="h-5 w-5 text-white" />
                          )}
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

        {/* Shop Information */}
        <div className="px-6 py-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Shop Details</h2>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-12 w-12 rounded-full bg-primary-600 flex items-center justify-center text-white text-lg font-bold">
                {order.shop.name[0]}
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-900">{order.shop.name}</p>
              <p className="text-sm text-gray-500">{order.shop.contact}</p>
              <button
                onClick={() => navigate(`/shop/${order.shop.id}`)}
                className="mt-1 text-xs text-primary-600 hover:text-primary-800"
              >
                View Shop Profile →
              </button>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="px-6 py-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Order Items</h2>
          <div className="space-y-4">
            {order.items.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-2">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{item.productName}</p>
                  <p className="text-xs text-gray-500">Quantity: {item.quantity}</p>
                  {item.attributes && Object.keys(item.attributes).length > 0 && (
                    <p className="text-xs text-gray-400">
                      {Object.entries(item.attributes).map(([key, value]) => (
                        <span key={key} className="mr-2">{key}: {value}</span>
                      ))}
                    </p>
                  )}
                </div>
                <p className="text-sm font-medium text-gray-900">₹{item.totalPrice}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Order Summary */}
        <div className="px-6 py-6 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Order Summary</h2>
          <dl className="space-y-2">
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600">Subtotal</dt>
              <dd className="text-sm font-medium text-gray-900">₹{order.subtotal}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600">Tax</dt>
              <dd className="text-sm font-medium text-gray-900">₹{order.tax}</dd>
            </div>
            {order.deliveryFee > 0 && (
              <div className="flex items-center justify-between">
                <dt className="text-sm text-gray-600">Delivery Fee</dt>
                <dd className="text-sm font-medium text-gray-900">₹{order.deliveryFee}</dd>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              <dt className="text-base font-medium text-gray-900">Total</dt>
              <dd className="text-base font-medium text-gray-900">₹{order.totalAmount}</dd>
            </div>
          </dl>
        </div>

        {/* Delivery Information */}
        {order.delivery && (
          <div className="px-6 py-6 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <TruckIcon className="h-5 w-5 mr-2 text-gray-400" />
              Delivery Information
            </h2>
            {order.delivery.type === 'delivery' ? (
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Address:</span> {order.delivery.address.street}, {order.delivery.address.city}, {order.delivery.address.state} - {order.delivery.address.zipCode}
                </p>
                {order.delivery.instructions && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Instructions:</span> {order.delivery.instructions}
                  </p>
                )}
                {order.delivery.estimatedTime && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Estimated Delivery:</span> {format(new Date(order.delivery.estimatedTime), 'MMM dd, yyyy h:mm a')}
                  </p>
                )}
                {order.delivery.deliveredAt && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Delivered At:</span> {format(new Date(order.delivery.deliveredAt), 'MMM dd, yyyy h:mm a')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-600">Pickup from store</p>
            )}
          </div>
        )}

        {/* Payment Information */}
        <div className="px-6 py-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <CreditCardIcon className="h-5 w-5 mr-2 text-gray-400" />
            Payment Information
          </h2>
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Method:</span> {order.payment.method.toUpperCase()}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Status:</span>{' '}
              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                order.payment.status === 'paid' ? 'bg-green-100 text-green-800' :
                order.payment.status === 'failed' ? 'bg-red-100 text-red-800' :
                'bg-yellow-100 text-yellow-800'
              }`}>
                {order.payment.status.toUpperCase()}
              </span>
            </p>
            {order.payment.transactionId && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Transaction ID:</span> {order.payment.transactionId}
              </p>
            )}
            {order.payment.paidAt && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Paid At:</span> {format(new Date(order.payment.paidAt), 'MMM dd, yyyy h:mm a')}
              </p>
            )}
          </div>
        </div>

        {/* Rate Order Section (if delivered) */}
        {order.status === 'delivered' && !order.rated && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-900">Rate your experience</h3>
                <p className="text-xs text-gray-500">Your feedback helps us improve</p>
              </div>
              <button
                onClick={() => {/* Open rating modal */}}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700"
              >
                <StarIcon className="h-4 w-4 mr-2" />
                Write a Review
              </button>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
          <button
            onClick={() => navigate('/orders')}
            className="text-sm text-primary-600 hover:text-primary-800"
          >
            ← Back to Orders
          </button>
          <button
            onClick={() => window.print()}
            className="text-sm text-gray-600 hover:text-gray-800"
          >
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;