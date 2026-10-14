import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  PhoneIcon,
  TruckIcon,
  BuildingStorefrontIcon,
  CurrencyRupeeIcon,
  ArrowTopRightOnSquareIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { CheckBadgeIcon } from '@heroicons/react/24/solid';
import { ordersApi } from '../../api/orders';
import { formatCurrency } from '../../utils/helpers';
import { formatDeliveryAddress, getDeliveryMapsUrl } from '../../utils/deliveryShare';

export default function PublicDeliveryPage() {
  const { token } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // OTP Verification state
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState(null);
  const [verifySuccess, setVerifySuccess] = useState(false);

  const fetchOrder = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      const res = await ordersApi.getPublicDeliveryOrder(token);
      setOrder(res.data?.order);
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid or expired delivery link.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [token]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!otp || otp.trim().length !== 6) {
      setVerifyError('Please enter a valid 6-digit OTP provided by the customer.');
      return;
    }

    try {
      setVerifying(true);
      setVerifyError(null);
      const res = await ordersApi.verifyPublicDeliveryOtp(token, otp.trim());
      setVerifySuccess(true);
      setOrder(res.data?.order);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Invalid OTP. Please ask the customer again.';
      setVerifyError(msg);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-600 font-medium text-sm">Loading delivery details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center space-y-4">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
            <ExclamationTriangleIcon className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Delivery Link Not Found</h2>
          <p className="text-sm text-slate-600">{error || 'This delivery link is either invalid or has expired.'}</p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Go to Buyntra Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDelivered = order.status === 'completed' || order.deliveryVerification?.verified;
  const mapsUrl = getDeliveryMapsUrl(order);
  const addressText = formatDeliveryAddress(order?.deliveryDetails?.address);
  const customerPhone = order?.deliveryDetails?.contactNumber || order?.customer?.phone;
  const isCollectCash = order?.amountDue > 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-16 font-sans">
      <Helmet>
        <title>Order #{order.orderNumber} - Delivery Verification | Buyntra</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      {/* Header bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-xs">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-lg">
              B
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-base">Buyntra Delivery</span>
              <span className="block text-[11px] text-slate-500 font-medium">Safe OTP Verification</span>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
              isDelivered
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isDelivered ? 'Delivered' : order.status.replace(/_/g, ' ')}
          </span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {/* Verification Success or Verification Card */}
        {isDelivered ? (
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl p-6 shadow-md text-center space-y-2">
            <CheckBadgeIcon className="w-16 h-16 mx-auto text-emerald-100" />
            <h2 className="text-xl font-extrabold tracking-tight">Delivery Successfully Verified!</h2>
            <p className="text-emerald-50 text-sm">
              This order has been verified with customer OTP and marked as completed.
            </p>
            {order.deliveryVerification?.verifiedAt && (
              <p className="text-emerald-100 text-xs pt-1 font-mono">
                Verified at: {new Date(order.deliveryVerification.verifiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
              </p>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <ShieldCheckIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">OTP Verification Required</h2>
                <p className="text-xs text-slate-500">Ask the customer for their 6-digit delivery OTP</p>
              </div>
            </div>

            {verifyError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start space-x-2 text-rose-700 text-xs">
                <ExclamationTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{verifyError}</span>
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Customer 6-Digit OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="0 0 0 0 0 0"
                  className="w-full text-center text-2xl font-bold tracking-[0.4em] py-3 px-4 rounded-xl border-2 border-indigo-200 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 outline-none transition-all placeholder:text-slate-300 placeholder:tracking-normal placeholder:font-normal placeholder:text-base font-mono"
                  disabled={verifying}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={verifying || otp.length !== 6}
                className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold text-sm tracking-wide shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center space-x-2"
              >
                {verifying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <CheckCircleIcon className="w-5 h-5" />
                    <span>Verify & Mark Delivered</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Payment Collect Notice Banner */}
        <div
          className={`rounded-2xl p-4 border flex items-center justify-between ${
            isCollectCash
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isCollectCash ? 'bg-amber-200 text-amber-800' : 'bg-emerald-200 text-emerald-800'
              }`}
            >
              <CurrencyRupeeIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Payment Collection
              </p>
              <p className="text-sm font-bold">
                {isCollectCash ? (
                  <span className="text-amber-800 font-extrabold text-base">
                    Collect {formatCurrency(order.amountDue)} (Cash)
                  </span>
                ) : (
                  <span className="text-emerald-800 font-bold">
                    Prepaid / Nothing to Collect
                  </span>
                )}
              </p>
            </div>
          </div>
          <span className="text-xs font-medium px-2 py-1 bg-white rounded-lg border border-slate-200 shadow-2xs">
            {order.paymentMethod || 'Online'}
          </span>
        </div>

        {/* Customer & Delivery Address Card */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Order #{order.orderNumber}
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">
                {order.customer?.fullName || 'Customer'}
              </h3>
            </div>
            {customerPhone && (
              <a
                href={`tel:${customerPhone}`}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs border border-emerald-200 transition-colors shadow-2xs"
              >
                <PhoneIcon className="w-4 h-4" />
                <span>Call Customer</span>
              </a>
            )}
          </div>

          {/* Delivery Address */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-start space-x-2 text-slate-600 text-sm">
              <MapPinIcon className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-slate-800">{addressText || 'Address not specified'}</p>
                {order?.deliveryDetails?.instructions && (
                  <p className="text-xs text-amber-700 mt-1 bg-amber-50 p-2 rounded-lg border border-amber-100">
                    <span className="font-semibold">Note:</span> {order.deliveryDetails.instructions}
                  </p>
                )}
              </div>
            </div>

            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs border border-slate-200 transition-colors"
              >
                <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                <span>Open in Google Maps</span>
              </a>
            )}
          </div>
        </div>

        {/* Shop Info Card */}
        {order.shop && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <BuildingStorefrontIcon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pickup From Shop</p>
                <p className="text-sm font-bold text-slate-800">{order.shop.name}</p>
                {order.shop.address?.city && (
                  <p className="text-xs text-slate-500">{order.shop.address.city}</p>
                )}
              </div>
            </div>
            {order.shop.phone && (
              <a
                href={`tel:${order.shop.phone}`}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Call Shop
              </a>
            )}
          </div>
        )}

        {/* Order Items */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <ShoppingBagIcon className="w-5 h-5 text-slate-400" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Items to Deliver ({order.items?.length || 0})
            </h4>
          </div>

          <div className="divide-y divide-slate-100">
            {(order.items || []).map((item, idx) => (
              <div key={item._id || idx} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-slate-800">{item.name}</span>
                  <span className="text-xs text-slate-500 block">Qty: {item.quantity}</span>
                </div>
                <span className="font-medium text-slate-700">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between font-bold text-slate-900 text-base">
            <span>Total Bill</span>
            <span>{formatCurrency(order.totalAmount || order.pricing?.total)}</span>
          </div>
        </div>
      </main>
    </div>
  );
}
