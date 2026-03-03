import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCartIcon,
  TrashIcon,
  PlusIcon,
  MinusIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/24/outline';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/helpers';
import toast from 'react-hot-toast';

const Cart = () => {
  const navigate = useNavigate();
  const { cart, updateQuantity, removeFromCart, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast.error('Please login to checkout');
      navigate('/login', { state: { from: '/cart' } });
      return;
    }

    if (cart.items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    navigate('/checkout');
  };

  const handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(productId);
    } else {
      updateQuantity(productId, newQuantity);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="bg-white rounded-lg p-12 shadow-sm">
                <ShoppingCartIcon className="h-24 w-24 text-secondary-300 mx-auto mb-4" />
                <h1 className="text-3xl font-bold mb-4">Your cart is empty</h1>
                <p className="text-secondary-600 mb-8">
                  Looks like you haven't added anything to your cart yet.
                </p>
                <Link to="/" className="btn-primary inline-flex items-center">
                  Start Shopping
                  <ArrowRightIcon className="h-5 w-5 ml-2" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              {/* Shop Header */}
              <div className="p-4 bg-secondary-50 border-b flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600" />
                  <span className="font-semibold">Shop: {cart.shopName || 'Your Cart'}</span>
                </div>
                <button
                  onClick={clearCart}
                  className="text-sm text-red-600 hover:text-red-700 flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Clear Cart
                </button>
              </div>

              {/* Items List */}
              <div className="divide-y">
                <AnimatePresence>
                  {cart.items.map((item) => (
                    <motion.div
                      key={item.productId}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {/* Product Image */}
                        <Link
                          to={`/products/${item.productId}`}
                          className="sm:w-24 sm:h-24 flex-shrink-0"
                        >
                          <img
                            src={item.image || '/images/product-placeholder.jpg'}
                            alt={item.name}
                            className="w-full h-24 sm:h-full object-cover rounded-lg"
                          />
                        </Link>

                        {/* Product Details */}
                        <div className="flex-1">
                          <Link
                            to={`/products/${item.productId}`}
                            className="font-semibold hover:text-primary-600"
                          >
                            {item.name}
                          </Link>
                          <p className="text-sm text-secondary-600 mt-1">
                            Unit: {item.unit}
                          </p>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <p className="font-bold text-primary-600">
                            {formatCurrency(item.price)}
                          </p>
                          <p className="text-sm text-secondary-500">
                            Total: {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                            className="p-1 rounded-md hover:bg-secondary-100"
                            disabled={item.quantity <= 1}
                          >
                            <MinusIcon className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <button
                            onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                            className="p-1 rounded-md hover:bg-secondary-100"
                          >
                            <PlusIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.productId)}
                            className="p-1 ml-2 text-red-600 hover:bg-red-50 rounded-md"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-24">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

              <div className="space-y-3 mb-4">
                <div className="flex justify-between">
                  <span className="text-secondary-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(cart.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Delivery Charge</span>
                  <span className="font-medium">Calculated at checkout</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary-600">Tax</span>
                  <span className="font-medium">Included in price</span>
                </div>
                <div className="border-t pt-3 mt-3">
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span className="text-primary-600">{formatCurrency(cart.total)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="w-full btn-primary py-3"
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Processing...
                    </div>
                  ) : (
                    'Proceed to Checkout'
                  )}
                </button>

                <Link
                  to="/"
                  className="w-full btn-secondary text-center block"
                >
                  Continue Shopping
                </Link>
              </div>

              {/* Accepted Payment Methods */}
              <div className="mt-6 pt-6 border-t">
                <p className="text-sm text-secondary-600 mb-3">Accepted Payment Methods:</p>
                <div className="flex space-x-2">
                  <img src="/images/visa.svg" alt="Visa" className="h-8" />
                  <img src="/images/mastercard.svg" alt="Mastercard" className="h-8" />
                  <img src="/images/rupay.svg" alt="RuPay" className="h-8" />
                  <img src="/images/upi.svg" alt="UPI" className="h-8" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;