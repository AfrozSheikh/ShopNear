import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { DemoNoticeBanner } from '../../components/demo/DemoBadge';
import { isDemoItem, showDemoNotice } from '../../demo/demoNotice';
import {
  ChevronLeftIcon,
  ShoppingCartIcon,
  HeartIcon,
  ShareIcon,
  MapPinIcon,
  TruckIcon,
  MinusIcon,
  PlusIcon,
  CheckBadgeIcon,
  BuildingStorefrontIcon,
  ArrowRightIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolid, StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { productsApi } from '../../api/products';
import { shopsApi } from '../../api/shops';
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
import { getProductImage, PLACEHOLDERS, resolveImageUrl } from '../../utils/imageUrl';
import { useCustomerAction } from '../../hooks/useCustomerAction';
import { useCart } from '../../context/CartContext';
import { useLocation } from '../../context/LocationContext';
import { useWishlist } from '../../hooks/useWishlist';
import { recordRecentlyViewedProduct } from '../../hooks/useRecentlyViewed';
import { formatCurrency, calculateDistance } from '../../utils/helpers';
import { getProductSpecifications } from '../../utils/catalogInventory';
import {
  findSelectedCombination,
  getVariantCombinations,
  lowestCombinationPrice,
  missingOptionLabels,
} from '../../utils/productOptions';
import VariantSelector from '../../components/product/VariantSelector';
import ProductGallery from '../../components/product/ProductGallery';
import StickyBuyBox from '../../components/product/StickyBuyBox';
import ProductCard from '../../components/product/ProductCard';
import PriceDisplay from '../../components/ui/PriceDisplay';
import Rating from '../../components/ui/Rating';
import TrustBadges from '../../components/ui/TrustBadges';
import ShopOrderingBanner from '../../components/shop/ShopOrderingBanner';
import LocationPickerModal from '../../components/location/LocationPickerModal';
import SmartImage from '../../components/ui/SmartImage';
import { Skeleton, SkeletonScreen, SkeletonText } from '../../components/ui/Skeleton';
import ItemUnavailable from '../../components/seo/ItemUnavailable';
import toast from 'react-hot-toast';

const ProductDetails = () => {
  const { id } = useParams();
  const ai = useAiContent('product', id);
  const navigate = useNavigate();
  const { requireCustomer } = useCustomerAction();
  const { addToCart } = useCart();
  const { location: userLocation } = useLocation();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selection, setSelection] = useState({});
  const [showOptionErrors, setShowOptionErrors] = useState(false);
  const [distance, setDistance] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [showMiniBar, setShowMiniBar] = useState(false);
  const buyBoxRef = useRef(null);

  useEffect(() => {
    setSelection({});
    setShowOptionErrors(false);
    setQuantity(1);
    fetchProductDetails();
  }, [id]);

  // Show compact desktop sticky bar once main Buy Box leaves viewport
  useEffect(() => {
    const el = buyBoxRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setShowMiniBar(!entry.isIntersecting && window.scrollY > 360),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product, shop]);

  useEffect(() => {
    const combination = product ? findSelectedCombination(product, selection) : null;
    if (combination?.availableQuantity > 0) {
      setQuantity((current) => Math.min(current, combination.availableQuantity));
    }
  }, [product, selection]);

  useEffect(() => {
    if (shop && userLocation && shop.location?.coordinates?.length === 2) {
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
          limit: 6,
        }),
      ]);
      const shopData = shopRes.data.shop;
      setShop(shopData);
      setRelatedProducts((relatedRes.data.products || []).filter((p) => p._id !== id).slice(0, 4));
      recordRecentlyViewedProduct({ ...productData, shop: shopData });
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  };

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
      setShowOptionErrors(true);
    }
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

  const handleAddToCart = () => addSelectionToCart('Please login to add items to cart');
  const handleBuyNow = () => {
    if (addSelectionToCart('Please login to buy')) navigate('/cart');
  };

  const handleQuickAddRelated = (rel) => {
    if (isDemoItem(rel)) { showDemoNotice(); return; }
    if (!requireCustomer('Please login to add items to cart')) return;
    addToCart(rel, rel.shop?._id || rel.shop || shop?._id, shop?.name);
  };

  const handleWishlist = () => {
    if (!product) return;
    toggleWishlist({ ...product, id: product._id, shop, image: getProductImage(product) });
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title: product.name, text: `Check out ${product.name} on Buyntra`, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const cityPage = useCityPage(shop?.address);
  const catalogPath = useCatalogPages();

  if (loading) return <ProductDetailsSkeleton onBack={() => navigate(-1)} />;
  if (loadError) return <ItemUnavailable kind="product" error={loadError} onRetry={fetchProductDetails} />;
  if (!product || !shop) return null;

  const images = product.images?.length > 0 ? product.images : [{ url: null }];
  const catalogLabels = [
    product.meta?.catalogCategoryName,
    product.meta?.catalogSubcategoryName,
  ].filter(Boolean);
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
  const specifications = getProductSpecifications(product);
  const combinationTracked = getVariantCombinations(product).length > 0;
  const combination = findSelectedCombination(product, selection);
  const fromPrice = combinationTracked && !combination ? lowestCombinationPrice(product) : null;
  const unitPrice = combination?.price ?? fromPrice ?? product.price;
  const unitMrp = Math.max(product.mrp || 0, unitPrice);
  const showFrom = fromPrice !== null
    && getVariantCombinations(product).some((row) => row.isActive !== false && Number(row.price) !== fromPrice);
  const stockQty = combination ? combination.availableQuantity : product.availableQuantity;
  const maxQuantity = stockQty || 99;
  const combinationSoldOut = Boolean(combination)
    && (combination.isActive === false || (combination.availableQuantity || 0) <= 0);
  const canBuy = product.isInStock && !combinationSoldOut;
  const ordersBlocked = Boolean(shop?.orderingStatus && !shop.orderingStatus.acceptingOrders);
  const canOrder = canBuy && !ordersBlocked;
  const discountPct = unitMrp > unitPrice ? Math.round(((unitMrp - unitPrice) / unitMrp) * 100) : 0;
  const isLowStock = canBuy && stockQty > 0 && stockQty <= (product.lowStockThreshold || 5);
  const saved = isWishlisted(product._id);
  const isPublicProduct = product.isActive !== false && shop.status === 'approved' && shop.isActive !== false && !isDemoItem(product);

  const specRows = [
    specificationName ? { key: '_variant', label: 'Variant', value: specificationName } : null,
    product.quantity ? { key: '_unit', label: 'Unit Size', value: `${product.quantity} ${product.unit || ''}`.trim() } : null,
    product.sku ? { key: '_sku', label: 'SKU', value: product.sku } : null,
    product.hsnCode ? { key: '_hsn', label: 'HSN Code', value: product.hsnCode } : null,
    ...specifications,
  ].filter(Boolean);

  return (
    <>
      <Seo
        {...productMeta({ product, shop, indexable: isPublicProduct, ai: ai.data })}
        jsonLd={isPublicProduct ? [
          productSchema(product, shop),
          breadcrumbSchema(breadcrumbs, `/products/${product._id}`),
        ] : undefined}
      />
      <DemoNoticeBanner item={product} />

      <div className="min-h-screen pb-24 md:pb-14">
        {/* Sticky Sub-header Bar (offset below Navbar on desktop!) */}
        <div className="sticky top-0 md:sticky-below-header z-30 bg-white border-b border-secondary-200/80 shadow-xs">
          <div className="container-custom h-12 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1 text-sm font-semibold text-secondary-700 hover:text-primary-700 shrink-0"
            >
              <ChevronLeftIcon className="h-5 w-5" />
              <span className="hidden sm:inline">Back</span>
            </button>

            <Breadcrumbs items={breadcrumbs} className="hidden md:block flex-1 min-w-0" />

            {/* Desktop scroll-activated compact Buy Bar */}
            {showMiniBar && (
              <div className="hidden lg:flex items-center gap-3 ml-auto mr-3 pl-4 border-l border-secondary-200">
                <span className="text-sm font-extrabold text-secondary-900 price-tabular">
                  {formatCurrency(unitPrice)}
                </span>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!canOrder}
                  className="px-3.5 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!canOrder}
                  className="px-3.5 py-1.5 rounded-lg bg-secondary-900 hover:bg-secondary-800 text-white text-xs font-bold disabled:opacity-50"
                >
                  Buy Now
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                className="p-2 rounded-xl hover:bg-secondary-100 text-secondary-600 transition-colors"
              >
                <ShareIcon className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`p-2 rounded-xl transition-colors ${
                  saved ? 'bg-rose-50 text-rose-600' : 'hover:bg-rose-50 text-secondary-600 hover:text-rose-500'
                }`}
              >
                {saved ? <HeartSolid className="h-5 w-5" /> : <HeartIcon className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Breadcrumbs */}
        <Breadcrumbs items={breadcrumbs} className="md:hidden px-4 pt-3 bg-white" />

        {/* ── Main Responsive PDP Grid (3 columns on desktop!) ── */}
        <div className="md:container-custom md:pt-6">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,42%)_1fr_320px] gap-0 md:gap-6 items-start">
            {/* Column 1: Gallery (Sticky on desktop) */}
            <div className="lg:sticky lg:top-[calc(var(--header-desktop-h)+4rem)]">
              <ProductGallery
                images={images}
                productName={product.name}
                discountPct={discountPct}
                isInStock={product.isInStock}
              />
            </div>

            {/* Column 2: Product Identity, Price (mobile), Variants, Seller, Specs */}
            <div className="bg-white md:rounded-2xl md:border md:border-secondary-200/80 md:shadow-xs p-4 sm:p-6 space-y-5">
              {/* Tags */}
              <div className="flex flex-wrap items-center gap-1.5">
                {categoryLink ? (
                  <Link
                    to={categoryLink.to}
                    className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold hover:bg-primary-100"
                  >
                    {categoryLink.name}
                  </Link>
                ) : (catalogLabels[0] || product.category) && (
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 text-xs font-semibold capitalize">
                    {catalogLabels[0] || product.category}
                  </span>
                )}
                {brandLink && (
                  <Link
                    to={brandLink.to}
                    className="px-2.5 py-0.5 rounded-full bg-secondary-100 text-secondary-700 text-xs font-semibold hover:bg-secondary-200"
                  >
                    Brand: {brandLink.name}
                  </Link>
                )}
                {specificationName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-secondary-100 text-secondary-700 text-xs font-semibold">
                    {specificationName}
                  </span>
                )}
              </div>

              {/* Title + Ratings Summary */}
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-secondary-900 leading-snug">
                  {product.name}
                </h1>
                {catalogLabels.length > 1 && (
                  <p className="text-xs text-secondary-500 mt-1">{catalogLabels.slice(1).join(' / ')}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-2.5">
                  {product.rating > 0 && (
                    <a href="#reviews" className="inline-flex items-center gap-2 hover:opacity-85">
                      <Rating value={product.rating} reviewCount={product.totalRatings} variant="pill" />
                      <span className="text-xs font-semibold text-primary-700 hover:underline">
                        Ratings summary
                      </span>
                    </a>
                  )}
                  <span className={`text-xs font-bold ${canBuy ? 'text-emerald-700' : 'text-red-600'}`}>
                    {combinationSoldOut ? 'Selection out of stock' : product.isInStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
              </div>

              {/* Mobile / Tablet Price Block (desktop shows it inside right Buy Box too) */}
              <div className="lg:hidden rounded-2xl bg-slate-50 border border-secondary-200 p-3.5 space-y-2">
                <PriceDisplay price={unitPrice} mrp={unitMrp} showFrom={showFrom} showSavings size="lg" />
                <p className="text-[11px] text-secondary-500">Inclusive of all taxes</p>
                <ShopOrderingBanner orderingStatus={shop?.orderingStatus} />
              </div>

              {/* Variants */}
              {product.isInStock && (
                <div className="pt-2 border-t border-secondary-100">
                  <VariantSelector
                    product={product}
                    selection={selection}
                    onChange={(next) => { setSelection(next); setShowOptionErrors(false); }}
                    showErrors={showOptionErrors}
                  />
                </div>
              )}

              {/* Mobile quantity picker */}
              {product.isInStock && (
                <div className="lg:hidden flex items-center justify-between rounded-xl border border-secondary-200 bg-secondary-50 px-3.5 py-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-secondary-600">Quantity</span>
                  <div className="flex items-center rounded-lg bg-white border border-secondary-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 flex items-center justify-center text-secondary-700 disabled:opacity-40"
                    >
                      <MinusIcon className="h-4 w-4" />
                    </button>
                    <span className="min-w-8 text-center text-sm font-extrabold text-secondary-900 price-tabular">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
                      disabled={quantity >= maxQuantity}
                      aria-label="Increase quantity"
                      className="w-8 h-8 flex items-center justify-center bg-primary-600 text-white disabled:opacity-40"
                    >
                      <PlusIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Mobile Feature Cards */}
              <div className="lg:hidden grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-secondary-200 bg-white p-2.5 text-center">
                  <BuildingStorefrontIcon className="h-5 w-5 text-primary-600 mx-auto" />
                  <p className="text-[11px] font-bold text-secondary-900 mt-1">Store Pickup</p>
                  <p className="text-[10px] text-secondary-500">Free</p>
                </div>
                {shop.isDeliveryAvailable && (
                  distance != null && (Number(distance) > Number(shop.deliveryRadius || 25) || Number(distance) > 25) ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-center">
                      <TruckIcon className="h-5 w-5 text-rose-600 mx-auto" />
                      <p className="text-[11px] font-bold text-rose-900 mt-1">No Delivery</p>
                      <p className="text-[10px] text-rose-700">Out of range</p>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-secondary-200 bg-white p-2.5 text-center">
                      <TruckIcon className="h-5 w-5 text-emerald-600 mx-auto" />
                      <p className="text-[11px] font-bold text-secondary-900 mt-1">Delivery</p>
                      <p className="text-[10px] text-secondary-500 truncate">{customerDeliveryLabel(shop, distance)}</p>
                    </div>
                  )
                )}
                {shop.status === 'approved' && (
                  <div className="rounded-xl border border-secondary-200 bg-white p-2.5 text-center">
                    <CheckBadgeIcon className="h-5 w-5 text-emerald-600 mx-auto" />
                    <p className="text-[11px] font-bold text-secondary-900 mt-1">Verified</p>
                    <p className="text-[10px] text-secondary-500">Local shop</p>
                  </div>
                )}
              </div>

              {/* Description / About */}
              {product.description && (
                <div className="pt-4 border-t border-secondary-100">
                  <h2 className="text-sm font-extrabold text-secondary-900 mb-2">About this item</h2>
                  <p className="text-sm text-secondary-700 leading-relaxed whitespace-pre-line">{product.description}</p>
                </div>
              )}

              {/* Flipkart-style Alternating Specifications Table */}
              {specRows.length > 0 && (
                <div className="pt-4 border-t border-secondary-100">
                  <h2 className="text-sm font-extrabold text-secondary-900 mb-3">Specifications</h2>
                  <dl className="rounded-xl overflow-hidden border border-secondary-200 divide-y divide-secondary-100">
                    {specRows.map((spec, idx) => (
                      <div
                        key={spec.key}
                        className={`grid grid-cols-5 gap-3 px-4 py-2.5 text-xs sm:text-sm ${
                          idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'
                        }`}
                      >
                        <dt className="col-span-2 font-semibold text-secondary-500 break-words">{spec.label}</dt>
                        <dd className="col-span-3 font-medium text-secondary-900 break-words">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {/* Seller Summary Card */}
              <Link
                to={`/shops/${shop._id}`}
                className="block rounded-2xl border border-secondary-200 bg-slate-50/70 hover:bg-white hover:border-primary-200 p-4 transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <SmartImage
                    src={resolveImageUrl(shop.images?.[0]?.url, PLACEHOLDERS.shop)}
                    alt={shop.name}
                    fallback={PLACEHOLDERS.shop}
                    backdrop={false}
                    className="w-14 h-14 rounded-xl border border-secondary-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-secondary-500">Sold by</p>
                    <p className="text-sm font-extrabold text-secondary-900 group-hover:text-primary-700 truncate flex items-center gap-1">
                      <span className="truncate">{shop.name}</span>
                      {shop.status === 'approved' && <CheckBadgeIcon className="h-4 w-4 text-emerald-600 shrink-0" />}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-secondary-500">
                      {shop.address?.city && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPinIcon className="h-3.5 w-3.5" /> {shop.address.city}
                        </span>
                      )}
                      {distance != null && <span className="font-semibold text-primary-700">{distance} km away</span>}
                      {shop.rating > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                          {shop.rating.toFixed(1)} <StarSolid className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRightIcon className="h-5 w-5 text-secondary-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>
              </Link>

              {/* Helpful Links */}
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-primary-700 pt-1">
                <Link to="/shipping-returns" className="hover:underline inline-flex items-center gap-1">
                  <TruckIcon className="h-4 w-4" /> Delivery, pickup & returns
                </Link>
                {cityPage && (
                  <Link to={cityPage.path} className="hover:underline inline-flex items-center gap-1">
                    <MapPinIcon className="h-4 w-4" /> More shops in {cityPage.name}
                  </Link>
                )}
              </div>

              <div className="lg:hidden">
                <CompareButton type="products" item={compareItem} className="w-full justify-center" />
                <TrustBadges compact className="mt-3" />
              </div>

              {/* Ratings Summary anchor */}
              <div id="reviews" className="pt-4 border-t border-secondary-100">
                <h2 className="text-sm font-extrabold text-secondary-900 mb-2">Customer Ratings</h2>
                {product.rating > 0 ? (
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-secondary-100">
                    <div className="text-center pr-4 border-r border-secondary-200">
                      <p className="text-3xl font-black text-secondary-900 price-tabular">{product.rating.toFixed(1)}</p>
                      <Rating value={product.rating} size="sm" className="justify-center mt-1" />
                      <p className="text-[11px] text-secondary-500 mt-1 price-tabular">
                        {product.totalRatings || 0} rating{product.totalRatings === 1 ? '' : 's'}
                      </p>
                    </div>
                    <p className="text-xs text-secondary-600 leading-relaxed">
                      Aggregate rating from verified Buyntra activity. Written customer reviews and photos are planned in a future update.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-secondary-100 text-xs text-secondary-500">
                    No ratings yet for this listing.
                  </div>
                )}
              </div>
            </div>

            {/* Column 3: Sticky Buy Box (Desktop only) */}
            <div ref={buyBoxRef} className="hidden lg:block lg:sticky lg:top-[calc(var(--header-desktop-h)+4rem)]">
              <StickyBuyBox
                product={product}
                shop={shop}
                unitPrice={unitPrice}
                unitMrp={unitMrp}
                showFrom={showFrom}
                quantity={quantity}
                setQuantity={setQuantity}
                maxQuantity={maxQuantity}
                canBuy={canBuy}
                canOrder={canOrder}
                ordersBlocked={ordersBlocked}
                combinationSoldOut={combinationSoldOut}
                isLowStock={isLowStock}
                stockQty={stockQty}
                distance={distance}
                userLocation={userLocation}
                onOpenLocation={() => setLocationPickerOpen(true)}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                compareItem={compareItem}
              />
            </div>
          </div>

          <AiContentSection data={ai.data} title="Product overview" className="mt-8 px-4 md:px-0 max-w-4xl" />

          {/* Related Products using upgraded ProductCard */}
          {relatedProducts.length > 0 && (
            <section className="mt-8 px-4 md:px-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-lg sm:text-xl font-extrabold text-secondary-900">You might also like</h2>
                <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                  <Link
                    to={comparisonPath('products', [product._id, relatedProducts[0]._id])}
                    className="text-secondary-700 hover:text-primary-700 hover:underline"
                  >
                    Compare with {relatedProducts[0].name}
                  </Link>
                  <Link
                    to={categoryLink?.to || '/products'}
                    className="text-primary-700 hover:underline inline-flex items-center gap-1"
                  >
                    {categoryLink ? `View all ${categoryLink.name}` : 'All products'}
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {relatedProducts.map((rel) => (
                  <ProductCard
                    key={rel._id}
                    product={{ ...rel, shop: rel.shop || shop }}
                    onAddToCart={handleQuickAddRelated}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Mobile Sticky Dual CTA Bar */}
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white border-t border-secondary-200 px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex items-center gap-2.5 shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)]">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!canOrder}
            className="flex-1 h-11 rounded-xl border-2 border-primary-600 text-primary-700 font-extrabold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:border-secondary-300 disabled:text-secondary-400 active:scale-[0.98] transition-all"
          >
            <ShoppingCartIcon className="h-4.5 w-4.5" />
            Add to Cart
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={!canOrder}
            className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 disabled:bg-secondary-400 active:scale-[0.98] transition-all"
          >
            <BoltIcon className="h-4.5 w-4.5" />
            {canOrder ? 'Buy Now' : ordersBlocked && canBuy ? 'Shop Closed' : 'Unavailable'}
          </button>
        </div>
      </div>

      <LocationPickerModal open={locationPickerOpen} onClose={() => setLocationPickerOpen(false)} />
    </>
  );
};

export default ProductDetails;

const ProductDetailsSkeleton = ({ onBack }) => (
  <SkeletonScreen label="Loading product" className="min-h-screen pb-24">
    <div className="sticky top-0 md:sticky-below-header z-30 bg-white border-b border-secondary-200">
      <div className="container-custom h-12 flex items-center justify-between">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-semibold text-secondary-700">
          <ChevronLeftIcon className="h-5 w-5" /> Back
        </button>
        <div className="flex gap-2">
          <Skeleton rounded="rounded-xl" className="h-8 w-8" />
          <Skeleton rounded="rounded-xl" className="h-8 w-8" />
        </div>
      </div>
    </div>
    <div className="container-custom pt-6 grid grid-cols-1 lg:grid-cols-[minmax(360px,42%)_1fr_320px] gap-6">
      <Skeleton rounded="rounded-2xl" className="h-80 lg:h-[440px] w-full" />
      <div className="bg-white rounded-2xl border border-secondary-200 p-6 space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="h-4 w-40" />
        <SkeletonText lines={4} />
      </div>
      <div className="hidden lg:block bg-white rounded-2xl border border-secondary-200 p-5 space-y-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-4 w-28" />
        <Skeleton rounded="rounded-xl" className="h-11 w-full" />
        <Skeleton rounded="rounded-xl" className="h-11 w-full" />
      </div>
    </div>
  </SkeletonScreen>
);
