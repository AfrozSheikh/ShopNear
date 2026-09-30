import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { ordersApi } from '../../api/orders';
import { formatCurrency, formatDate, parseError } from '../../utils/helpers';
import { ORDER_STATUS_COLORS, PAYMENT_STATUS_COLORS } from '../../utils/constants';
import { getOrderStatusLabel, getPaymentMethodLabel, getPaymentStatusLabel } from '../../utils/orderLedger';
import { resolveImageUrl } from '../../utils/imageUrl';
import ItemVariants from '../../components/order/ItemVariants';
import OrderItemDetails from '../../components/order/OrderItemDetails';
import { getOrderItemImage } from '../../utils/productOptions';
import DeliveryDestination from '../../components/order/DeliveryDestination';
import DeliveryEstimate from '../../components/order/DeliveryEstimate';
import SmartImage from '../../components/ui/SmartImage';

const OrderConfirmation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const response = await ordersApi.getOrderById(id);
      setOrder(response.data.order);
    } catch (error) {
      toast.error(parseError(error) || 'Failed to load order');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
        <div className="container-custom max-w-3xl">
          <div className="animate-pulse space-y-4 sm:space-y-6">
            <div className="mx-auto h-16 w-16 rounded-full bg-secondary-200" />
            <div className="mx-auto h-8 w-64 rounded bg-secondary-200" />
            <div className="h-72 rounded-2xl bg-secondary-200" />
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return null;
  }

  const isPaidOrder = order.paymentStatus === 'success';
  const heading = isPaidOrder ? 'Payment confirmed and order placed' : 'Order placed successfully';
  const subheading = isPaidOrder
    ? 'Your payment was verified successfully. The shop can now process this order.'
    : 'Your order has been created and is waiting for the next fulfillment step.';

  return (
    <div className="min-h-screen bg-secondary-50 py-8 sm:py-12">
      <div className="container-custom max-w-3xl space-y-5 sm:space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircleIcon className="h-10 w-10 text-emerald-600" />
          </div>
          <h1 className="mt-5 text-xl sm:text-2xl lg:text-3xl font-bold text-secondary-900">{heading}</h1>
          <p className="mt-2 text-secondary-600">{subheading}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="overflow-hidden rounded-2xl border border-secondary-200 bg-white shadow-sm"
        >
          <div className="border-b border-secondary-100 px-6 py-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-sm text-secondary-500">Order Number</p>
                <p className="mt-1 text-2xl font-black text-secondary-900">#{order.orderNumber}</p>
                <p className="mt-2 text-sm text-secondary-500">{formatDate(order.createdAt, 'dd MMM yyyy, hh:mm a')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ORDER_STATUS_COLORS[order.status] || 'bg-secondary-100 text-secondary-700'}`}>
                  {getOrderStatusLabel(order.status)}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${PAYMENT_STATUS_COLORS[order.paymentStatus] || 'bg-secondary-100 text-secondary-700'}`}>
                  {getPaymentStatusLabel(order.paymentStatus)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-b border-secondary-100 px-6 py-5 md:grid-cols-3">
            <div className="rounded-2xl bg-secondary-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">Total</p>
              <p className="mt-2 text-2xl font-black text-secondary-900">{formatCurrency(order.totalAmount)}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Paid</p>
              <p className="mt-2 text-2xl font-black text-emerald-700">{formatCurrency(order.amountPaid || 0)}</p>
            </div>
            <div className="rounded-2xl bg-amber-50 px-4 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Remaining</p>
              <p className="mt-2 text-2xl font-black text-amber-700">{formatCurrency(order.amountDue || 0)}</p>
            </div>
          </div>

          <div className="space-y-4 px-6 py-5 text-sm">
            <div className="flex justify-between">
              <span className="text-secondary-600">Shop</span>
              <span className="font-semibold text-secondary-900">{order.shop?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary-600">Payment Method</span>
              <span className="font-semibold text-secondary-900">{getPaymentMethodLabel(order.paymentMethod)}</span>
            </div>
          </div>

          {/* Exactly what was ordered, from the order's own snapshot */}
          <div className="border-t border-secondary-100 px-6 py-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-secondary-500">
              {order.items.length} {order.items.length === 1 ? 'Item' : 'Items'}
            </p>
            <ul className="mt-3 divide-y divide-secondary-100">
              {order.items.map((item, index) => (
                <li key={`${order._id}-${index}`} className="flex gap-3 py-3 first:pt-0 last:pb-0">
<<<<<<< HEAD
                  <SmartImage
                    src={resolveImageUrl(item.image)}
=======
                  <img
                    src={resolveImageUrl(getOrderItemImage(item))}
>>>>>>> 53b7c42bc335231d2812b89e82f85cebb05f1d01
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-xl border border-secondary-100"
                    backdrop={false}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-secondary-900">{item.name}</p>
                    <OrderItemDetails item={item} className="mt-0.5" />
                    <ItemVariants variants={item.variants} layout="rows" className="mt-1" />
                    <p className="mt-1 text-sm text-secondary-500">
                      {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 font-bold text-secondary-900">{formatCurrency(item.totalPrice)}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-4 border-t border-secondary-100 px-6 py-5 md:grid-cols-2">
            <div className="rounded-2xl bg-secondary-50 px-4 py-4">
              <DeliveryDestination order={order} compact />
            </div>
            <DeliveryEstimate order={order} />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <Link to={`/orders/${order._id}`} className="flex-1 rounded-xl bg-primary-600 px-5 py-3 text-center text-sm font-semibold text-white">
            View Order Details
          </Link>
          <Link to="/" className="flex-1 rounded-xl border border-secondary-200 px-5 py-3 text-center text-sm font-semibold text-secondary-700">
            Continue Shopping
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
