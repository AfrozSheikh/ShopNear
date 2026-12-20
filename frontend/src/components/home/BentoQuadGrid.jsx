import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import SmartImage from '../ui/SmartImage';
import { getProductImage, getShopImage, PLACEHOLDERS, sizedImageUrl } from '../../utils/imageUrl';
import { formatCurrency } from '../../utils/helpers';
import { getServiceMeta } from '../../utils/catalogMeta';

const QuadCard = ({ title, subtitle, ctaLabel, ctaTo, children }) => (
  <div className="bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 flex flex-col h-full">
    <div className="mb-3">
      <h2 className="text-base font-extrabold text-secondary-900 leading-tight">{title}</h2>
      {subtitle && <p className="text-[11px] text-secondary-500 mt-0.5">{subtitle}</p>}
    </div>
    <div className="grid grid-cols-2 gap-2.5 flex-1">
      {children}
    </div>
    <Link
      to={ctaTo}
      className="mt-3 pt-2.5 border-t border-secondary-100 inline-flex items-center justify-between text-xs font-bold text-primary-700 hover:text-primary-800 transition-colors"
    >
      <span>{ctaLabel}</span>
      <ChevronRightIcon className="h-3.5 w-3.5" />
    </Link>
  </div>
);

/**
 * Amazon-inspired 4-card mosaic grid highlighting live deals, shops,
 * services, and budget picks using real loaded data.
 */
const BentoQuadGrid = ({ products = [], shops = [], services = [], loading = false }) => {
  if (loading) {
    return (
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-secondary-200/80 p-4 space-y-3">
            <div className="skeleton h-5 w-2/3 rounded-md" />
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: 4 }).map((__, j) => (
                <div key={j} className="skeleton aspect-square rounded-xl" />
              ))}
            </div>
            <div className="skeleton h-4 w-1/3 rounded-md" />
          </div>
        ))}
      </section>
    );
  }

  const discountedProducts = [...products]
    .filter((p) => Number(p.mrp) > Number(p.price))
    .sort((a, b) => ((b.mrp - b.price) / b.mrp) - ((a.mrp - a.price) / a.mrp))
    .slice(0, 4);
  const dealTiles = discountedProducts.length >= 2 ? discountedProducts : products.slice(0, 4);

  const budgetTiles = [...products]
    .filter((p) => Number(p.price) > 0 && Number(p.price) <= 499)
    .sort((a, b) => Number(a.price) - Number(b.price))
    .slice(0, 4);
  const budgetFallback = budgetTiles.length >= 2 ? budgetTiles : [...products].sort((a, b) => (a.price || 0) - (b.price || 0)).slice(0, 4);

  const topShops = [...shops]
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, 4);

  const topServices = services.slice(0, 4);

  if (!dealTiles.length && !topShops.length && !topServices.length) return null;

  return (
    <section aria-label="Curated highlights" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {dealTiles.length > 0 && (
        <QuadCard
          title="Top Deals Near You"
          subtitle="Best savings in local stock"
          ctaLabel="See all deals"
          ctaTo="/products"
        >
          {dealTiles.map((p) => {
            const pct = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
            return (
              <Link key={p._id} to={`/products/${p._id}`} className="group flex flex-col min-w-0">
                <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary-50 border border-secondary-100">
                  <SmartImage
                    src={sizedImageUrl(getProductImage(p), 160)}
                    alt={p.name}
                    fallback={PLACEHOLDERS.product}
                    background="bg-white"
                    className="h-full w-full"
                    imgClassName="group-hover:scale-105"
                  />
                  {pct > 0 && (
                    <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded price-tabular">
                      {pct}% off
                    </span>
                  )}
                </div>
                <span className="mt-1 text-[11px] font-medium text-secondary-700 truncate group-hover:text-primary-700">
                  {p.name}
                </span>
              </Link>
            );
          })}
        </QuadCard>
      )}

      {budgetFallback.length > 0 && (
        <QuadCard
          title={budgetTiles.length >= 2 ? 'Everyday Picks Under ₹499' : 'Value Picks Near You'}
          subtitle="Smart finds from nearby stores"
          ctaLabel="Shop budget finds"
          ctaTo="/search?maxPrice=499"
        >
          {budgetFallback.map((p) => (
            <Link key={p._id} to={`/products/${p._id}`} className="group flex flex-col min-w-0">
              <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary-50 border border-secondary-100">
                <SmartImage
                  src={sizedImageUrl(getProductImage(p), 160)}
                  alt={p.name}
                  fallback={PLACEHOLDERS.product}
                  background="bg-white"
                  className="h-full w-full"
                  imgClassName="group-hover:scale-105"
                />
                <span className="absolute bottom-1 left-1 bg-secondary-900/85 text-white text-[10px] font-bold px-1.5 py-0.5 rounded price-tabular">
                  {formatCurrency(p.price)}
                </span>
              </div>
              <span className="mt-1 text-[11px] font-medium text-secondary-700 truncate group-hover:text-primary-700">
                {p.name}
              </span>
            </Link>
          ))}
        </QuadCard>
      )}

      {topShops.length > 0 && (
        <QuadCard
          title="Top-Rated Shops"
          subtitle="Verified neighborhood stores"
          ctaLabel="Explore all shops"
          ctaTo="/shops"
        >
          {topShops.map((shop) => (
            <Link key={shop._id} to={`/shops/${shop._id}`} className="group flex flex-col min-w-0">
              <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary-100 border border-secondary-100">
                <SmartImage
                  src={sizedImageUrl(getShopImage(shop), 160)}
                  alt={shop.name}
                  fallback={PLACEHOLDERS.shop}
                  fit="cover"
                  className="h-full w-full"
                  imgClassName="group-hover:scale-105"
                />
                {shop.rating > 0 && (
                  <span className="absolute bottom-1 left-1 bg-emerald-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 price-tabular">
                    {shop.rating.toFixed(1)}
                    <StarSolid className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>
              <span className="mt-1 text-[11px] font-semibold text-secondary-800 truncate group-hover:text-primary-700">
                {shop.name}
              </span>
            </Link>
          ))}
        </QuadCard>
      )}

      {topServices.length > 0 && (
        <QuadCard
          title="Book Local Services"
          subtitle="Trusted pros near your home"
          ctaLabel="Browse services"
          ctaTo="/services"
        >
          {topServices.map((svc) => {
            const meta = getServiceMeta(svc);
            const hasImg = Boolean(svc.images?.[0]?.url);
            return (
              <Link key={svc._id} to={`/services/${svc._id}`} className="group flex flex-col min-w-0">
                <div
                  className="relative aspect-square rounded-xl overflow-hidden border border-secondary-100 flex items-center justify-center"
                  style={{ backgroundColor: meta.bg }}
                >
                  {hasImg ? (
                    <SmartImage
                      src={sizedImageUrl(svc.images[0].url, 160)}
                      alt={svc.name}
                      fallback={PLACEHOLDERS.service}
                      fit="cover"
                      className="h-full w-full"
                      imgClassName="group-hover:scale-105"
                    />
                  ) : (
                    <meta.Icon size={28} style={{ color: meta.text, opacity: 0.75 }} />
                  )}
                </div>
                <span className="mt-1 text-[11px] font-medium text-secondary-700 truncate group-hover:text-primary-700">
                  {svc.name}
                </span>
              </Link>
            );
          })}
        </QuadCard>
      )}
    </section>
  );
};

export default BentoQuadGrid;
