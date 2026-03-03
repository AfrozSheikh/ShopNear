import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/@tanstack/react-query';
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
} from '@heroicons/react/24/outline';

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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
      case 'confirmed':
      case 'processing':
        return <ShoppingBagIcon className="h-5 w-5 text-blue-500" />;
      case 'out_for_delivery':
        return <TruckIcon className="h-5 w-5 text-purple-500" />;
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
        return 'bg-blue-100 text-blue-800';
      case 'out_for_delivery':
        return 'bg-purple-100 text-purple-800';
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Order not found</p>
        <button
          onClick={() => navigate('/orders')}
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
        >
          Back to Orders
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">
                Order #{order.orderNumber}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Placed on {format(new Date(order.createdAt), 'MMMM dd, yyyy')}
              </p>
            </div>
            <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(order.status)}`}>
              {order.status.replace('_', ' ').toUpperCase()}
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
                      : 0
                  }%`,
                }}
                className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-blue-600"
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span className={order.status !== 'cancelled' ? 'text-blue-600 font-medium' : ''}>Pending</span>
              <span className={['confirmed', 'processing', 'out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-blue-600 font-medium' : ''}>Confirmed</span>
              <span className={['processing', 'out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-blue-600 font-medium' : ''}>Processing</span>
              <span className={['out_for_delivery', 'delivered', 'completed'].includes(order.status) ? 'text-blue-600 font-medium' : ''}>Out for Delivery</span>
              <span className={['delivered', 'completed'].includes(order.status) ? 'text-blue-600 font-medium' : ''}>Delivered</span>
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

        {/* Actions */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <button
            onClick={() => navigate('/orders')}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            ← Back to Orders
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;