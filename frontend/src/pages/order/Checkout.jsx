import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import {
  MapPinIcon,
  PhoneIcon,
  CreditCardIcon,
  BuildingStorefrontIcon,
  TruckIcon,
  ClockIcon,
  HomeIcon,
  BriefcaseIcon,
  CheckBadgeIcon,
  PlusIcon,
  ClipboardDocumentListIcon,
  ShoppingBagIcon,
  MapIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLocation } from '../../context/LocationContext';
import { ordersApi } from '../../api/orders';
import { shopsApi } from '../../api/shops';
import LocationPickerModal from '../../components/location/LocationPickerModal';
import { authApi } from '../../api/auth';
import { paymentsApi } from '../../api/payments';
import { creditAccountsApi } from '../../api/creditAccounts';
import { formatCurrency, parseError } from '../../utils/helpers';
import { isPreciseLocation } from '../../utils/geo';
import { describeDeliveryPricing } from '../../utils/deliveryCharge';
import ShopOrderingBanner from '../../components/shop/ShopOrderingBanner';
import {
  CREDIT_ACCOUNT_STATUS,
  FULFILLMENT_TYPE,
  ORDER_TYPE,
  PAYMENT_METHODS,
} from '../../utils/constants';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/style.css';
import toast from 'react-hot-toast';
import { getShopImage, resolveImageUrl } from '../../utils/imageUrl';
import { formatVariants, variantsToSelection } from '../../utils/productOptions';
import ItemVariants from '../../components/order/ItemVariants';
import SmartImage from '../../components/ui/SmartImage';
import { Spinner } from '../../components/ui/Loader';
import { Skeleton } from '../../components/ui/Skeleton';
import { trackConversion } from '../../utils/referral';

// Keep only the address parts the map lookup actually found.
const stripEmpty = (parts) =>
  Object.fromEntries(Object.entries(parts).filter(([, value]) => Boolean(value)));

// Why the order can't be placed yet (or that it will be a pre-order).
const CheckoutNotices = ({ orderingStatus, minOrderShortfall, minOrderAmount, quoteError }) => (
  <>
    <ShopOrderingBanner orderingStatus={orderingStatus} />
    {minOrderShortfall > 0 && (
      <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
        Add {formatCurrency(minOrderShortfall)} more to order for delivery (minimum order {formatCurrency(minOrderAmount)}),
        or choose store pickup.
      </p>
    )}
    {quoteError && (
      <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{quoteError}</p>
    )}
  </>
);

const Checkout = () => {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const { location: userLocation } = useLocation();

  const [loading, setLoading] = useState(false);
  const [shop, setShop] = useState(null);
  const [creditAccount, setCreditAccount] = useState(null);
  const [creditLoading, setCreditLoading] = useState(false);
  const [requestingCredit, setRequestingCredit] = useState(false);
  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [creditLimitInput, setCreditLimitInput] = useState('');
  const [showMobileSummary, setShowMobileSummary] = useState(false);

  // Address state
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState({
    street: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [contactNumber, setContactNumber] = useState(user?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS.RAZORPAY);
  const [fulfillmentType, setFulfillmentType] = useState(FULFILLMENT_TYPE.DELIVERY);
  // A pin the customer placed for this address; cleared when the address changes.
  const [pickedPin, setPickedPin] = useState(null);
  const [pinPickerOpen, setPinPickerOpen] = useState(false);

  // The server prices the checkout (items, tax, delivery for the distance) and
  // says whether the shop is taking orders, so what is shown here is what the
  // order will charge.
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState(null);
  const quoteRequest = useRef(0);

  const isPickup = fulfillmentType === FULFILLMENT_TYPE.PICKUP;
  const deliveryAvailable = isPickup || (quote ? quote.deliveryAvailable : true);
  const deliveryCharge = isPickup ? 0 : quote?.deliveryCharge ?? 0;
  const deliveryDistance = isPickup ? null : quote?.distanceKm ?? null;
  const subtotal = quote?.subtotal ?? cart.total;
  const taxTotal = quote?.taxTotal ?? 0;
  const payableTotal = quote ? quote.total : cart.total;
  const minOrderShortfall = isPickup ? 0 : quote?.minOrderShortfall || 0;
  const orderingStatus = quote?.orderingStatus || shop?.orderingStatus || null;
  const ordersBlocked = Boolean(orderingStatus && !orderingStatus.acceptingOrders);
  const canPlaceOrder = !loading && deliveryAvailable && !ordersBlocked && minOrderShortfall === 0 && !quoteError;
  // Until the address can be located only the minimum charge (the base, or the
  // first km) is known; per-km pricing may add to it.
  const deliveryChargeIsEstimate = !isPickup && Boolean(quote?.deliveryPending) && (quote?.deliveryRates?.chargePerKm || 0) > 0;
  const deliveryChargeLabel = isPickup
    ? 'Pickup (Free)'
    : deliveryCharge > 0
      ? `${deliveryChargeIsEstimate ? 'from ' : ''}${formatCurrency(deliveryCharge)}`
      : 'Free';
  const freeDeliveryGap = !isPickup && quote && quote.deliveryRates?.freeAbove > 0 && !quote.freeDeliveryApplied && deliveryCharge > 0
    ? quote.deliveryRates.freeAbove - subtotal
    : 0;
  const canUsePayLater =
    creditAccount?.status === CREDIT_ACCOUNT_STATUS.APPROVED &&
    (creditAccount?.availableCredit || 0) >= payableTotal;

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm();

  useEffect(() => {
    if (cart.items.length === 0) {
      navigate('/cart');
      return;
    }
    fetchShopDetails();
    fetchCreditAccount();
    fetchSavedAddresses();
    // Preload the Razorpay SDK ahead of checkout so the "Place Order" tap can
    // open the gateway immediately — on Android, awaiting a CDN script load
    // inside the click handler can push razorpay.open() past the point the
    // browser still treats it as user-gesture-initiated, causing the gateway
    // to silently fail to open.
    loadRazorpayScript();
  }, [cart.shopId]);

  // Where the delivery radius is measured from: the pin the customer placed,
  // else the saved address's own pin, else — only for a new address — their
  // current location when it is exact (a GPS fix or a map pin, not a searched
  // area). A saved address without a pin is located by the server instead of
  // being measured from wherever the customer happens to be browsing.
  const selectedSavedAddress = !useNewAddress
    ? savedAddresses.find((addr) => addr._id === selectedAddressId)
    : null;
  const deliveryPin = useMemo(() => {
    if (pickedPin) return { ...pickedPin, source: 'picked' };
    const saved = selectedSavedAddress?.location;
    if (saved?.lat != null && saved?.lng != null) {
      return { lat: saved.lat, lng: saved.lng, address: 'Saved pin for this address', source: 'saved' };
    }
    if (useNewAddress && isPreciseLocation(userLocation)) {
      return { lat: userLocation.lat, lng: userLocation.lng, address: userLocation.address, source: 'current' };
    }
    return null;
  }, [pickedPin, selectedSavedAddress, useNewAddress, userLocation]);

  // Only ids, quantities and the chosen options are sent; the server prices
  // every line itself from the product.
  const orderItems = useMemo(() => cart.items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    ...(item.variants?.length ? { variants: variantsToSelection(item.variants) } : {}),
  })), [cart.items]);

  const addressComplete = Boolean(deliveryAddress.street && deliveryAddress.city && deliveryAddress.pincode);

  // Re-price whenever the cart, the address, the pin or the fulfilment changes.
  // Debounced so typing an address doesn't send a request per keystroke.
  useEffect(() => {
    if (!shop || orderItems.length === 0) return undefined;
    const requestId = ++quoteRequest.current;
    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const response = await ordersApi.quoteOrder({
          shopId: cart.shopId,
          items: orderItems,
          fulfillmentType,
          ...(fulfillmentType === FULFILLMENT_TYPE.DELIVERY && addressComplete ? {
            deliveryDetails: {
              address: {
                ...deliveryAddress,
                ...(deliveryPin ? { location: { lat: deliveryPin.lat, lng: deliveryPin.lng } } : {}),
              },
            },
          } : {}),
        });
        if (requestId !== quoteRequest.current) return;
        setQuote(response.data.quote);
        setQuoteError(null);
      } catch (error) {
        if (requestId !== quoteRequest.current) return;
        // A refusal about the cart itself (sold out, item removed) blocks the
        // order. A network or rate-limit hiccup doesn't: the server prices and
        // checks everything again when the order is placed.
        const status = error.response?.status;
        setQuoteError(status && status >= 400 && status < 500 && status !== 429 ? parseError(error) : null);
      } finally {
        if (requestId === quoteRequest.current) setQuoteLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [
    shop, cart.shopId, orderItems, fulfillmentType, addressComplete,
    deliveryAddress.street, deliveryAddress.area, deliveryAddress.city, deliveryAddress.state, deliveryAddress.pincode,
    deliveryPin?.lat, deliveryPin?.lng,
  ]);

  useEffect(() => {
    if (paymentMethod === PAYMENT_METHODS.PAY_LATER && !canUsePayLater) {
      setPaymentMethod(PAYMENT_METHODS.RAZORPAY);
    }
  }, [canUsePayLater, paymentMethod]);

  const fetchShopDetails = async () => {
    try {
      const response = await shopsApi.getShopById(cart.shopId);
      setShop(response.data.shop);
    } catch (error) {
      toast.error('Failed to load shop details');
    }
  };

  const fetchCreditAccount = async () => {
    try {
      setCreditLoading(true);
      const response = await creditAccountsApi.getMyShopAccount(cart.shopId);
      setCreditAccount(response.data.account || null);
    } catch (error) {
      setCreditAccount(null);
    } finally {
      setCreditLoading(false);
    }
  };

  const fetchSavedAddresses = async () => {
    try {
      const response = await authApi.getAddresses();
      const addresses = response.data.addresses || [];
      setSavedAddresses(addresses);

      // Pre-select the default address
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id);
        setDeliveryAddress({
          street: defaultAddr.street,
          area: defaultAddr.area || '',
          city: defaultAddr.city,
          state: defaultAddr.state,
          pincode: defaultAddr.pincode,
        });
        setUseNewAddress(false);
      } else {
        setUseNewAddress(true);
      }
    } catch (error) {
      console.error('Failed to fetch addresses');
      setUseNewAddress(true);
    }
  };

  const handleSelectAddress = (address) => {
    setPickedPin(null);
    setSelectedAddressId(address._id);
    setDeliveryAddress({
      street: address.street,
      area: address.area || '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    });
    setUseNewAddress(false);
  };

  // A pin from the map / GPS. Its street, area, city, state and pincode fill the
  // address form so the customer only adds the house details. A pin placed while
  // a saved address is selected is a different address, so switch to a new one.
  const handlePinPicked = ({ lat, lng, address, details }) => {
    setPickedPin({ lat, lng, address });
    if (!details) {
      toast.error('Pin set, but we could not read its address — please type it in');
      return;
    }
    const fromPin = {
      street: details.street,
      area: details.area,
      city: details.city,
      state: details.state,
      pincode: details.pincode,
    };
    if (!useNewAddress && savedAddresses.length > 0) {
      setSelectedAddressId(null);
      setUseNewAddress(true);
      setDeliveryAddress({ street: '', area: '', city: '', state: '', pincode: '', ...stripEmpty(fromPin) });
    } else {
      setDeliveryAddress((current) => ({ ...current, ...stripEmpty(fromPin) }));
    }
    toast.success('Address filled from the pin — add your house / flat number');
  };

  const handleUseNewAddress = () => {
    setPickedPin(null);
    setSelectedAddressId(null);
    setUseNewAddress(true);
    setDeliveryAddress({ street: '', area: '', city: '', state: '', pincode: '' });
  };

  const loadRazorpayScript = () => {
    if (window.Razorpay) {
      return Promise.resolve(true);
    }

    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      return new Promise((resolve) => {
        existing.addEventListener('load', () => resolve(true), { once: true });
        existing.addEventListener('error', () => resolve(false), { once: true });
      });
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-js';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRequestCredit = () => {
    setCreditLimitInput('');
    setCreditModalOpen(true);
  };

  const submitCreditRequest = async (e) => {
    e.preventDefault();
    const trimmed = creditLimitInput.trim();
    const requestedLimit = trimmed ? Number(trimmed) : undefined;

    if (trimmed && (Number.isNaN(requestedLimit) || requestedLimit <= 0)) {
      toast.error('Requested limit must be a valid positive number');
      return;
    }

    try {
      setRequestingCredit(true);
      await creditAccountsApi.requestCreditAccount({
        shopId: cart.shopId,
        requestedLimit,
      });
      toast.success('Pay later request sent to the shop owner');
      setCreditModalOpen(false);
      fetchCreditAccount();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to request pay later access');
    } finally {
      setRequestingCredit(false);
    }
  };

  const closePendingOnlineOrder = async (orderId, reason) => {
    try {
      await paymentsApi.abandonPayment({ orderId, reason });
    } catch (error) {
      console.error('Failed to close pending online order:', error);
    }
  };

  const handleRazorpayPayment = async (orderData) => {
    const res = await loadRazorpayScript();
    if (!res) {
      await closePendingOnlineOrder(
        orderData.order._id,
        'Razorpay checkout SDK failed to load before payment confirmation'
      );
      toast.error('Razorpay SDK failed to load');
      return;
    }

    let checkoutClosed = false;
    const finalizeFailedCheckout = async (reason, message) => {
      if (checkoutClosed) {
        return;
      }

      checkoutClosed = true;
      await closePendingOnlineOrder(orderData.order._id, reason);
      if (message) {
        toast.error(message);
      }
    };

    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      // No `amount` here on purpose: with an order_id, Razorpay bills the amount
      // recorded on the order. Sending a client-side rupees * 100 only risks a
      // float mismatch against what the backend already registered.
      currency: 'INR',
      name: 'Buyntra',
      description: `Order for ${shop.name}`,
      order_id: orderData.payment.razorpayOrderId,
      handler: async (response) => {
        try {
          // Verify payment
          await paymentsApi.verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });

          checkoutClosed = true;
          toast.success('Payment successful!');
          clearCart({ silent: true });
          // Straight to live tracking for the new order.
          navigate(`/orders/${orderData.order._id}`, { replace: true, state: { justPlaced: true } });
        } catch (error) {
          await finalizeFailedCheckout(
            'Payment verification failed after checkout completion',
            'Payment verification failed. Please place the order again.'
          );
        }
      },
      modal: {
        ondismiss: async () => {
          await finalizeFailedCheckout(
            'Checkout dismissed by customer before payment confirmation',
            'Payment was not completed. The pending order attempt has been closed.'
          );
        },
      },
      prefill: {
        name: user?.fullName,
        email: user?.email,
        contact: contactNumber,
      },
      theme: {
        color: '#2563eb',
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.on('payment.failed', async (response) => {
      const gatewayReason = response?.error?.description || 'Payment failed at the gateway';
      await finalizeFailedCheckout(gatewayReason, gatewayReason);
    });
    razorpay.open();
  };

  const onSubmit = async (data) => {
    if (!contactNumber) {
      toast.error('Please provide contact number');
      return;
    }

    // Address is only required for delivery orders
    if (fulfillmentType === FULFILLMENT_TYPE.DELIVERY) {
      if (!deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.pincode) {
        toast.error('Please provide a complete delivery address');
        return;
      }
    }

    try {
      setLoading(true);

      // Save new address to profile if user opted in
      if (useNewAddress && saveNewAddress) {
        try {
          await authApi.addAddress({
            label: 'Home',
            ...deliveryAddress,
            // Only a pin placed for this address; the browsing location may be elsewhere.
            ...(pickedPin ? { location: { lat: pickedPin.lat, lng: pickedPin.lng } } : {}),
            isDefault: savedAddresses.length === 0,
          });
        } catch (err) {
          console.error('Failed to save address to profile:', err);
        }
      }

      const orderData = {
        shopId: cart.shopId,
        items: orderItems,
        paymentMethod,
        fulfillmentType,
        orderType: cart.orderType || ORDER_TYPE.SINGLE,
        deliveryDetails: fulfillmentType === FULFILLMENT_TYPE.DELIVERY ? {
          address: {
            ...deliveryAddress,
            // The delivery pin: prices the delivery, is checked against the
            // shop's delivery radius, and lets the shop navigate to the customer.
            ...(deliveryPin ? { location: { lat: deliveryPin.lat, lng: deliveryPin.lng } } : {}),
          },
          contactNumber,
          instructions: data.instructions,
        } : { contactNumber },
      };

      const response = await ordersApi.createOrder(orderData);
      trackConversion('order');

      if (paymentMethod === PAYMENT_METHODS.RAZORPAY) {
        await handleRazorpayPayment(response.data);
      } else {
        toast.success('Order placed successfully!');
        clearCart({ silent: true });
        // Straight to live tracking for the new order.
        navigate(`/orders/${response.data.order._id}`, { replace: true, state: { justPlaced: true } });
      }
    } catch (error) {
      toast.error(parseError(error) || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const getLabelIcon = (label) => {
    switch (label) {
      case 'Work':
        return <BriefcaseIcon className="h-4 w-4" />;
      case 'Home':
      default:
        return <HomeIcon className="h-4 w-4" />;
    }
  };

  if (cart.items.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] pt-4 pb-28 md:py-8">
      <div className="container-custom">
        {/* Flipkart-style 3-step checkout progress indicator */}
        <div className="mb-5 sm:mb-6 bg-white rounded-2xl border border-secondary-200/80 shadow-xs px-4 py-3.5">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            {[
              { n: '1', label: 'Review Items', done: true },
              { n: '2', label: isPickup ? 'Store Pickup' : 'Address', done: isPickup || addressComplete },
              { n: '3', label: 'Payment', done: false, active: isPickup || addressComplete },
            ].map((step, idx, arr) => (
              <React.Fragment key={step.n}>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center transition-colors ${
                      step.done
                        ? 'bg-emerald-600 text-white'
                        : step.active
                          ? 'bg-primary-600 text-white ring-4 ring-primary-100'
                          : 'bg-secondary-200 text-secondary-600'
                    }`}
                  >
                    {step.done ? '✓' : step.n}
                  </span>
                  <span className={`text-xs sm:text-sm font-bold ${step.done || step.active ? 'text-secondary-900' : 'text-secondary-500'}`}>
                    {step.label}
                  </span>
                </div>
                {idx < arr.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 sm:mx-4 rounded-full ${step.done ? 'bg-emerald-500' : 'bg-secondary-200'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <h1 className="hidden md:block text-2xl font-extrabold text-secondary-900 mb-5">Checkout</h1>

        <div className="grid lg:grid-cols-3 gap-4 sm:gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">

              {/* List Order notice */}
              {cart.orderType === ORDER_TYPE.LIST && (
                <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-primary-50 to-primary-50 border-2 border-primary-200 rounded-2xl">
                  <ClipboardDocumentListIcon className="h-6 w-6 text-primary-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-primary-800">List Order Checkout</p>
                    <p className="text-sm text-primary-600 mt-0.5">
                      You are checking out a grouped list of {cart.items.length} item{cart.items.length > 1 ? 's' : ''} from {cart.shopName || 'this shop'}.
                      A single payment will be made for the entire list.
                    </p>
                  </div>
                </div>
              )}

              {/* Items: product, chosen specialities, quantity and price */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-lg shadow-sm p-4 sm:p-6"
              >
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <ShoppingBagIcon className="h-5 w-5 mr-2 text-primary-600" />
                  Your Items ({cart.items.length})
                </h2>
                <ul className="divide-y divide-secondary-100">
                  {cart.items.map((item) => (
                    <li key={item.lineId} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                      <SmartImage
                        src={resolveImageUrl(item.image)}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-xl border border-secondary-100"
                        backdrop={false}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-secondary-900 line-clamp-2">{item.name}</p>
                        <ItemVariants variants={item.variants} className="mt-1" />
                        <p className="mt-1 text-sm text-secondary-500">
                          Qty {item.quantity} × {formatCurrency(item.price)}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-secondary-900">{formatCurrency(item.price * item.quantity)}</p>
                    </li>
                  ))}
                </ul>
              </motion.div>

              {/* Fulfillment Type Selection */}
              {shop && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-lg shadow-sm p-4 sm:p-6"
                >
                  <h2 className="text-xl font-semibold mb-4 flex items-center">
                    <TruckIcon className="h-5 w-5 mr-2 text-primary-600" />
                    How would you like to receive your order?
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <label
                      className={`flex flex-col items-center justify-center p-3 sm:p-5 border-2 rounded-2xl cursor-pointer transition-all text-center ${
                        fulfillmentType === FULFILLMENT_TYPE.DELIVERY
                          ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                          : 'border-secondary-200 hover:border-secondary-300'
                      } ${
                        !shop.isDeliveryAvailable ? 'opacity-40 cursor-not-allowed' : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="fulfillmentType"
                        value={FULFILLMENT_TYPE.DELIVERY}
                        checked={fulfillmentType === FULFILLMENT_TYPE.DELIVERY}
                        onChange={() => shop.isDeliveryAvailable && setFulfillmentType(FULFILLMENT_TYPE.DELIVERY)}
                        className="sr-only"
                        disabled={!shop.isDeliveryAvailable}
                      />
                      <TruckIcon className={`h-6 w-6 sm:h-8 sm:w-8 mb-1.5 ${fulfillmentType === FULFILLMENT_TYPE.DELIVERY ? 'text-primary-600' : 'text-secondary-400'}`} />
                      <span className={`font-bold text-xs sm:text-sm ${fulfillmentType === FULFILLMENT_TYPE.DELIVERY ? 'text-primary-700' : 'text-secondary-600'}`}>
                        Home Delivery
                      </span>
                      {!shop.isDeliveryAvailable && (
                        <span className="text-[11px] text-secondary-400 mt-0.5">Not available</span>
                      )}
                      {shop.isDeliveryAvailable && (
                        <span className="text-[11px] text-secondary-500 mt-0.5">{describeDeliveryPricing(shop)}</span>
                      )}
                    </label>

                    <label
                      className={`flex flex-col items-center justify-center p-3 sm:p-5 border-2 rounded-2xl cursor-pointer transition-all text-center ${
                        fulfillmentType === FULFILLMENT_TYPE.PICKUP
                          ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                          : 'border-secondary-200 hover:border-secondary-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fulfillmentType"
                        value={FULFILLMENT_TYPE.PICKUP}
                        checked={fulfillmentType === FULFILLMENT_TYPE.PICKUP}
                        onChange={() => setFulfillmentType(FULFILLMENT_TYPE.PICKUP)}
                        className="sr-only"
                      />
                      <BuildingStorefrontIcon className={`h-6 w-6 sm:h-8 sm:w-8 mb-1.5 ${fulfillmentType === FULFILLMENT_TYPE.PICKUP ? 'text-primary-600' : 'text-secondary-400'}`} />
                      <span className={`font-bold text-xs sm:text-sm ${fulfillmentType === FULFILLMENT_TYPE.PICKUP ? 'text-primary-700' : 'text-secondary-600'}`}>
                        Store Pickup
                      </span>
                      <span className="text-[11px] text-emerald-600 font-medium mt-0.5">Free · No charge</span>
                    </label>
                  </div>

                  {fulfillmentType === FULFILLMENT_TYPE.PICKUP && (
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                      <BuildingStorefrontIcon className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-amber-800">Store Pickup Selected</p>
                        <p className="text-xs text-amber-700 mt-0.5">
                          {shop.address?.street}, {shop.address?.city} — The shop will notify you when your order is ready for collection.
                        </p>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
              {/* Delivery Address — only shown for delivery orders */}
              {fulfillmentType === FULFILLMENT_TYPE.DELIVERY && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-lg shadow-sm p-4 sm:p-6"
              >
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <MapPinIcon className="h-5 w-5 mr-2 text-primary-600" />
                  Delivery Address
                </h2>

                {/* Saved Addresses */}
                {savedAddresses.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-medium text-secondary-600 mb-3">Select a saved address</p>
                    <div className="space-y-3">
                      {savedAddresses.map((addr) => (
                        <label
                          key={addr._id}
                          className={`flex items-start p-4 border rounded-lg cursor-pointer transition-all ${
                            selectedAddressId === addr._id && !useNewAddress
                              ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                              : 'border-secondary-200 hover:border-secondary-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name="savedAddress"
                            checked={selectedAddressId === addr._id && !useNewAddress}
                            onChange={() => handleSelectAddress(addr)}
                            className="mt-1 mr-3 text-primary-600"
                          />
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="flex items-center text-sm font-semibold text-secondary-800">
                                {getLabelIcon(addr.label)}
                                <span className="ml-1">{addr.label}</span>
                              </span>
                              {addr.isDefault && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-secondary-700">{addr.street}{addr.area ? `, ${addr.area}` : ''}</p>
                            <p className="text-sm text-secondary-500">
                              {addr.city}, {addr.state} - {addr.pincode}
                            </p>
                          </div>
                        </label>
                      ))}

                      {/* Use New Address option */}
                      <label
                        className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${
                          useNewAddress
                            ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                            : 'border-secondary-200 hover:border-secondary-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={useNewAddress}
                          onChange={handleUseNewAddress}
                          className="mr-3 text-primary-600"
                        />
                        <PlusIcon className="h-4 w-4 mr-2 text-secondary-500" />
                        <span className="text-sm font-medium text-secondary-700">Use a different address</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Manual Address Form (shown when no saved addresses or "use new" selected) */}
                {(useNewAddress || savedAddresses.length === 0) && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {savedAddresses.length > 0 && (
                        <p className="text-sm font-medium text-secondary-600">Enter new address</p>
                      )}
                      <button
                        type="button"
                        onClick={() => setPinPickerOpen(true)}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-sm font-semibold text-primary-700 hover:bg-primary-100"
                      >
                        <MapIcon className="h-4 w-4" />
                        Detect / pick on map
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-secondary-700 mb-2">
                          Street Address *
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress.street}
                          onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })}
                          className="input-field"
                          placeholder="House No., Building, Street"
                          required
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-secondary-700 mb-2">
                          Area / Locality
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress.area}
                          onChange={(e) => setDeliveryAddress({ ...deliveryAddress, area: e.target.value })}
                          className="input-field"
                          placeholder="e.g. CIDCO"
                          maxLength={200}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">
                          City *
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress.city}
                          onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })}
                          className="input-field"
                          placeholder="City"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">
                          State *
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress.state}
                          onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })}
                          className="input-field"
                          placeholder="State"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-secondary-700 mb-2">
                          Pincode *
                        </label>
                        <input
                          type="text"
                          value={deliveryAddress.pincode}
                          onChange={(e) => setDeliveryAddress({ ...deliveryAddress, pincode: e.target.value })}
                          className="input-field"
                          placeholder="6-digit pincode"
                          required
                          pattern="[0-9]{6}"
                        />
                      </div>
                    </div>

                    {/* Save to profile checkbox */}
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={saveNewAddress}
                        onChange={(e) => setSaveNewAddress(e.target.checked)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-secondary-300 rounded"
                      />
                      <span className="text-sm text-secondary-700">Save this address to my profile</span>
                    </label>
                  </div>
                )}

                {/* Delivery pin — what the shop's delivery radius is measured from */}
                <div className={`mt-4 flex items-start gap-3 rounded-lg border p-3 sm:p-4 ${
                  deliveryAvailable ? 'border-secondary-200 bg-secondary-50' : 'border-red-200 bg-red-50'
                }`}>
                  <MapPinIcon className={`mt-0.5 h-5 w-5 shrink-0 ${deliveryAvailable ? 'text-primary-600' : 'text-red-600'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-secondary-800">Delivery pin</p>
                    <p className="text-sm text-secondary-600 line-clamp-2">
                      {deliveryPin
                        ? deliveryPin.address || 'Pinned location'
                        : 'No pin set. We locate the address above to work out the distance.'}
                      {deliveryDistance != null && ` · ${deliveryDistance.toFixed(1)} km from ${shop?.name || 'the shop'}`}
                    </p>
                    {shop?.isDeliveryAvailable && (
                      <p className={`mt-1 text-xs font-medium ${deliveryAvailable ? 'text-secondary-500' : 'text-red-600'}`}>
                        {deliveryAvailable
                          ? quote?.deliveryPending && addressComplete
                            ? quote.deliveryMessage
                            : `${shop.name} delivers within ${shop.deliveryRadius} km · Delivery: ${describeDeliveryPricing(shop)}`
                          : quote?.deliveryMessage || `Delivery Not Available for Your Location. ${shop.name} delivers within ${shop.deliveryRadius} km. Choose pickup or a different address.`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinPickerOpen(true)}
                    className="shrink-0 text-sm font-semibold text-primary-600 hover:text-primary-700"
                  >
                    {deliveryPin ? 'Change pin' : 'Set pin'}
                  </button>
                </div>
                <LocationPickerModal
                  open={pinPickerOpen}
                  onClose={() => setPinPickerOpen(false)}
                  onSelect={handlePinPicked}
                  initialPlace={pickedPin}
                  title="Set Delivery Pin"
                />
              </motion.div>
              )}

              {/* Contact Information */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-lg shadow-sm p-4 sm:p-6"
              >
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <PhoneIcon className="h-5 w-5 mr-2 text-primary-600" />
                  Contact Information
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Contact Number *
                    </label>
                    <PhoneInput
                      country={'in'}
                      value={contactNumber}
                      onChange={setContactNumber}
                      inputProps={{
                        required: true,
                      }}
                      containerClass="w-full"
                      inputClass="!w-full !h-12 !pl-12 !border-secondary-300 !rounded-lg focus:!border-primary-500 focus:!ring-1 focus:!ring-primary-500"
                      buttonClass="!border-secondary-300 !rounded-l-lg"
                      dropdownClass="!rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-secondary-700 mb-2">
                      Delivery Instructions (Optional)
                    </label>
                    <textarea
                      {...register('instructions')}
                      rows="3"
                      className="input-field"
                      placeholder="e.g., Leave at door, call on arrival, etc."
                    ></textarea>
                  </div>
                </div>
              </motion.div>

              {/* Payment Method */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white rounded-lg shadow-sm p-4 sm:p-6"
              >
                <h2 className="text-xl font-semibold mb-4 flex items-center">
                  <CreditCardIcon className="h-5 w-5 mr-2 text-primary-600" />
                  Payment Method
                </h2>

                <div className="space-y-3">
                  <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 border rounded-2xl cursor-pointer hover:bg-secondary-50 transition-all">
                    <div className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={PAYMENT_METHODS.RAZORPAY}
                        checked={paymentMethod === PAYMENT_METHODS.RAZORPAY}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                      />
                      <div>
                        <span className="font-bold text-secondary-900 text-sm sm:text-base">Online Payment</span>
                        <p className="text-xs text-secondary-500">
                          Pay via Credit/Debit Card, UPI, Net Banking
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 pl-7 sm:pl-0 flex-wrap">
                      <span className="px-2 py-0.5 bg-secondary-100 text-secondary-700 text-[10px] font-bold rounded-md tracking-wide">CARDS</span>
                      <span className="px-2 py-0.5 bg-secondary-100 text-secondary-700 text-[10px] font-bold rounded-md tracking-wide">UPI</span>
                      <span className="px-2 py-0.5 bg-secondary-100 text-secondary-700 text-[10px] font-bold rounded-md tracking-wide">NETBANKING</span>
                    </div>
                  </label>

                  <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-secondary-50">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={PAYMENT_METHODS.CASH}
                      checked={paymentMethod === PAYMENT_METHODS.CASH}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mr-3"
                    />
                    <div className="flex-1">
                      <span className="font-medium">Cash on Delivery</span>
                      <p className="text-sm text-secondary-500">
                        Pay with cash when you receive your order
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-center p-4 border rounded-lg transition-colors ${
                      canUsePayLater ? 'cursor-pointer hover:bg-secondary-50' : 'opacity-60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={PAYMENT_METHODS.PAY_LATER}
                      checked={paymentMethod === PAYMENT_METHODS.PAY_LATER}
                      onChange={(e) => canUsePayLater && setPaymentMethod(e.target.value)}
                      className="mr-3"
                      disabled={!canUsePayLater}
                    />
                    <div className="flex-1">
                      <span className="font-medium">Pay Later</span>
                      <p className="text-sm text-secondary-500">
                        Use your approved shop credit and settle the balance later in bulk.
                      </p>
                      {creditAccount?.status === CREDIT_ACCOUNT_STATUS.APPROVED && (
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          Available credit: {formatCurrency(creditAccount.availableCredit || 0)}
                        </p>
                      )}
                    </div>
                  </label>
                </div>

                <div className="mt-4 rounded-2xl border border-secondary-200 bg-secondary-50 p-4">
                  {creditLoading ? (
                    <div role="status" aria-busy="true" className="space-y-2">
                      <span className="sr-only">Checking pay later eligibility</span>
                      <Skeleton className="h-3.5 w-3/5" />
                      <Skeleton className="h-3 w-4/5" />
                    </div>
                  ) : creditAccount?.status === CREDIT_ACCOUNT_STATUS.APPROVED ? (
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-emerald-700">Pay later is active for this shop.</p>
                      <p className="text-secondary-600">
                        Credit limit: {formatCurrency(creditAccount.creditLimit || 0)} • Available now: {formatCurrency(creditAccount.availableCredit || 0)}
                      </p>
                      {!canUsePayLater && (
                        <p className="text-amber-700">
                          This order total is higher than your currently available credit.
                        </p>
                      )}
                    </div>
                  ) : creditAccount?.status === CREDIT_ACCOUNT_STATUS.REQUESTED ? (
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-amber-700">Your pay later request is pending approval.</p>
                      <p className="text-secondary-600">
                        Use online payment or cash for now. Once approved, you will be able to place future orders on credit.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-secondary-900">Need pay later access?</p>
                        <p className="text-secondary-600">
                          Ask the shop owner to approve a customer credit account for you.
                        </p>
                        {creditAccount?.statusReason && (
                          <p className="mt-2 text-red-600">Latest shop note: {creditAccount.statusReason}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestCredit}
                        disabled={requestingCredit}
                        className="rounded-xl border border-primary-200 px-4 py-2 text-sm font-semibold text-primary-700 disabled:opacity-50"
                      >
                        {requestingCredit ? 'Sending Request...' : 'Request Pay Later Access'}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl md:rounded-lg shadow-sm p-4 md:p-6 lg:sticky lg:top-24 space-y-4 md:space-y-6">
              <h2 className="text-base md:text-xl font-extrabold md:font-semibold">Order Summary</h2>

              {/* Shop Info */}
              {shop && (
                <div className="flex items-center space-x-3 pb-4 border-b">
                  <SmartImage
                    src={getShopImage(shop)}
                    alt={shop.name}
                    className="w-12 h-12 rounded-lg"
                    backdrop={false}
                  />
                  <div>
                    <p className="font-semibold">{shop.name}</p>
                    <p className="text-xs text-secondary-500">{shop.address?.city}</p>
                  </div>
                </div>
              )}

              {/* Items */}
              <div className="space-y-3">
                {cart.items.map((item) => (
                  <div key={item.lineId} className="flex justify-between gap-2 text-sm">
                    <span className="min-w-0 text-secondary-600">
                      {item.name} x {item.quantity}
                      {item.variants?.length > 0 && (
                        <span className="block text-xs text-secondary-400">{formatVariants(item.variants)}</span>
                      )}
                    </span>
                    <span className="font-medium">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Delivery Info */}
              {shop && (
                <div className="pt-4 border-t space-y-2">
                  <div className="flex items-center text-sm text-secondary-600">
                    <TruckIcon className="h-4 w-4 mr-2" />
                    {shop.isDeliveryAvailable ? (
                      deliveryAvailable ? (
                        <span className="text-green-600">
                          Delivery available{deliveryDistance != null ? ` (${deliveryDistance.toFixed(1)} km away)` : ''}
                          <span className="block text-xs text-secondary-500">{describeDeliveryPricing(shop)}</span>
                        </span>
                      ) : (
                        <span className="text-red-600 font-semibold">
                          Delivery Not Available for Your Location (delivers within {shop.deliveryRadius} km)
                        </span>
                      )
                    ) : (
                      <span>Pickup only</span>
                    )}
                  </div>
                  {shop.isDeliveryAvailable && deliveryAvailable && (
                    <div className="flex items-center text-sm text-secondary-600">
                      <ClockIcon className="h-4 w-4 mr-2 shrink-0" />
                      The shop confirms the delivery time after accepting
                    </div>
                  )}
                </div>
              )}

              {/* Price Breakdown */}
              <div className="pt-4 border-t space-y-2">
                <div className="flex justify-between">
                  <span className="text-secondary-600">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {taxTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-secondary-600">Tax (GST)</span>
                    <span>{formatCurrency(taxTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-secondary-600">
                    Delivery Charge{deliveryDistance != null ? ` (${deliveryDistance.toFixed(1)} km)` : ''}
                  </span>
                  <span className={isPickup || (!quote?.deliveryPending && deliveryCharge === 0) ? 'text-emerald-600 font-medium' : ''}>
                    {deliveryChargeLabel}
                  </span>
                </div>
                {!isPickup && quote?.freeDeliveryApplied && (
                  <p className="text-xs text-emerald-600">
                    Free delivery on orders above {formatCurrency(quote.deliveryRates.freeAbove)}
                  </p>
                )}
                {freeDeliveryGap > 0 && (
                  <p className="text-xs text-emerald-700">Add {formatCurrency(freeDeliveryGap)} more for free delivery</p>
                )}
                {deliveryChargeIsEstimate && (
                  <p className="text-xs text-secondary-500">Set a delivery pin to see the exact charge. It depends on distance.</p>
                )}
                <div className="flex justify-between font-bold text-lg pt-2">
                  <span>Total</span>
                  <span className="text-primary-600">
                    {quoteLoading ? <Spinner size="sm" /> : formatCurrency(payableTotal)}
                  </span>
                </div>
              </div>

              <CheckoutNotices
                orderingStatus={orderingStatus}
                minOrderShortfall={minOrderShortfall}
                minOrderAmount={quote?.minOrderAmount}
                quoteError={quoteError}
              />

              {/* Place Order Button — desktop only */}
              <button
                onClick={handleSubmit(onSubmit)}
                disabled={!canPlaceOrder}
                className="hidden md:block w-full btn-primary py-3"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Spinner size="sm" />
                    Processing...
                  </div>
                ) : (
                  `Place Order • ${formatCurrency(payableTotal)}`
                )}
              </button>

              {!deliveryAvailable && (
                <p className="text-xs text-center text-red-600">
                  Your delivery pin is outside this shop&apos;s {shop?.deliveryRadius} km delivery area. Choose pickup or change the address or pin.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky place-order bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-secondary-200 shadow-[0_-4px_25px_-4px_rgba(0,0,0,0.12)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <p className="text-[10px] font-semibold text-secondary-500 uppercase tracking-wider">Total Amount</p>
            <p className="text-xl font-extrabold text-secondary-900 leading-none">{formatCurrency(payableTotal)}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowMobileSummary(!showMobileSummary)}
            className="text-xs font-bold text-primary-600 hover:text-primary-700 underline"
          >
            {showMobileSummary ? 'Hide Details ▲' : 'View Details ▼'}
          </button>
        </div>
        {(ordersBlocked || minOrderShortfall > 0 || quoteError) && (
          <p className="mb-2 text-xs font-semibold text-red-600 text-center">
            {ordersBlocked
              ? 'This shop is closed and not taking orders right now'
              : quoteError || `Add ${formatCurrency(minOrderShortfall)} more for delivery`}
          </p>
        )}
        <button
          onClick={handleSubmit(onSubmit)}
          disabled={!canPlaceOrder}
          className="w-full py-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 active:scale-[0.98] text-white font-extrabold text-base shadow-lg shadow-primary-600/30 disabled:opacity-60 transition-all flex items-center justify-center gap-2"
        >
          {loading ? <><Spinner size="sm" /> Processing…</> : `Place Order • ${formatCurrency(payableTotal)}`}
        </button>
      </div>

      {/* Mobile Order Summary Sheet */}
      <AnimatePresence>
        {showMobileSummary && (
          <div
            className="md:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
            onClick={() => setShowMobileSummary(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-full bg-white rounded-t-3xl p-3.5 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-secondary-100 pb-3">
                <h3 className="font-extrabold text-base text-secondary-900">Order Summary ({cart.items.length} items)</h3>
                <button
                  onClick={() => setShowMobileSummary(false)}
                  className="w-7 h-7 rounded-full bg-secondary-100 text-secondary-600 font-bold flex items-center justify-center text-xs"
                >
                  ✕
                </button>
              </div>

              {shop && (
                <div className="flex items-center gap-3 p-3 bg-secondary-50 rounded-xl">
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-secondary-900 truncate">{shop.name}</p>
                    <p className="text-[11px] text-secondary-500 truncate">{shop.address?.street}, {shop.address?.city}</p>
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-40 overflow-y-auto">
                {cart.items.map((item) => (
                  <div key={item.lineId} className="flex justify-between text-xs sm:text-sm">
                    <span className="text-secondary-700 font-medium truncate pr-2">
                      {item.name} × {item.quantity}
                      {item.variants?.length > 0 && ` (${item.variants.map((variant) => variant.value).join(', ')})`}
                    </span>
                    <span className="font-bold text-secondary-900 shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-secondary-100 pt-3 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between text-secondary-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {taxTotal > 0 && (
                  <div className="flex justify-between text-secondary-600">
                    <span>Tax (GST)</span>
                    <span>{formatCurrency(taxTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-secondary-600">
                  <span>{isPickup ? 'Fulfillment' : `Delivery${deliveryDistance != null ? ` (${deliveryDistance.toFixed(1)} km)` : ''}`}</span>
                  <span>{isPickup ? 'Store Pickup (Free)' : deliveryChargeLabel}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm sm:text-base pt-2 border-t text-secondary-900">
                  <span>Total Payable</span>
                  <span className="text-primary-600">{formatCurrency(payableTotal)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Accessible modal replacing window.prompt for Pay-Later credit request */}
      <Dialog open={creditModalOpen} onClose={() => setCreditModalOpen(false)} className="relative z-[80]">
        <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-secondary-100">
            <DialogTitle className="text-base font-extrabold text-secondary-900">
              Request Pay Later (Khata)
            </DialogTitle>
            <p className="text-xs text-secondary-600 mt-1.5 leading-relaxed">
              Ask <strong>{shop?.name || 'this shop'}</strong> for credit access so you can order now and settle later.
            </p>
            <form onSubmit={submitCreditRequest} className="mt-4 space-y-4">
              <div>
                <label htmlFor="credit-limit-input" className="block text-xs font-bold text-secondary-700 mb-1.5">
                  Requested Credit Limit (₹, optional)
                </label>
                <input
                  id="credit-limit-input"
                  type="number"
                  min="1"
                  value={creditLimitInput}
                  onChange={(e) => setCreditLimitInput(e.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full rounded-xl border border-secondary-300 px-3.5 py-2.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreditModalOpen(false)}
                  className="flex-1 rounded-xl border border-secondary-200 px-4 py-2.5 text-sm font-bold text-secondary-700 hover:bg-secondary-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={requestingCredit}
                  className="flex-1 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-700 disabled:opacity-50"
                >
                  {requestingCredit ? 'Sending…' : 'Send Request'}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
};

export default Checkout;
