import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPinIcon,
  PhoneIcon,
  ClockIcon,
  StarIcon,
  ChevronLeftIcon,
  ShareIcon,
  HeartIcon,
  ShoppingBagIcon,
  TruckIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { shopsApi } from '../../api/shops';
import { productsApi } from '../../api/products';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER_IMAGE = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" fill="%23e2e8f0"><rect width="800" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="32" fill="%2394a3b8">No Image</text></svg>'
);

const getImageUrl = (url) => {
  if (!url) return PLACEHOLDER_IMAGE;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const handleImgError = (e) => {
  e.target.onerror = null;
  e.target.src = PLACEHOLDER_IMAGE;
};
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

const ShopDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { location: userLocation } = useLocation();

  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('products');
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);

  useEffect(() => {
    fetchShopDetails();
  }, [id]);

  useEffect(() => {
    if (shop && userLocation) {
      const dist = calculateDistance(
        userLocation.lat,
        userLocation.lng,
        shop.location.coordinates[1],
        shop.location.coordinates[0]
      );
      setDistance(dist);
    }
  }, [shop, userLocation]);

  const fetchShopDetails = async () => {
    try {
      setLoading(true);
      const [shopRes, productsRes] = await Promise.all([
        shopsApi.getShopById(id),
        productsApi.getShopProducts(id, { limit: 50 }),
      ]);
      setShop(shopRes.data.shop);
      setProducts(productsRes.data.products);
    } catch (error) {
      toast.error('Failed to load shop details');
      navigate('/shops');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product) => {
    if (!isAuthenticated) {
      toast.error('Please login to add items to cart');
      navigate('/login', { state: { from: `/shops/${id}` } });
      return;
    }
    addToCart(product, id);
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: shop.name,
        text: `Check out ${shop.name} on ShopNear`,
        url: window.location.href,
      });
    } catch (error) {
      // Fallback to copy link
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  const getDayStatus = (day) => {
    if (!shop?.businessHours) return null;
    const hours = shop.businessHours[day.toLowerCase()];
    if (!hours || hours.closed) return 'Closed';
    return `${hours.open} - ${hours.close}`;
  };

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const today = days[new Date().getDay() - 1];

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse">
            <div className="h-96 bg-secondary-200 rounded-lg mb-8"></div>
            <div className="h-8 bg-secondary-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-secondary-200 rounded w-1/2 mb-2"></div>
            <div className="h-4 bg-secondary-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!shop) return null;

  return (
    <div className="min-h-screen bg-secondary-50">
      {/* Back Button */}
      <div className="bg-white border-b sticky top-16 z-30">
        <div className="container-custom py-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-secondary-600 hover:text-primary-600"
          >
            <ChevronLeftIcon className="h-5 w-5 mr-1" />
            Back to Shops
          </button>
        </div>
      </div>

      {/* Image Gallery */}
      <div className="relative h-96 bg-black">
      <Swiper
          modules={[Navigation, Pagination]}
          navigation
          pagination={{ clickable: true }}
          className="h-full"
          onSlideChange={(swiper) => setSelectedImage(swiper.activeIndex)}
        >
          {shop.images?.length > 0 ? (
            shop.images.map((image, index) => (
              <SwiperSlide key={index} className="relative overflow-hidden w-full h-full bg-gray-900">
                {/* Blurred background */}
                <div 
                  className="absolute inset-0 bg-cover bg-center blur-2xl scale-125 opacity-60"
                  style={{ backgroundImage: `url(${getImageUrl(image.url)})` }}
                />
                {/* Overlay to ensure contrast */}
                <div className="absolute inset-0 bg-black/30" />
                
                {/* Foreground image (not zoomed) */}
                <img
                  src={getImageUrl(image.url)}
                  onError={handleImgError}
                  alt={`${shop.name} - ${index + 1}`}
                  className="relative w-full h-full object-contain z-10 drop-shadow-2xl"
                />
              </SwiperSlide>
            ))
          ) : (
            <SwiperSlide className="relative overflow-hidden w-full h-full bg-gray-900">
              <div 
                className="absolute inset-0 bg-cover bg-center blur-2xl scale-125 opacity-60"
                style={{ backgroundImage: `url(${PLACEHOLDER_IMAGE})` }}
              />
              <div className="absolute inset-0 bg-black/30" />
              <img
                src={PLACEHOLDER_IMAGE}
                alt={shop.name}
                className="relative w-full h-full object-contain z-10"
              />
            </SwiperSlide>
          )}
        </Swiper>

        {/* Image Count */}
        <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm z-10">
          {selectedImage + 1} / {shop.images?.length || 1}
        </div>

        {/* Action Buttons */}
        <div className="absolute top-4 right-4 flex space-x-2 z-10">
          <button
            onClick={handleShare}
            className="bg-white p-2 rounded-full shadow-lg hover:bg-secondary-100"
          >
            <ShareIcon className="h-5 w-5" />
          </button>
          <button className="bg-white p-2 rounded-full shadow-lg hover:bg-secondary-100">
            <HeartIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Shop Status */}
        {shop.status === 'approved' ? (
          <div className="absolute bottom-4 left-4 bg-green-500 text-white px-4 py-2 rounded-lg font-semibold z-10">
            Verified Shop
          </div>
        ) : shop.status === 'pending' && (
          <div className="absolute bottom-4 left-4 bg-yellow-500 text-white px-4 py-2 rounded-lg font-semibold z-10">
            Pending Verification
          </div>
        )}
      </div>

      {/* Shop Info */}
      <div className="container-custom py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Shop Header */}
            <div className="bg-white rounded-lg p-6 mb-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">{shop.name}</h1>
                  <div className="flex items-center space-x-4">
                    <span className="badge-primary">
                      {BUSINESS_CATEGORIES.find(c => c.value === shop.businessCategory)?.label}
                    </span>
                    {shop.rating > 0 && (
                      <div className="flex items-center">
                        <StarIconSolid className="h-5 w-5 text-yellow-400" />
                        <span className="ml-1 font-semibold">{shop.rating.toFixed(1)}</span>
                        <span className="text-secondary-500 ml-1">({shop.totalRatings} reviews)</span>
                      </div>
                    )}
                  </div>
                </div>
                {distance && (
                  <div className="text-right">
                    <p className="text-2xl font-bold text-primary-600">{distance} km</p>
                    <p className="text-sm text-secondary-500">away from you</p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <a
                  href={`tel:${shop.contactNumber}`}
                  className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  <PhoneIcon className="h-5 w-5" />
                  <span>Call Shop</span>
                </a>
                <a
                  href={`https://maps.google.com/?q=${shop.location.coordinates[1]},${shop.location.coordinates[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 px-4 py-2 border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                >
                  <MapPinIcon className="h-5 w-5" />
                  <span>Get Directions</span>
                </a>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-lg">
              <div className="border-b">
                <nav className="flex space-x-8 px-6">
                  <button
                    onClick={() => setActiveTab('products')}
                    className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                      activeTab === 'products'
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-secondary-500 hover:text-secondary-700'
                    }`}
                  >
                    Products ({products.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('about')}
                    className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                      activeTab === 'about'
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-secondary-500 hover:text-secondary-700'
                    }`}
                  >
                    About
                  </button>
                  <button
                    onClick={() => setActiveTab('reviews')}
                    className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                      activeTab === 'reviews'
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-secondary-500 hover:text-secondary-700'
                    }`}
                  >
                    Reviews
                  </button>
                </nav>
              </div>

              <div className="p-6">
                {/* Products Tab */}
                {activeTab === 'products' && (
                  <div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {products.map((product) => (
                        <motion.div
                          key={product._id}
                          whileHover={{ y: -2 }}
                          className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex space-x-4">
                            <img
                              src={getImageUrl(product.images?.[0]?.url)}
                              alt={product.name}
                              className="w-20 h-20 object-cover rounded-lg"
                              onError={handleImgError}
                            />
                            <div className="flex-1">
                              <Link
                                to={`/products/${product._id}`}
                                className="font-semibold hover:text-primary-600"
                              >
                                {product.name}
                              </Link>
                              <p className="text-sm text-secondary-600 mt-1">
                                {product.quantity} {product.unit}
                              </p>
                              <div className="flex justify-between items-center mt-2">
                                <span className="text-primary-600 font-bold">
                                  {formatCurrency(product.price)}
                                </span>
                                {product.mrp > product.price && (
                                  <span className="text-sm text-secondary-400 line-through">
                                    {formatCurrency(product.mrp)}
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => handleAddToCart(product)}
                                className="mt-2 w-full px-3 py-1 bg-primary-600 text-white text-sm rounded hover:bg-primary-700"
                              >
                                Add to Cart
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    {products.length === 0 && (
                      <p className="text-center text-secondary-500 py-8">
                        No products available yet
                      </p>
                    )}
                  </div>
                )}

                {/* About Tab */}
                {activeTab === 'about' && (
                  <div className="space-y-6">
                    {shop.description && (
                      <div>
                        <h3 className="font-semibold mb-2">About</h3>
                        <p className="text-secondary-600">{shop.description}</p>
                      </div>
                    )}

                    <div>
                      <h3 className="font-semibold mb-2">Address</h3>
                      <p className="text-secondary-600">{shop.address.fullAddress}</p>
                    </div>

                    <div>
                      <h3 className="font-semibold mb-2">Contact</h3>
                      <p className="text-secondary-600">Phone: {shop.contactNumber}</p>
                      {shop.alternateNumber && (
                        <p className="text-secondary-600">Alternate: {shop.alternateNumber}</p>
                      )}
                      {shop.email && (
                        <p className="text-secondary-600">Email: {shop.email}</p>
                      )}
                    </div>

                    <div>
                      <h3 className="font-semibold mb-2">Business Hours</h3>
                      <div className="space-y-2">
                        {days.map((day) => (
                          <div key={day} className="flex justify-between text-sm">
                            <span className={day === today ? 'font-semibold' : ''}>{day}</span>
                            <span className={day === today ? 'text-primary-600 font-semibold' : 'text-secondary-600'}>
                              {getDayStatus(day)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {shop.gstNumber && (
                      <div>
                        <h3 className="font-semibold mb-2">GST Number</h3>
                        <p className="text-secondary-600">{shop.gstNumber}</p>
                      </div>
                    )}

                    {shop.isDeliveryAvailable && (
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2 mb-2">
                          <TruckIcon className="h-5 w-5 text-green-600" />
                          <h3 className="font-semibold text-green-800">Delivery Available</h3>
                        </div>
                        <p className="text-sm text-green-700">
                          Delivery within {shop.deliveryRadius} km
                          {shop.minOrderAmount > 0 && ` • Minimum order: ${formatCurrency(shop.minOrderAmount)}`}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Reviews Tab */}
                {activeTab === 'reviews' && (
                  <div>
                    <p className="text-center text-secondary-500 py-8">
                      Reviews coming soon
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Owner Actions */}
            {user && user._id === shop.owner && (
              <div className="bg-white rounded-lg p-6 mb-6">
                <h3 className="font-semibold mb-4">Owner Actions</h3>
                <div className="space-y-2">
                  <Link
                    to={`/dashboard/edit-shop/${shop._id}`}
                    className="block w-full px-4 py-2 text-center bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                  >
                    Edit Shop
                  </Link>
                  <Link
                    to={`/dashboard/shop/${shop._id}/products`}
                    className="block w-full px-4 py-2 text-center border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                  >
                    Manage Products
                  </Link>
                  <Link
                    to={`/dashboard/shop/${shop._id}/inventory`}
                    className="block w-full px-4 py-2 text-center border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                  >
                    Manage Inventory
                  </Link>
                  <Link
                    to={`/dashboard/shop/${shop._id}/orders`}
                    className="block w-full px-4 py-2 text-center border border-primary-600 text-primary-600 rounded-lg hover:bg-primary-50"
                  >
                    View Orders
                  </Link>
                </div>
              </div>
            )}

            {/* Quick Info */}
            <div className="bg-white rounded-lg p-6">
              <h3 className="font-semibold mb-4">Quick Info</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <MapPinIcon className="h-5 w-5 text-secondary-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Location</p>
                    <p className="text-sm text-secondary-600">
                      {shop.address.city}, {shop.address.state}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <ClockIcon className="h-5 w-5 text-secondary-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Today's Hours</p>
                    <p className="text-sm text-secondary-600">
                      {getDayStatus(today)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <ShoppingBagIcon className="h-5 w-5 text-secondary-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Products</p>
                    <p className="text-sm text-secondary-600">
                      {products.length} items available
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopDetails;