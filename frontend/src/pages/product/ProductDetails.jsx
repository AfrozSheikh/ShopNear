import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { DemoNoticeBanner } from '../../components/demo/DemoBadge';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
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
import Seo from '../../components/seo/Seo';
import { breadcrumbSchema, productSchema } from '../../seo/schema';
import { productMeta } from '../../seo/metadata';
import { productCategoryLink, productBrandLink } from '../../seo/links';
import { useCatalogPages } from '../../hooks/useCatalogPages';
import Breadcrumbs from '../../components/seo/Breadcrumbs';
import { useCityPage } from '../../hooks/useCityPage';
import CompareButton from '../../components/compare/CompareButton';
import AiContentSection, { useAiContent } from '../../components/ai/AiContentSection';
import { comparisonPath } from '../../config/comparison';
import { customerDeliveryLabel } from '../../utils/deliveryCharge';
import { getProductImage } from '../../utils/imageUrl';
import { shopsApi } from '../../api/shops';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { getProductSpecifications } from '../../utils/catalogInventory';
import {
  findSelectedCombination,
  getVariantCombinations,
  lowestCombinationPrice,
  missingOptionLabels,
} from '../../utils/productOptions';
import VariantSelector from '../../components/product/VariantSelector';
import ShopOrderingBanner from '../../components/shop/ShopOrderingBanner';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, SkeletonText } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';
import ItemUnavailable from '../../components/seo/ItemUnavailable';

const API_BASE = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3000';

const PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" fill="#f1f5f9"><rect width="600" height="600"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="24" fill="#94a3b8">No Image</text></svg>'
);

const getImgUrl = (url) => {
  if (!url) return PLACEHOLDER;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const MotionLink = motion.create(Link);

const ProductDetails = () => {
  const { id } = useParams();
  // Reviewed, published AI-assisted content (stored; never generated on view).
  const ai = useAiContent('product', id);
  const navigate = useNavigate();
  const { requireCustomer } = useCustomerAction();
  const { addToCart } = useCart();
  const { location: userLocation } = useLocation();

  const [product, setProduct] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  // Customer's picks for this product's options, e.g. { size: 'XL', color: 'White' }.
  const [selection, setSelection] = useState({});
  const [showOptionErrors, setShowOptionErrors] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [distance, setDistance] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  useEffect(() => {
    setSelection({});
    setShowOptionErrors(false);
    setQuantity(1);
    fetchProductDetails();
  }, [id]);

  // A new pick can have less stock than the quantity chosen for the last one.
  useEffect(() => {
    const combination = product ? findSelectedCombination(product, selection) : null;
    if (combination?.availableQuantity > 0) {
      setQuantity((current) => Math.min(current, combination.availableQuantity));
    }
  }, [product, selection]);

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
      setLoadError(null);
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
    } catch (error) {
      // Shown as "no longer available" (noindex) instead of redirecting.
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  };

  // Shared checks for Add to Cart / Buy Now. Returns true once the line is in the cart.
  const addSelectionToCart = (loginMessage) => {
    if (isDemoItem(product)) { showDemoNotice(); return false; }
    if (shop?.orderingStatus && !shop.orderingStatus.acceptingOrders) {
      toast.error(shop.orderingStatus.message || 'This shop is not taking orders right now');
      return false;
    }
    if (!requireCustomer(loginMessage)) return false;
    if (!product.isInStock) {
      toast.error('Product is out of stock');
      return false;
    }
    if (missingOptionLabels(product, selection).length) {
      // The selector highlights what is missing; addToCart names it in a toast.
      setShowOptionErrors(true);
    }
    // Listings stocked per combination sell only combinations that are in stock.
    const combination = findSelectedCombination(product, selection);
    if (combination && (combination.isActive === false || (combination.availableQuantity || 0) <= 0)) {
      toast.error('This combination is out of stock. Please choose another.');
      return false;
    }
    if (combination && quantity > combination.availableQuantity) {
      toast.error(`Only ${combination.availableQuantity} left in this combination`);
      return false;
    }
    return addToCart(product, product.shop, shop?.name, quantity, selection) !== false;
  };

  const handleAddToCart = () => {
    addSelectionToCart('Please login to add items to cart');
  };

  const handleBuyNow = () => {
    if (addSelectionToCart('Please login to buy')) navigate('/cart');
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: product.name, text: `Check out ${product.name} on Buyntra`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  // ── Loading ───────────────────────────────────────────────────
  // The seller's city page, only when that page exists.
  const cityPage = useCityPage(shop?.address);
  // Clean catalog URLs (/products/c/…, /brands/…) for pages that exist.
  const catalogPath = useCatalogPages();

  if (loading) {
    return <ProductDetailsSkeleton onBack={() => navigate(-1)} />;
  }

  if (loadError) return <ItemUnavailable kind="product" error={loadError} onRetry={fetchProductDetails} />;
  if (!product || !shop) return null;

  const images = product.images?.length > 0 ? product.images : [{ url: null }];
  const catalogLabels = [
    product.meta?.catalogCategoryName,
    product.meta?.catalogSubcategoryName,
  ].filter(Boolean);
  // Links back up the catalog: the product's category, then its subcategory.
  const categoryLink = productCategoryLink(product, { pathFor: catalogPath });
  const subcategoryLink = productCategoryLink(product, { withSubcategory: true, pathFor: catalogPath });
  const brandLink = productBrandLink(product, { pathFor: catalogPath });
  const breadcrumbs = [
    { name: 'Home', to: '/' },
    { name: 'Products', to: '/products' },
    categoryLink,
    subcategoryLink && subcategoryLink.to !== categoryLink?.to ? subcategoryLink : null,
    { name: product.name },
  ].filter(Boolean);
  const compareItem = { id: product._id, name: product.name, image: getProductImage(product) };
  const specificationName = product.meta?.productVariantName;
  // Catalog attributes with the shop's own overrides already merged in by the
  // product projection.
  const specifications = getProductSpecifications(product);
  // Per-combination listings: price and stock follow the customer's pick.
  const combinationTracked = getVariantCombinations(product).length > 0;
  const combination = findSelectedCombination(product, selection);
  const fromPrice = combinationTracked && !combination ? lowestCombinationPrice(product) : null;
  const unitPrice = combination?.price ?? fromPrice ?? product.price;
  const unitMrp = Math.max(product.mrp || 0, unitPrice);
  const showFrom = fromPrice !== null
    && getVariantCombinations(product).some((row) => row.isActive !== false && Number(row.price) !== fromPrice);
  const maxQuantity = (combination ? combination.availableQuantity : product.availableQuantity) || 99;
  const combinationSoldOut = Boolean(combination)
    && (combination.isActive === false || (combination.availableQuantity || 0) <= 0);
  const canBuy = product.isInStock && !combinationSoldOut;
  // A closed food or service shop isn't taking orders (the server refuses them too).
  const ordersBlocked = Boolean(shop?.orderingStatus && !shop.orderingStatus.acceptingOrders);
  const canOrder = canBuy && !ordersBlocked;
  const discountPct = unitMrp > unitPrice
    ? Math.round(((unitMrp - unitPrice) / unitMrp) * 100)
    : 0;
  const isLowStock = product.isInStock && product.availableQuantity <= (product.lowStockThreshold || 5);
  const isPublicProduct = product.isActive !== false && shop.status === 'approved' && shop.isActive !== false
    && !isDemoItem(product);

  return (
    <>
    <Seo
      {...productMeta({ product, shop, indexable: isPublicProduct, ai: ai.data })}
      jsonLd={isPublicProduct ? [
        productSchema(product, shop),
        // Same steps as the visible breadcrumb trail.
        breadcrumbSchema(breadcrumbs, `/products/${product._id}`),
      ] : undefined}
    />
    <DemoNoticeBanner item={product} />
    {/* ═══════════════════════════════════════════════════════════
        MOBILE PRODUCT DETAILS — clean layout
        ═══════════════════════════════════════════════════════════ */}
    <div className="md:hidden bg-white min-h-screen pb-24">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-secondary-100">
        <div className="flex items-center justify-between px-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1.5 rounded-full hover:bg-secondary-100">
            <ChevronLeftIcon className="h-6 w-6 text-secondary-800" />
          </button>
          <div className="flex items-center gap-2">
            <button onClick={handleShare} className="p-2 rounded-full hover:bg-secondary-100">
              <ShareIcon className="h-5 w-5 text-secondary-700" />
            </button>
            <button className="p-2 rounded-full hover:bg-rose-50 group">
              <HeartIcon className="h-5 w-5 text-secondary-700 group-hover:text-rose-500" />
            </button>
          </div>
        </div>
      </div>
      <Breadcrumbs items={breadcrumbs} className="px-4 pt-3" />

      {/* Image carousel */}
      <div className="relative bg-secondary-50">
        <div className="relative overflow-hidden">
          <div
            className="flex transition-transform duration-300"
            style={{ transform: `translateX(-${selectedImage * 100}%)` }}
          >
            {images.map((image, idx) => (
              <SmartImage
                key={idx}
                src={getImgUrl(image.url)}
                alt={`${product.name} ${idx + 1}`}
                fallback={PLACEHOLDER}
                coverTolerance={1.5}
                enlarge
                background="bg-white"
                className="w-full flex-shrink-0 h-80"
              />
            ))}
          </div>
          {discountPct > 0 && (
            <div className="absolute top-4 left-4 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
              {discountPct}% OFF
            </div>
          )}
          {!product.isInStock && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-white text-red-600 font-bold px-4 py-2 rounded-xl">Out of Stock</span>
            </div>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex items-center justify-center gap-1.5 py-3">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImage(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  selectedImage === idx ? 'bg-primary-500 w-5' : 'bg-secondary-300 w-1.5'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Info block */}
      <div className="px-4 pt-3">
        <h1 className="text-lg font-extrabold text-secondary-900 leading-snug">{product.name}</h1>
        {specificationName && (
          <p className="text-sm text-secondary-500 mt-0.5">{specificationName}</p>
        )}
        <div className="flex items-center gap-2 mt-2">
          {product.rating > 0 && (
            <>
              <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                <StarSolid className="h-3.5 w-3.5" />
                {product.rating.toFixed(1)}
              </span>
              <span className="text-xs text-secondary-400">({product.totalRatings || 0} Reviews)</span>
            </>
          )}
          <span className={`ml-auto text-xs font-bold ${canBuy ? 'text-emerald-600' : 'text-red-500'}`}>
            {combinationSoldOut ? 'Selection out of stock' : product.isInStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>
      </div>

      {/* Available at nearby */}
      <div className="px-4 pt-4">
        <p className="text-xs text-secondary-500">Available nearby</p>
        <div className="flex items-baseline gap-2 mt-1.5">
          <p className="text-[11px] text-secondary-500">Lowest Price</p>
          <div className="ml-auto inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
            Best Price
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-primary-600">
            {showFrom && <span className="mr-1 text-sm font-semibold text-secondary-500">From</span>}
            {formatCurrency(unitPrice)}
          </span>
          {unitMrp > unitPrice && (
            <span className="text-sm text-secondary-400 line-through">{formatCurrency(unitMrp)}</span>
          )}
        </div>
      </div>

      <ShopOrderingBanner orderingStatus={shop?.orderingStatus} className="mx-4 mt-4" />

      {/* Specialities + quantity */}
      {product.isInStock && (
        <div className="mx-4 mt-4 space-y-4 rounded-2xl border border-secondary-100 bg-white p-3">
          <VariantSelector
            product={product}
            selection={selection}
            onChange={(next) => { setSelection(next); setShowOptionErrors(false); }}
            showErrors={showOptionErrors}
            compact
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-secondary-700">Quantity</span>
            <div className="flex items-center rounded-full bg-secondary-100">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-secondary-700 disabled:opacity-40"
              >
                <MinusIcon className="h-4 w-4" />
              </button>
              <span className="min-w-8 text-center text-sm font-bold text-secondary-900">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                disabled={quantity >= maxQuantity}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-500 text-white disabled:opacity-40"
              >
                <PlusIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sold by */}
      <Link to={`/shops/${shop._id}`} className="mx-4 mt-4 block bg-white border border-secondary-100 rounded-2xl p-3">
        <div className="flex items-center gap-3">
          <SmartImage
            src={getImgUrl(shop.images?.[0]?.url)}
            alt={shop.name}
            fallback={PLACEHOLDER}
            backdrop={false}
            className="w-12 h-12 rounded-xl"
          />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-wider text-secondary-400 font-bold">Sold by</p>
            <p className="font-extrabold text-secondary-900 truncate">{shop.name}</p>
          </div>
          {shop.rating > 0 && (
            <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
              {shop.rating.toFixed(1)}
              <StarSolid className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </Link>

      {/* Feature pills — derived from the shop's real settings */}
      <div className="px-4 mt-4 grid grid-cols-3 gap-2">
        <div className="bg-white border border-secondary-100 rounded-2xl p-3 text-center">
          <BuildingStorefrontIcon className="h-5 w-5 text-primary-500 mx-auto" />
          <p className="text-[11px] font-bold text-secondary-900 mt-1.5">Store Pickup</p>
          <p className="text-[10px] text-secondary-500">Available</p>
        </div>
        {distance != null && (Number(distance) > Number(shop.deliveryRadius || 25) || Number(distance) > 25) ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-center">
            <TruckIcon className="h-5 w-5 text-rose-500 mx-auto" />
            <p className="text-[11px] font-bold text-rose-900 mt-1.5 leading-tight">No Delivery</p>
            <p className="text-[10px] text-rose-600">To your location</p>
          </div>
        ) : shop.isDeliveryAvailable ? (
          <div className="bg-white border border-secondary-100 rounded-2xl p-3 text-center">
            <TruckIcon className="h-5 w-5 text-primary-500 mx-auto" />
            <p className="text-[11px] font-bold text-secondary-900 mt-1.5">Delivery</p>
            <p className="text-[10px] text-secondary-500">{shop.deliveryRadius ? `Within ${shop.deliveryRadius} km` : 'Available'}</p>
          </div>
        ) : null}
        {shop.status === 'approved' && (
          <div className="bg-white border border-secondary-100 rounded-2xl p-3 text-center">
            <CheckBadgeIcon className="h-5 w-5 text-primary-500 mx-auto" />
            <p className="text-[11px] font-bold text-secondary-900 mt-1.5">Verified</p>
            <p className="text-[10px] text-secondary-500">Shop</p>
          </div>
        )}
      </div>
      <div className="mx-4 mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/shipping-returns" className="text-xs font-semibold text-primary-600">
          How delivery, pickup and returns work →
        </Link>
        {cityPage && (
          <Link to={cityPage.path} className="text-xs font-semibold text-primary-600">
            More shops in {cityPage.name} →
          </Link>
        )}
      </div>
      <div className="mx-4 mt-3">
        <CompareButton type="products" item={compareItem} className="w-full justify-center" />
      </div>

      {/* Description */}
      {product.description && (
        <div className="px-4 mt-5">
          <h3 className="text-sm font-extrabold text-secondary-900 mb-1.5">About this product</h3>
          <p className="text-xs text-secondary-600 leading-relaxed">{product.description}</p>
        </div>
      )}

      {/* Specifications */}
      {(specifications.length > 0 || specificationName) && (
        <div className="px-4 mt-5">
          <h3 className="text-sm font-extrabold text-secondary-900 mb-2">Specifications</h3>
          <dl className="overflow-hidden rounded-2xl border border-secondary-100">
            {specificationName && (
              <div className="flex items-start gap-3 bg-secondary-50 px-3 py-2.5">
                <dt className="w-2/5 shrink-0 break-words text-[11px] font-bold uppercase tracking-wide text-secondary-500">
                  Variant
                </dt>
                <dd className="min-w-0 flex-1 break-words text-xs font-semibold text-secondary-900">
                  {specificationName}
                </dd>
              </div>
            )}
            {specifications.map((spec, idx) => (
              <div
                key={spec.key}
                className={`flex items-start gap-3 px-3 py-2.5 ${
                  (idx + (specificationName ? 1 : 0)) % 2 === 0 ? 'bg-secondary-50' : 'bg-white'
                }`}
              >
                <dt className="w-2/5 shrink-0 break-words text-[11px] font-bold uppercase tracking-wide text-secondary-500">
                  {spec.label}
                </dt>
                <dd className="min-w-0 flex-1 break-words text-xs font-semibold text-secondary-900">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <AiContentSection data={ai.data} title="Product overview" className="mt-6 px-4" />

      {/* Related */}
      {relatedProducts.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between px-4 mb-2">
            <h3 className="text-sm font-extrabold text-secondary-900">You might also like</h3>
            <Link to={categoryLink?.to || '/products'} className="text-xs font-bold text-primary-500">
              {categoryLink ? `More ${categoryLink.name}` : 'All products'}
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
            {relatedProducts.map((r) => (
              <Link key={r._id} to={`/products/${r._id}`} className="w-32 flex-shrink-0">
                <SmartImage
                  src={getImgUrl(r.images?.[0]?.url)}
                  alt={r.name}
                  fallback={PLACEHOLDER}
                  className="h-32 w-32 rounded-2xl border border-secondary-100"
                />
                <p className="text-xs font-bold text-secondary-900 mt-2 truncate">{r.name}</p>
                <p className="text-[11px] font-bold text-primary-600">{formatCurrency(r.price)}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Sticky action bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-secondary-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2 shadow-[0_-4px_25px_-4px_rgba(0,0,0,0.12)]">
        <button
          onClick={handleAddToCart}
          disabled={!canOrder}
          className="flex-1 py-3 rounded-xl border-2 border-primary-600 text-primary-600 font-bold text-xs sm:text-sm text-center disabled:opacity-50 disabled:border-secondary-300 disabled:text-secondary-400 active:scale-95 transition-all"
        >
          Add to Cart
        </button>
        <button
          onClick={handleBuyNow}
          disabled={!canOrder}
          className="flex-1 py-3 rounded-xl bg-primary-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-primary-600/30 disabled:opacity-60 disabled:bg-secondary-400 active:scale-95 transition-all"
        >
          {canOrder ? 'Buy Now' : ordersBlocked && canBuy ? 'Shop closed' : 'Unavailable'}
        </button>
      </div>
    </div>

    <div className="hidden md:block min-h-screen bg-secondary-50">
      {/* Sticky back bar */}
      <div className="bg-white/95 backdrop-blur-md border-b sticky top-16 z-30 shadow-sm w-full">
        <div className="container-custom py-3 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4" /> Back
          </button>
          <Breadcrumbs items={breadcrumbs} className="hidden lg:block flex-1 mx-6" />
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
        <div className="grid lg:grid-cols-2 gap-4 sm:gap-8 items-start">
          {/* Image gallery */}
          <div className="lg:sticky lg:top-28 space-y-3">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="relative bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 group"
            >
              <SmartImage
                key={selectedImage}
                src={getImgUrl(images[selectedImage]?.url)}
                alt={product.name}
                fallback={PLACEHOLDER}
                coverTolerance={1.5}
                enlarge
                background="bg-white"
                className="w-full h-80 md:h-96"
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
                    <SmartImage
                      src={getImgUrl(image.url)}
                      alt={`${product.name} ${idx + 1}`}
                      fallback={PLACEHOLDER}
                      backdrop={false}
                      className="w-full h-20"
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
                {categoryLink ? (
                  <Link
                    to={categoryLink.to}
                    className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize hover:bg-primary-100 transition-colors"
                  >
                    {categoryLink.name}
                  </Link>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize">
                    {catalogLabels[0] || product.category}
                  </span>
                )}
                {brandLink && (
                  <Link
                    to={brandLink.to}
                    className="px-3 py-1 rounded-full bg-secondary-100 text-secondary-700 text-xs font-semibold hover:bg-secondary-200 transition-colors"
                  >
                    More from {brandLink.name}
                  </Link>
                )}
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
              <h1 className="text-2xl md:text-2xl sm:text-3xl font-extrabold text-secondary-900 leading-tight">{product.name}</h1>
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
            <div className="bg-gradient-to-br from-primary-50 to-primary-50 rounded-2xl p-3.5 sm:p-5 border border-primary-100">
              <div className="flex items-baseline gap-3 mb-1">
                <span className="text-2xl sm:text-3xl font-extrabold text-primary-600">
                  {showFrom && <span className="mr-1 text-base font-semibold text-secondary-500">From</span>}
                  {formatCurrency(unitPrice)}
                </span>
                {unitMrp > unitPrice && (
                  <>
                    <span className="text-lg text-secondary-400 line-through">{formatCurrency(unitMrp)}</span>
                    <span className="px-2 py-0.5 bg-red-100 text-red-600 text-sm font-bold rounded-lg">
                      {discountPct}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-secondary-500">Inclusive of all taxes</p>

              {/* Stock status */}
              <div className={`mt-3 flex items-center gap-2 text-sm font-semibold ${canBuy ? 'text-emerald-700' : 'text-red-600'}`}>
                <span className={`w-2 h-2 rounded-full ${canBuy ? 'bg-emerald-500' : 'bg-red-500'}`} />
                {combinationSoldOut
                  ? 'This combination is out of stock'
                  : product.isInStock
                    ? `In Stock${(combination?.availableQuantity ?? product.availableQuantity) ? ` (${combination?.availableQuantity ?? product.availableQuantity} units${combination ? ' in this combination' : ''})` : ''}`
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
            {(product.quantity || product.sku || product.hsnCode || specifications.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                {specifications.map((spec) => (
                  <div key={spec.key} className="min-w-0 bg-secondary-50 rounded-xl p-3">
                    <p className="text-xs text-secondary-400 font-medium">
                      {spec.label}
                    </p>
                    <p className="text-sm font-semibold text-secondary-900 mt-0.5 break-words">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Specialities */}
            {product.isInStock && (
              <VariantSelector
                product={product}
                selection={selection}
                onChange={(next) => { setSelection(next); setShowOptionErrors(false); }}
                showErrors={showOptionErrors}
              />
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
                    onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                    disabled={quantity >= maxQuantity}
                    className="p-2.5 hover:bg-secondary-50 disabled:opacity-40 transition-colors"
                  >
                    <PlusIcon className="h-4 w-4 text-secondary-700" />
                  </button>
                </div>
                {(combination?.availableQuantity ?? product.availableQuantity) > 0 && (
                  <span className="text-xs text-secondary-400">Max {combination?.availableQuantity ?? product.availableQuantity}</span>
                )}
              </div>
            )}

            <ShopOrderingBanner orderingStatus={shop?.orderingStatus} className="mb-4" />

            {/* Add to cart */}
            <motion.button
              onClick={handleAddToCart}
              disabled={!canOrder}
              whileHover={canOrder ? { scale: 1.02 } : {}}
              whileTap={canOrder ? { scale: 0.98 } : {}}
              className="w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60
                bg-gradient-to-r from-primary-600 to-primary-600 text-white shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40"
            >
              <ShoppingCartIcon className="h-6 w-6" />
              {canOrder
                ? `Add ${quantity > 1 ? `${quantity} Items` : 'to Cart'}`
                : ordersBlocked && canBuy ? 'Shop closed right now' : 'Out of Stock'}
            </motion.button>

            <CompareButton type="products" item={compareItem} />

            {/* Shop info card */}
            <Link
              to={`/shops/${shop._id}`}
              className="block bg-white rounded-2xl p-4 border border-secondary-100 shadow-sm hover:shadow-md hover:border-primary-200 transition-all duration-300 group"
            >
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <SmartImage
                    src={getImgUrl(shop.images?.[0]?.url)}
                    alt={shop.name}
                    fallback={PLACEHOLDER}
                    backdrop={false}
                    className="w-16 h-16 rounded-xl"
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
              {distance != null && (Number(distance) > Number(shop.deliveryRadius || 25) || Number(distance) > 25) ? (
                <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center gap-2 text-xs text-rose-600 font-semibold">
                  <TruckIcon className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                  <span>Delivery Not Available for Your Location ({distance} km away • delivers within {shop.deliveryRadius || 25} km)</span>
                </div>
              ) : shop.isDeliveryAvailable ? (
                <div className="mt-3 pt-3 border-t border-secondary-100 flex items-center gap-4 text-xs text-secondary-500">
                  <span className="flex items-center gap-1 text-emerald-600 font-medium">
                    <TruckIcon className="h-3.5 w-3.5" /> Delivery within {shop.deliveryRadius} km
                  </span>
                  <span>{customerDeliveryLabel(shop, distance)}</span>
                  {shop.minOrderAmount > 0 && (
                    <span>Min. {formatCurrency(shop.minOrderAmount)}</span>
                  )}
                </div>
              ) : null}
            </Link>
            <Link to="/shipping-returns" className="inline-flex items-center gap-1.5 text-sm text-secondary-500 hover:text-primary-600 transition-colors">
              <TruckIcon className="h-4 w-4" /> How delivery, pickup and returns work
            </Link>
            {cityPage && (
              <Link to={cityPage.path} className="ml-5 inline-flex items-center gap-1.5 text-sm text-secondary-500 hover:text-primary-600 transition-colors">
                <MapPinIcon className="h-4 w-4" /> More shops in {cityPage.name}
              </Link>
            )}
          </motion.div>
        </div>

        <AiContentSection data={ai.data} title="Product overview" className="mt-16 max-w-3xl" />

        {/* Related products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-extrabold text-secondary-900">You might also like</h2>
              <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-1">
              {/* Same shop, same catalog category: a like-for-like comparison. */}
              <Link
                to={comparisonPath('products', [product._id, relatedProducts[0]._id])}
                className="text-sm text-primary-600 hover:text-primary-700 font-semibold"
              >
                Compare with {relatedProducts[0].name}
              </Link>
              <Link
                to={categoryLink?.to || '/products'}
                className="text-sm text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1 group"
              >
                {categoryLink ? `View all ${categoryLink.name}` : 'View all products'}
                <ArrowRightIcon className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((related, i) => (
                // A real link (not an onClick) so crawlers can follow it too.
                <MotionLink
                  key={related._id}
                  to={`/products/${related._id}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  whileHover={{ y: -5 }}
                  className="block bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 hover:shadow-xl transition-all duration-300 group"
                >
                  <div className="relative h-40 overflow-hidden">
                    <SmartImage
                      src={getImgUrl(related.images?.[0]?.url)}
                      alt={related.name}
                      fallback={PLACEHOLDER}
                      className="absolute inset-0"
                      imgClassName="group-hover:scale-110"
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
                </MotionLink>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default ProductDetails;

/* ─── Loading skeleton ─────────────────────────────────────────
   Mirrors both loaded layouts: the mobile view (top bar, full-width image,
   info, "sold by" card, feature pills, sticky action bar) and the desktop view
   (sticky back bar, gallery + thumbnails, title / price card / details / CTA /
   shop card). The Back buttons stay usable while loading. */
const ProductDetailsSkeleton = ({ onBack }) => (
  <SkeletonScreen label="Loading product">
    {/* Mobile */}
    <div className="md:hidden bg-white min-h-screen pb-24">
      <div className="sticky top-0 z-30 bg-white border-b border-secondary-100">
        <div className="flex items-center justify-between px-3 py-3">
          <button onClick={onBack} className="p-1.5 rounded-full hover:bg-secondary-100" aria-label="Back">
            <ChevronLeftIcon className="h-6 w-6 text-secondary-800" />
          </button>
          <div className="flex items-center gap-2">
            <Skeleton rounded="rounded-full" className="h-9 w-9" />
            <Skeleton rounded="rounded-full" className="h-9 w-9" />
          </div>
        </div>
      </div>
      <div aria-hidden="true">
        <Skeleton rounded="rounded-none" className="w-full h-80" />
        <div className="px-4 pt-3 space-y-2">
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-3.5 w-1/3" />
          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="ml-auto h-3 w-14" />
          </div>
        </div>
        <div className="px-4 pt-4 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-32" />
        </div>
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl border border-secondary-100 p-3">
          <Skeleton rounded="rounded-xl" className="w-12 h-12 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-12" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="px-4 mt-4 grid grid-cols-3 gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-secondary-100 p-3 flex flex-col items-center gap-1.5">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-2.5 w-10" />
            </div>
          ))}
        </div>
        <div className="px-4 mt-5 space-y-2">
          <Skeleton className="h-4 w-36" />
          <SkeletonText lines={3} />
        </div>
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 border-t border-secondary-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2">
          <Skeleton rounded="rounded-xl" className="h-11 flex-1" />
          <Skeleton rounded="rounded-xl" className="h-11 flex-1" />
        </div>
      </div>
    </div>

    {/* Desktop */}
    <div className="hidden md:block min-h-screen bg-secondary-50">
      <div className="bg-white/95 backdrop-blur-md border-b sticky top-16 z-30 shadow-sm w-full">
        <div className="container-custom py-3 flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-secondary-600 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <ChevronLeftIcon className="h-4 w-4" /> Back
          </button>
          <div className="flex items-center gap-2">
            <Skeleton rounded="rounded-xl" className="h-8 w-8" />
            <Skeleton rounded="rounded-xl" className="h-8 w-8" />
          </div>
        </div>
      </div>
      <div className="container-custom py-8">
        <div aria-hidden="true" className="grid lg:grid-cols-2 gap-4 sm:gap-8 items-start">
          <div className="space-y-3">
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-secondary-100 p-4">
              <Skeleton rounded="rounded-xl" className="w-full h-72 md:h-[22rem]" />
            </div>
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} rounded="rounded-xl" className="h-20 w-full" />
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <Skeleton rounded="rounded-full" className="h-6 w-24" />
                <Skeleton rounded="rounded-full" className="h-6 w-16" />
              </div>
              <Skeleton className="h-8 w-4/5" />
              <Skeleton className="h-4 w-1/3 mt-2" />
            </div>
            <Skeleton className="h-4 w-44" />
            <div className="rounded-2xl p-3.5 sm:p-5 border border-primary-100 bg-primary-50/50 space-y-2">
              <div className="flex items-baseline gap-3">
                <Skeleton className="h-8 w-28" />
                <Skeleton className="h-5 w-16" />
              </div>
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-40 mt-1" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <SkeletonText lines={3} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-3 space-y-1.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
            <Skeleton rounded="rounded-2xl" className="h-14 w-full" />
            <div className="bg-white rounded-2xl p-4 border border-secondary-100 shadow-sm flex items-center gap-3">
              <Skeleton rounded="rounded-xl" className="w-12 h-12 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </SkeletonScreen>
);
