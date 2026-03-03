import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MagnifyingGlassIcon, ShoppingBagIcon, TruckIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
// import HeroSection from '../components/home/HeroSection';
// import CategorySection from '../components/home/CategorySection';
// import FeaturedShops from '../components/home/FeaturedShops';
// import HowItWorks from '../components/home/HowItWorks';
// import Testimonials from '../components/home/Testimonials';
import { useLocation } from '../context/LocationContext';
import { shopsApi } from '../api/shops';
import { productsApi } from '../api/products';

const Home = () => {
  const { location } = useLocation();
  const [nearbyShops, setNearbyShops] = useState([]);
  const [popularProducts, setPopularProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location) {
      fetchNearbyData();
    }
  }, [location]);

  const fetchNearbyData = async () => {
    try {
      setLoading(true);
      const [shopsRes, productsRes] = await Promise.all([
        shopsApi.searchNearbyShops({
          lat: location.lat,
          lng: location.lng,
          radius: 10,
          limit: 6
        }),
        productsApi.searchProducts({
          lat: location.lat,
          lng: location.lng,
          radius: 10,
          limit: 8,
          sortBy: 'relevance'
        })
      ]);

      setNearbyShops(shopsRes.data.shops);
      setPopularProducts(productsRes.data.products);
    } catch (error) {
      console.error('Failed to fetch nearby data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      {/* <HeroSection /> */}

      {/* Features Section */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-center"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <MagnifyingGlassIcon className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Discover Local</h3>
              <p className="text-secondary-600">Find shops and products near you</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingBagIcon className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Real-time Inventory</h3>
              <p className="text-secondary-600">Check stock before you visit</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-center"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <TruckIcon className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Shop-managed Delivery</h3>
              <p className="text-secondary-600">Order online or pickup in-store</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-center"
            >
              <div className="bg-primary-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheckIcon className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Verified Shops</h3>
              <p className="text-secondary-600">All shops are verified by us</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      {/* <CategorySection /> */}

      {/* Nearby Shops Section */}
      <section className="py-16">
        <div className="container-custom">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold mb-2">Shops Near You</h2>
              <p className="text-secondary-600">Discover local shops in your area</p>
            </div>
            <Link to="/search?type=shops" className="text-primary-600 hover:text-primary-700 font-semibold">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card animate-pulse">
                  <div className="h-48 bg-secondary-200"></div>
                  <div className="p-4">
                    <div className="h-4 bg-secondary-200 rounded w-3/4 mb-2"></div>
                    <div className="h-4 bg-secondary-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {nearbyShops.map((shop) => (
                <motion.div
                  key={shop._id}
                  whileHover={{ y: -5 }}
                  className="card group cursor-pointer"
                  onClick={() => window.location.href = `/shops/${shop._id}`}
                >
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                      alt={shop.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    {shop.distance && (
                      <span className="absolute top-2 right-2 bg-white px-2 py-1 rounded-full text-xs font-semibold">
                        {shop.distance} km
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-1">{shop.name}</h3>
                    <p className="text-secondary-600 text-sm mb-2">{shop.address?.city}</p>
                    <div className="flex items-center justify-between">
                      <span className="badge-primary">{shop.businessCategory}</span>
                      {shop.rating > 0 && (
                        <div className="flex items-center">
                          <span className="text-yellow-400 mr-1">★</span>
                          <span className="text-sm font-medium">{shop.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {!location && (
            <div className="text-center py-12">
              <p className="text-secondary-600 mb-4">Enable location to see shops near you</p>
              <button className="btn-primary">Set Location</button>
            </div>
          )}
        </div>
      </section>

      {/* Popular Products Section */}
      <section className="py-16 bg-secondary-50">
        <div className="container-custom">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-3xl font-bold mb-2">Popular Products</h2>
              <p className="text-secondary-600">Most searched items near you</p>
            </div>
            <Link to="/search?type=products" className="text-primary-600 hover:text-primary-700 font-semibold">
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {popularProducts.map((product) => (
              <motion.div
                key={product._id}
                whileHover={{ y: -5 }}
                className="card group cursor-pointer"
                onClick={() => window.location.href = `/products/${product._id}`}
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={product.images?.[0]?.url || '/images/product-placeholder.jpg'}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  {product.isInStock ? (
                    <span className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs">
                      In Stock
                    </span>
                  ) : (
                    <span className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs">
                      Out of Stock
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-semibold truncate">{product.name}</h3>
                  <p className="text-sm text-secondary-600 truncate">{product.shopDetails?.name}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-primary-600 font-bold">₹{product.price}</span>
                    {product.distance && (
                      <span className="text-xs text-secondary-500">{product.distance} km</span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      {/* <HowItWorks /> */}

      {/* Testimonials */}
      {/* <Testimonials /> */}

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="container-custom text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to Start Selling?
          </h2>
          <p className="text-xl mb-8 opacity-90">
            Join thousands of local shops already on ShopNear
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register?role=shop_owner" className="bg-white text-primary-600 px-8 py-3 rounded-lg font-semibold hover:bg-secondary-100 transition-colors">
              Register Your Shop
            </Link>
            <Link to="/contact" className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary-600 transition-colors">
              Contact Sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;