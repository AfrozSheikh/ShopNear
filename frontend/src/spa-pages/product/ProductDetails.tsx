// @ts-nocheck
import { Helmet } from 'react-helmet-async';
import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeftIcon,
  ShoppingCartIcon,
  HeartIcon,
  ShareIcon,
  MapPinIcon,
  TruckIcon,
  ClockIcon,
  MinusIcon,
  PlusIcon,
  CheckBadgeIcon,
  BuildingStorefrontIcon,
  TagIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { productsApi } from '../../api/products';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import toast from 'react-hot-toast';

const API_BASE = (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" fill="%23f1f5f9"><rect width="600" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="%2394a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { location: userLocation } = useLocation();

  const [product, setProduct] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  useEffect(() => { fetchProductDetails(); }, [id]);

  useEffect(() => {
    if (shop && userLocation) {
      const dist = calculateDistance(
        userLocation.lat, userLocation.lng,
        shop.location.coordinates[1], shop.location.coordinates[0]
      );
      setDistance(dist);
    }
  }, [shop, userLocation]);

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const response = await productsApi.getProductById(id);
      const productData = response.data.product;
      setProduct(productData);

      const [shopRes, relatedRes] = await Promise.all([
        shopsApi.getShopById(productData.shop),
        productsApi.getShopProducts(productData.shop, {
          categoryId: productData.meta?.catalogCategoryId,
          subcategoryId: productData.meta?.catalogSubcategoryId,
          limit: 5,
        }),
      ]);
      setShop(shopRes.data.shop);
      setRelatedProducts(relatedRes.data.products.filter(p => p._id !== id).slice(0, 4));
    } catch {
      toast.error('Failed to load product details');
      navigate('/products');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    if (!product.isInStock) {
      toast.error('Product is out of stock');
      return;
    }
    addToCart({ ...product, price: product.price }, product.shop, quantity);
    toast.success(`${quantity} item${quantity > 1 ? 's' : ''} added to cart!`);
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: product.name, text: `Check out ${product.name} on ShopNear`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  // ── Loading ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-8">
        <div className="container-custom">
          <div className="grid lg:grid-cols-2 gap-8 animate-pulse">
            <div className="space-y-4">
              <div className="h-96 bg-secondary-200 rounded-2xl" />
              <div className="grid grid-cols-4 gap-3">
                {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-secondary-200 rounded-xl" />)}
              </div>
            </div>
            <div className="space-y-4">
              <div className="h-8 bg-secondary-200 rounded-xl w-3/4" />
              <div className="h-5 bg-secondary-200 rounded-xl w-1/2" />
              <div className="h-12 bg-secondary-200 rounded-xl w-1/3" />
              <div className="h-24 bg-secondary-200 rounded-xl" />
              <div className="h-14 bg-secondary-200 rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product || !shop) return null;

  const images = product.images?.length > 0 ? product.images : [{ url: null }];
  const catalogLabels = [
    product.meta?.catalogCategoryName,
    product.meta?.catalogSubcategoryName,
  ].filter(Boolean);
  const specificationName = product.meta?.productVariantName;
  const catalogAttributes = Object.entries(product.meta?.catalogAttributes || {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '');
  const discountPct = product.mrp > product.price
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;
  const isLowStock = product.isInStock && product.availableQuantity <= (product.lowStockThreshold || 5);

  return (
    <div className="min-h-screen bg-secondary-50">
      {product && (
        <Helmet>
          <title>{`${product.name} ${shop ? `at ${shop.name}` : ""} | ShopNear`}</title>
          <meta name="description" content={`Buy ${product.name} ${shop ? `from ${shop.name}` : ""} on ShopNear. ${product.description || ""}. Check price, availability, and same-day delivery options.`} />
        </Helmet>
      )}
      {product && (
        <Helmet>
          <title>{`${product.name} ${shop ? `at ${shop.name}` : ""} | ShopNear`}</title>
          <meta name="description" content={`Buy ${product.name} ${shop ? `from ${shop.name}` : ""} on ShopNear. ${product.description || ""}. Check price, availability, and same-day delivery options.`} />
        </Helmet>
      )}
      {/* Sticky back bar */}
      <div className="bg-white border-b sticky top-16 z-30 shadow-sm">
        <div className="container-custom py-3 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4" /> Back
          </button>
          <div className="flex items-center gap-2">
            <button onClick={handleShare} className="p-2 rounded-xl bg-secondary-100 hover:bg-secondary-200 transition-colors">
              <ShareIcon className="h-4 w-4 text-secondary-600" />
            </button>
            <button className="p-2 rounded-xl bg-secondary-100 hover:bg-red-50 transition-colors group">
              <HeartIcon className="h-4 w-4 text-secondary-600 group-hover:text-red-500" />
            </button>
          </div>
        </div>
      </div>

      <div className="container-custom py-8">
        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Image gallery */}
          <div className="lg:sticky lg:top-28 space-y-3">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="relative bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 group"
            >
              <img
                key={selectedImage}
                src={getImgUrl(images[selectedImage]?.url)}
                alt={product.name}
                className="w-full h-80 md:h-96 object-contain p-4"
                onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
              />
              {discountPct > 0 && (
                <div className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full shadow-lg">
                  {discountPct}% OFF
                </div>
              )}
              {!product.isInStock && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-2xl">
                  <span className="bg-white text-red-600 font-bold text-lg px-6 py-3 rounded-xl shadow-xl">
                    Out of Stock
                  </span>
                </div>
              )}
            </motion.div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {images.map((image, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`relative rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                      selectedImage === idx
                        ? 'border-primary-500 shadow-md shadow-primary-500/20'
                        : 'border-secondary-100 hover:border-secondary-300'
                    }`}
                  >
                    <img
                      src={getImgUrl(image.url)}
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-20 object-cover"
                      onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-5"
          >
            {/* Title */}
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize">
                  {catalogLabels[0] || product.category}
                </span>
                {specificationName && (
                  <span className="px-3 py-1 rounded-full bg-secondary-100 text-secondary-700 text-xs font-semibold">
                    {specificationName}
                  </span>
                )}
                {product.tags?.slice(0, 2).map(tag => (
                  <span key={tag} className="px-3 py-1 rounded-full bg-secondary-100 text-secondary-600 text-xs font-medium">
                    {tag}
                  </span>
                ))}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-secondary-900 leading-tight">{product.name}</h1>
              {catalogLabels.length > 1 && (
                <p className="text-sm text-secondary-500 mt-1">
                  {catalogLabels.slice(1).join(' / ')}
                </p>
              )}
            </div>

            {/* Rating */}
            {product.rating > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[1,2,3,4,5].map(s => (
                    <StarSolid key={s} className={`h-4 w-4 ${s <= Math.round(product.rating) ? 'text-amber-400' : 'text-secondary-200'}`} />
                  ))}
                </div>
                <span className="font-semibold text-secondary-800 text-sm">{product.rating.toFixed(1)}</span>
                <span className="text-secondary-400 text-sm">({product.totalRatings || 0} reviews)</span>
              </div>
            )}

            {/* Price card */}
            <div className="bg-gradient-to-br from-primary-50 to-primary-50 rounded-2xl p-5 border border-primary-100">
              <div className="flex items-baseline gap-3 mb-1">
                <span className="text-3xl font-extrabold text-primary-600">{formatCurrency(product.price)}</span>
                {product.mrp > product.price && (
                  <>
                    <span className="text-lg text-secondary-400 line-through">{formatCurrency(product.mrp)}</span>
                    <span className="px-2 py-0.5 bg-red-100 text-red-600 text-sm font-bold rounded-lg">
                      {discountPct}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-secondary-500">Inclusive of all taxes</p>

              {/* Stock status */}
              <div className={`mt-3 flex items-center gap-2 text-sm font-semibold ${product.isInStock ? 'text-emerald-700' : 'text-red-600'}`}>
                <span className={`w-2 h-2 rounded-full ${product.isInStock ? 'bg-emerald-500' : 'bg-red-500'}`} />
                {product.isInStock
                  ? `In Stock${product.availableQuantity ? ` (${product.availableQuantity} units)` : ''}`
                  : 'Out of Stock'}
                {isLowStock && (
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full font-semibold ml-1">
                    Low Stock
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            {product.description && (
              <div>
                <h3 className="font-bold text-secondary-900 mb-2">Description</h3>
                <p className="text-secondary-600 text-sm leading-relaxed">{product.description}</p>
              </div>
            )}

            {/* Product details grid */}
            {(product.quantity || product.sku || product.hsnCode || catalogAttributes.length > 0) && (
              <div className="grid grid-cols-2 gap-3">
                {product.quantity && (
                  <div className="bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium">Unit Size</p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5">{product.quantity} {product.unit}</p>
                  </div>
                )}
                {product.sku && (
                  <div className="bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium">SKU</p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5">{product.sku}</p>
                  </div>
                )}
                {product.hsnCode && (
                  <div className="bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium">HSN Code</p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5">{product.hsnCode}</p>
                  </div>
                )}
                {specificationName && (
                  <div className="bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium">Specification</p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5">
                      {specificationName}
                    </p>
                  </div>
                )}
                {catalogAttributes.map(([key, value]) => (
                  <div key={key} className="bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium capitalize">
                      {key.replace(/_/g, ' ')}
                    </p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5">
                      {String(value)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Quantity selector */}
            {product.isInStock && (
              <div className="flex items-center gap-4">
                <span className="text-sm font-semibold text-secondary-700">Quantity</span>
                <div className="flex items-center bg-white border-2 border-secondary-200 rounded-xl overflow-hidden hover:border-primary-300 transition-colors">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="p-2.5 hover:bg-secondary-50 disabled:opacity-40 transition-colors"
                  >
                    <MinusIcon className="h-4 w-4 text-secondary-700" />
                  </button>
                  <span className="px-5 py-2 font-bold text-secondary-900 text-lg border-x border-secondary-200 min-w-[60px] text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.availableQuantity || 99, quantity + 1))}
                    disabled={quantity >= (product.availableQuantity || 99)}
                    className="p-2.5 hover:bg-secondary-50 disabled:opacity-40 transition-colors"
                  >
                    <PlusIcon className="h-4 w-4 text-secondary-700" />
                  </button>
                </div>
                {product.availableQuantity && (
                  <span className="text-xs text-secondary-400">Max {product.availableQuantity}</span>
                )}
              </div>
            )}

            {/* Add to cart */}
            <motion.button
              onClick={handleAddToCart}
              disabled={!product.isInStock}
              whileHover={product.isInStock ? { scale: 1.02 } : {}}
              whileTap={product.isInStock ? { scale: 0.98 } : {}}
              className="w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60
                bg-gradient-to-r from-primary-600 to-primary-600 text-white shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40"
            >
              <ShoppingCartIcon className="h-6 w-6" />
              {product.isInStock ? `Add ${quantity > 1 ? `${quantity} Items` : 'to Cart'}` : 'Out of Stock'}
            </motion.button>

            {/* Shop info card */}
            <Link
              to={`/shops/${shop._id}`}
              className="block bg-white rounded-2xl p-4 border border-secondary-100 shadow-sm hover:shadow-md hover:border-primary-200 transition-all duration-300 group"
            >
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <img
                    src={getImgUrl(shop.images?.[0]?.url)}
                    alt={shop.name}
                    className="w-16 h-16 object-cover rounded-xl"
                    onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                  />
                  {shop.status === 'approved' && (
                    <CheckBadgeIcon className="absolute -bottom-1 -right-1 h-5 w-5 text-emerald-500 bg-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-secondary-400 font-medium uppercase tracking-wider mb-0.5">Sold by</p>
                  <h3 className="font-bold text-secondary-900 group-hover:text-primary-600 transition-colors truncate">
                    {shop.name}
                  </h3>
                  {shop.address && (
                    <p className="text-xs text-secondary-500 flex items-center gap-1 mt-0.5 truncate">
                      <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                      {shop.address.city}, {shop.address.state}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1">
                    {shop.rating > 0 && (
                      <span className="text-xs text-amber-600 font-semibold flex items-center gap-0.5">
                        {shop.rating.toFixed(1)}
                      </span>
                    )}
                    {distance && (
                      <span className="text-xs text-primary-600 font-semibold">{distance} km away</span>
                    )}
                  </div>
                </div>
                <ArrowRightIcon className="h-5 w-5 text-secondary-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
              </div>

              {/* Delivery info */}
              {shop.isDeliveryAvailable && (
                <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center gap-4 text-xs text-secondary-500">
                  <span className="flex items-center gap-1 text-emerald-600 font-medium">
                    <TruckIcon className="h-3.5 w-3.5" /> Delivery within {shop.deliveryRadius} km
                  </span>
                  {shop.minOrderAmount > 0 && (
                    <span>Min. {formatCurrency(shop.minOrderAmount)}</span>
                  )}
                </div>
              )}
            </Link>
          </motion.div>
        </div>

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-extrabold text-secondary-900">You might also like</h2>
              <Link
                to={
                  product.meta?.catalogCategoryId
                    ? `/products?categoryId=${product.meta.catalogCategoryId}`
                    : '/products'
                }
                className="text-sm text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1 group"
              >
                View all <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((related, i) => (
                <motion.div
                  key={related._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -5 }}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 hover:shadow-xl transition-all duration-300 cursor-pointer group"
                  onClick={() => navigate(`/products/${related._id}`)}
                >
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={getImgUrl(related.images?.[0]?.url)}
                      alt={related.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => { e.target.onerror = null; e.target.src = PLACEHOLDER; }}
                    />
                    {!related.isInStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="text-white text-xs font-bold bg-black/60 px-2 py-1 rounded-lg">Out of Stock</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-secondary-900 truncate text-sm group-hover:text-primary-600 transition-colors">
                      {related.name}
                    </h3>
                    <p className="text-primary-600 font-bold mt-1 text-sm">{formatCurrency(related.price)}</p>
                    {related.mrp > related.price && (
                      <p className="text-xs text-secondary-400 line-through">{formatCurrency(related.mrp)}</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;

