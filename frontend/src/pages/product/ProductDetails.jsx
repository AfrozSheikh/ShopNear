import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeftIcon,
  ShoppingCartIcon,
  HeartIcon,
  ShareIcon,
  StarIcon,
  MapPinIcon,
  TruckIcon,
  ClockIcon,
  MinusIcon,
  PlusIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { productsApi } from '../../api/products';
import { shopsApi } from '../../api/shops';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { PRODUCT_UNITS } from '../../utils/constants';
import toast from 'react-hot-toast';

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

  useEffect(() => {
    fetchProductDetails();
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

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const response = await productsApi.getProductById(id);
      const productData = response.data.product;
      setProduct(productData);

      // Fetch shop details
      const shopResponse = await shopsApi.getShopById(productData.shop);
      setShop(shopResponse.data.shop);

      // Fetch related products
      const relatedResponse = await productsApi.getShopProducts(productData.shop, {
        category: productData.category,
        limit: 4,
      });
      setRelatedProducts(relatedResponse.data.products.filter(p => p._id !== id));
    } catch (error) {
      toast.error('Failed to load product details');
      navigate('/');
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

    addToCart({
      ...product,
      price: product.price,
    }, product.shop, quantity);
    
    toast.success(`Added ${quantity} item(s) to cart`);
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: product.name,
        text: `Check out ${product.name} on ShopNear`,
        url: window.location.href,
      });
    } catch (error) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary-50 py-12">
        <div className="container-custom">
          <div className="animate-pulse">
            <div className="grid md:grid-cols-2 gap-8">
              <div className="h-96 bg-secondary-200 rounded-lg"></div>
              <div className="space-y-4">
                <div className="h-8 bg-secondary-200 rounded w-3/4"></div>
                <div className="h-4 bg-secondary-200 rounded w-1/2"></div>
                <div className="h-4 bg-secondary-200 rounded w-2/3"></div>
                <div className="h-12 bg-secondary-200 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product || !shop) return null;

  const images = product.images?.length > 0 ? product.images : [{ url: '/images/product-placeholder.jpg' }];

  return (
    <div className="min-h-screen bg-secondary-50 py-12">
      <div className="container-custom">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-secondary-600 hover:text-primary-600 mb-6"
        >
          <ChevronLeftIcon className="h-5 w-5 mr-1" />
          Back
        </button>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Image Gallery */}
          <div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="card overflow-hidden mb-4"
            >
              <img
                src={images[selectedImage]?.url}
                alt={product.name}
                className="w-full h-96 object-cover"
              />
            </motion.div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`border-2 rounded-lg overflow-hidden ${
                      selectedImage === index ? 'border-primary-600' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={image.url}
                      alt={`${product.name} ${index + 1}`}
                      className="w-full h-20 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Title & Actions */}
            <div>
              <div className="flex justify-between items-start">
                <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
                <div className="flex space-x-2">
                  <button
                    onClick={handleShare}
                    className="p-2 text-secondary-600 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                  >
                    <ShareIcon className="h-5 w-5" />
                  </button>
                  <button className="p-2 text-secondary-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <HeartIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Category & Tags */}
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="badge-primary">{product.category}</span>
                {product.tags?.map(tag => (
                  <span key={tag} className="badge-secondary">{tag}</span>
                ))}
              </div>

              {/* Rating */}
              {product.rating && (
                <div className="flex items-center mb-4">
                  <div className="flex items-center mr-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <span key={star}>
                        {star <= product.rating ? (
                          <StarIconSolid className="h-5 w-5 text-yellow-400" />
                        ) : (
                          <StarIcon className="h-5 w-5 text-yellow-400" />
                        )}
                      </span>
                    ))}
                  </div>
                  <span className="text-secondary-600">
                    ({product.totalRatings || 0} reviews)
                  </span>
                </div>
              )}
            </div>

            {/* Price */}
            <div className="border-y py-4">
              <div className="flex items-baseline space-x-3">
                <span className="text-3xl font-bold text-primary-600">
                  {formatCurrency(product.price)}
                </span>
                {product.mrp > product.price && (
                  <>
                    <span className="text-lg text-secondary-400 line-through">
                      {formatCurrency(product.mrp)}
                    </span>
                    <span className="badge-success">
                      {Math.round(((product.mrp - product.price) / product.mrp) * 100)}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm text-secondary-500 mt-1">
                Inclusive of all taxes
              </p>
            </div>

            {/* Description */}
            <div>
              <h3 className="font-semibold mb-2">Description</h3>
              <p className="text-secondary-600">{product.description}</p>
            </div>

            {/* Product Details */}
            <div className="grid grid-cols-2 gap-4 bg-secondary-50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-secondary-500">Unit</p>
                <p className="font-semibold">
                  {product.quantity} {PRODUCT_UNITS.find(u => u.value === product.unit)?.label || product.unit}
                </p>
              </div>
              <div>
                <p className="text-sm text-secondary-500">Initial Stock</p>
                <p className="font-semibold">{product.stock || 0}</p>
              </div>
              {product.sku && (
                <div>
                  <p className="text-sm text-secondary-500">SKU</p>
                  <p className="font-semibold">{product.sku}</p>
                </div>
              )}
              {product.brand && (
                <div>
                  <p className="text-sm text-secondary-500">Brand</p>
                  <p className="font-semibold">{product.brand}</p>
                </div>
              )}
              {product.hsnCode && (
                <div>
                  <p className="text-sm text-secondary-500">HSN Code</p>
                  <p className="font-semibold">{product.hsnCode}</p>
                </div>
              )}
            </div>

            {/* Stock Status */}
            <div className={`p-4 rounded-lg ${
              product.isInStock ? 'bg-green-50' : 'bg-red-50'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`font-semibold ${
                    product.isInStock ? 'text-green-700' : 'text-red-700'
                  }`}>
                    {product.isInStock ? 'In Stock' : 'Out of Stock'}
                  </p>
                  {product.isInStock && (
                    <p className="text-sm text-green-600 mt-1">
                      {product.availableQuantity} units available
                    </p>
                  )}
                </div>
                {product.isInStock && product.availableQuantity <= (product.lowStockThreshold || 5) && (
                  <span className="badge-warning">Low Stock</span>
                )}
              </div>
            </div>

            {/* Quantity Selector */}
            {product.isInStock && (
              <div className="flex items-center space-x-4">
                <span className="font-medium">Quantity:</span>
                <div className="flex items-center border rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 hover:bg-secondary-100 rounded-l-lg"
                    disabled={quantity <= 1}
                  >
                    <MinusIcon className="h-4 w-4" />
                  </button>
                  <span className="px-4 py-2 border-x min-w-[60px] text-center">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(Math.min(product.availableQuantity, quantity + 1))}
                    className="p-2 hover:bg-secondary-100 rounded-r-lg"
                    disabled={quantity >= product.availableQuantity}
                  >
                    <PlusIcon className="h-4 w-4" />
                  </button>
                </div>
                <span className="text-sm text-secondary-500">
                  Max: {product.availableQuantity}
                </span>
              </div>
            )}

            {/* Add to Cart Button */}
            <button
              onClick={handleAddToCart}
              disabled={!product.isInStock}
              className="w-full btn-primary py-4 text-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCartIcon className="h-6 w-6" />
              <span>{product.isInStock ? 'Add to Cart' : 'Out of Stock'}</span>
            </button>

            {/* Shop Info */}
            <Link
              to={`/shops/${shop._id}`}
              className="block card p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center space-x-4">
                <img
                  src={shop.images?.[0]?.url || '/images/shop-placeholder.jpg'}
                  alt={shop.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <h3 className="font-semibold hover:text-primary-600">{shop.name}</h3>
                  {shop.owner?.fullName && (
                    <div className="flex items-center text-sm text-secondary-600 mt-1">
                      <UserIcon className="h-4 w-4 mr-1" />
                      Owner: {shop.owner.fullName}
                    </div>
                  )}
                  {shop.address && (
                    <div className="flex items-center text-sm text-secondary-600 mt-1">
                      <MapPinIcon className="h-4 w-4 mr-1" />
                      {shop.address.fullAddress || `${shop.address.street}, ${shop.address.city}, ${shop.address.state} - ${shop.address.pincode}`}
                    </div>
                  )}
                  {distance && (
                    <p className="text-sm text-primary-600 mt-1">{distance} km away</p>
                  )}
                </div>
                <div className="text-right">
                  {shop.rating > 0 && (
                    <div className="flex items-center">
                      <StarIconSolid className="h-4 w-4 text-yellow-400 mr-1" />
                      <span className="text-sm font-medium">{shop.rating.toFixed(1)}</span>
                    </div>
                  )}
                  {shop.isDeliveryAvailable && (
                    <div className="flex items-center text-green-600 text-sm mt-1">
                      <TruckIcon className="h-4 w-4 mr-1" />
                      Delivery
                    </div>
                  )}
                </div>
              </div>
            </Link>

            {/* Delivery Info */}
            {shop.isDeliveryAvailable && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center space-x-2 text-sm text-secondary-600">
                  <TruckIcon className="h-5 w-5 text-primary-600" />
                  <span>Delivery within {shop.deliveryRadius} km</span>
                </div>
                {shop.minOrderAmount > 0 && (
                  <div className="flex items-center space-x-2 text-sm text-secondary-600">
                    <ClockIcon className="h-5 w-5 text-primary-600" />
                    <span>Min. order: {formatCurrency(shop.minOrderAmount)}</span>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold mb-6">You might also like</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((related) => (
                <Link
                  key={related._id}
                  to={`/products/${related._id}`}
                  className="card hover:shadow-lg transition-shadow"
                >
                  <img
                    src={related.images?.[0]?.url || '/images/product-placeholder.jpg'}
                    alt={related.name}
                    className="w-full h-40 object-cover"
                  />
                  <div className="p-3">
                    <h3 className="font-semibold truncate">{related.name}</h3>
                    <p className="text-primary-600 font-bold mt-1">
                      {formatCurrency(related.price)}
                    </p>
                    {!related.isInStock && (
                      <span className="text-xs text-red-600">Out of Stock</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductDetails;