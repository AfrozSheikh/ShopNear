import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { useCart } from '../../context/CartContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { formatCurrency } from '../../utils/helpers';
import {
  MapPinIcon,
  ShoppingBagIcon,
  StarIcon,
  BuildingStorefrontIcon,
  TruckIcon,
  ChevronLeftIcon,
  MinusIcon,
  PlusIcon,
  TagIcon,
  CheckCircleIcon,
  XCircleIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { resolveImageUrl } from '../../utils/imageUrl';

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const response = await api.get(`/products/${id}`);
      return response.data.data.product;
    },
  });

  const handleAddToCart = () => {
    if (!user) {
      toast.error('Please login to add items to cart');
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only customers can add items to cart');
      return;
    }
    if (!product?.isInStock) {
      toast.error('This product is out of stock');
      return;
    }
    if (addToCart(product, product.shop, shop?.name, quantity) === false) return;
    toast.success(`${product.name} added to cart`);
  };

  const handleBuyNow = () => {
    if (!user) {
      toast.error('Please login to buy');
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      toast.error('Only customers can purchase products');
      return;
    }
    if (!product?.isInStock) {
      toast.error('This product is out of stock');
      return;
    }
    if (addToCart(product, product.shop, shop?.name, quantity) === false) return;
    navigate('/cart');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-secondary-50">
        <div className="container-custom py-8">
          <div className="bg-white rounded-2xl p-4 sm:p-6 animate-pulse">
            <div className="grid md:grid-cols-2 gap-4 sm:gap-8">
              <div className="aspect-square bg-secondary-200 rounded-2xl" />
              <div className="space-y-4">
                <div className="h-8 bg-secondary-200 rounded-lg w-3/4" />
                <div className="h-6 bg-secondary-200 rounded-lg w-1/3" />
                <div className="h-4 bg-secondary-200 rounded-lg w-full" />
                <div className="h-4 bg-secondary-200 rounded-lg w-2/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="min-h-screen bg-secondary-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-100 flex items-center justify-center">
            <XCircleIcon className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-secondary-900 mb-2">Product not found</h2>
          <p className="text-secondary-500 mb-6">This product may no longer be available.</p>
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const shop = product.shopDetails;
  const allImages = product.images?.length ? product.images : [];
  const currentImage = allImages[selectedImage];
  const discountPercent =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const RatingStars = ({ rating }) => (
    <div className="flex items-center">
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star}>
          {star <= Math.floor(rating || 0) ? (
            <StarIconSolid className="h-4 w-4 text-amber-400" />
          ) : (
            <StarIcon className="h-4 w-4 text-amber-300" />
          )}
        </span>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-secondary-50">
      <div className="container-custom py-6">
        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-secondary-500 hover:text-secondary-700 mb-6 group transition-colors"
        >
          <ChevronLeftIcon className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium">Back</span>
        </button>

        <div className="bg-white rounded-2xl shadow-sm border border-secondary-100 overflow-hidden">
          <div className="grid md:grid-cols-2 gap-0">
            {/* Image Gallery */}
            <div className="p-4 sm:p-6 bg-secondary-50">
              <div className="aspect-square rounded-2xl overflow-hidden bg-white border border-secondary-100 relative">
                <img
                  src={resolveImageUrl(currentImage?.url)}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
                {discountPercent > 0 && (
                  <span className="absolute top-3 left-3 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                    {discountPercent}% OFF
                  </span>
                )}
                <span
                  className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold ${
                    product.isInStock
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {product.isInStock ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
              {allImages.length > 1 && (
                <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
                  {allImages.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                        selectedImage === i
                          ? 'border-primary-500 shadow-md'
                          : 'border-secondary-200 hover:border-primary-300'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={`Product view ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="p-4 sm:p-6 flex flex-col">
              {product.category && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-bold w-fit mb-3 capitalize">
                  <TagIcon className="h-3 w-3 mr-1" />
                  {product.category}
                </span>
              )}

              <h1 className="text-2xl font-extrabold text-secondary-900 leading-tight mb-2">
                {product.name}
              </h1>

              {product.brand && (
                <p className="text-sm text-secondary-400 font-medium mb-3">by {product.brand}</p>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3 mb-4">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary-600">
                  {formatCurrency(product.price)}
                </span>
                {product.mrp && product.mrp > product.price && (
                  <span className="text-lg text-secondary-400 line-through">
                    {formatCurrency(product.mrp)}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                    Save {discountPercent}%
                  </span>
                )}
              </div>

              {product.unit && (
                <p className="text-sm text-secondary-500 mb-4">
                  Per {product.quantity || 1} {product.unit}
                </p>
              )}

              {/* Description */}
              {product.description && (
                <p className="text-secondary-600 text-sm leading-relaxed mb-5">
                  {product.description}
                </p>
              )}

              {/* Stock status */}
              <div className="flex items-center gap-2 mb-5">
                {product.isInStock ? (
                  <>
                    <CheckCircleIcon className="h-5 w-5 text-emerald-500" />
                    <span className="text-sm font-semibold text-emerald-700">
                      In Stock
                      {product.availableQuantity > 0 && product.availableQuantity <= 10 && (
                        <span className="ml-1 text-amber-600">
                          — only {product.availableQuantity} left!
                        </span>
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircleIcon className="h-5 w-5 text-red-500" />
                    <span className="text-sm font-semibold text-red-700">Out of Stock</span>
                  </>
                )}
              </div>

              {/* Quantity + Add to Cart + Buy Now */}
              {product.isInStock && (
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-secondary-200 rounded-xl overflow-hidden">
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="px-3 py-2.5 hover:bg-secondary-50 transition-colors"
                      >
                        <MinusIcon className="h-4 w-4 text-secondary-600" />
                      </button>
                      <span className="px-4 py-2.5 text-sm font-bold text-secondary-900 min-w-[3rem] text-center border-x border-secondary-200">
                        {quantity}
                      </span>
                      <button
                        onClick={() =>
                          setQuantity((q) =>
                            Math.min(product.availableQuantity || 99, q + 1)
                          )
                        }
                        className="px-3 py-2.5 hover:bg-secondary-50 transition-colors"
                      >
                        <PlusIcon className="h-4 w-4 text-secondary-600" />
                      </button>
                    </div>
                    <span className="text-sm text-secondary-400">Qty</span>
                  </div>
                  <div className="flex gap-3">
                    <motion.button
                      onClick={handleAddToCart}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 flex items-center justify-center gap-2 px-5 py-3 border-2 border-primary-600 text-primary-600 rounded-xl font-bold hover:bg-primary-50 transition-all"
                    >
                      <ShoppingBagIcon className="h-5 w-5" />
                      Add to Cart
                    </motion.button>
                    <motion.button
                      onClick={handleBuyNow}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-primary-600 to-primary-600 text-white rounded-xl font-bold shadow-md shadow-primary-500/20 hover:shadow-lg transition-all"
                    >
                      <BoltIcon className="h-5 w-5" />
                      Buy Now
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Shop card */}
              {shop && (
                <Link
                  to={`/shops/${product.shop}`}
                  className="block mt-auto border border-secondary-100 rounded-2xl p-4 hover:border-primary-200 hover:bg-primary-50/30 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-primary-100 flex-shrink-0">
                      {shop.images?.[0]?.url ? (
                        <img
                          src={shop.images[0].url}
                          alt={shop.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <BuildingStorefrontIcon className="h-6 w-6 text-primary-500" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-secondary-900 group-hover:text-primary-600 transition-colors truncate">
                        {shop.name}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center text-xs text-secondary-500">
                          <MapPinIcon className="h-3 w-3 mr-1" />
                          {shop.address?.city}
                        </span>
                        {shop.rating > 0 && (
                          <span className="flex items-center gap-1">
                            <RatingStars rating={shop.rating} />
                            <span className="text-xs font-medium text-amber-700">
                              {shop.rating?.toFixed(1)}
                            </span>
                          </span>
                        )}
                        {shop.isDeliveryAvailable && (
                          <span className="flex items-center text-xs text-emerald-600 font-medium">
                            <TruckIcon className="h-3 w-3 mr-1" />
                            Delivery
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronLeftIcon className="h-5 w-5 text-secondary-300 rotate-180 group-hover:translate-x-1 transition-transform flex-shrink-0" />
                  </div>
                </Link>
              )}
            </div>
          </div>

          {/* Tags */}
          {product.tags?.length > 0 && (
            <div className="px-6 pb-6 border-t border-secondary-100 pt-5">
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-secondary-100 text-secondary-600 text-xs font-medium rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
