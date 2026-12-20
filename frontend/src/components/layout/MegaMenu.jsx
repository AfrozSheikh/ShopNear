import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bars3Icon,
  ChevronRightIcon,
  SparklesIcon,
  ScissorsIcon,
  BuildingStorefrontIcon,
  ScaleIcon,
  TagIcon,
} from '@heroicons/react/24/outline';
import { publicCatalogApi } from '../../api/publicCatalog';
import { HOMEPAGE_CATEGORY_GROUPS } from '../../utils/constants';
import { CATEGORY_GROUP_ICONS, CATEGORY_GROUP_STYLES } from '../../utils/catalogMeta';

/**
 * 44px sticky desktop category rail with hover-intent Mega Menu powered by
 * publicCatalogApi v2 (gracefully falling back to HOMEPAGE_CATEGORY_GROUPS).
 */
const MegaMenu = () => {
  const routerLocation = useRouterLocation();
  const [activeCat, setActiveCat] = useState(null); // catalog category object or 'all'
  const openTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const railRef = useRef(null);

  const { data: catData } = useQuery({
    queryKey: ['public-catalog-categories'],
    queryFn: () => publicCatalogApi.getCategories(),
    staleTime: 15 * 60 * 1000,
  });

  const catalogCategories = catData?.data?.categories || [];
  const hasCatalog = catalogCategories.length > 0;
  const activeCatId = activeCat && activeCat !== 'all' ? activeCat._id : null;

  const { data: subData, isLoading: subsLoading } = useQuery({
    queryKey: ['public-catalog-subcategories', activeCatId],
    queryFn: () => publicCatalogApi.getSubcategories({ categoryId: activeCatId }),
    enabled: Boolean(activeCatId && hasCatalog),
    staleTime: 15 * 60 * 1000,
  });

  const subcategories = subData?.data?.subcategories || [];

  useEffect(() => {
    setActiveCat(null);
  }, [routerLocation.pathname, routerLocation.search]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveCat(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const scheduleOpen = (cat) => {
    clearTimeout(closeTimerRef.current);
    clearTimeout(openTimerRef.current);
    openTimerRef.current = setTimeout(() => setActiveCat(cat), 160);
  };

  const scheduleClose = () => {
    clearTimeout(openTimerRef.current);
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setActiveCat(null), 180);
  };

  const topRailItems = hasCatalog
    ? catalogCategories.slice(0, 7)
    : HOMEPAGE_CATEGORY_GROUPS.slice(0, 6);

  return (
    <div
      ref={railRef}
      className="relative bg-slate-50 border-b border-secondary-200"
      onMouseLeave={scheduleClose}
    >
      <div className="container-custom">
        <div className="flex items-center gap-1 h-11 overflow-x-auto scrollbar-hide">
          {/* All Categories Trigger */}
          <button
            type="button"
            onClick={() => setActiveCat((prev) => (prev === 'all' ? null : 'all'))}
            onMouseEnter={() => scheduleOpen('all')}
            aria-expanded={activeCat === 'all'}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold shrink-0 transition-colors ${
              activeCat === 'all'
                ? 'bg-secondary-900 text-white'
                : 'text-secondary-800 hover:bg-secondary-200/70'
            }`}
          >
            <Bars3Icon className="h-4 w-4" />
            <span>All Categories</span>
          </button>

          <span className="h-4 w-px bg-secondary-200 mx-1 shrink-0" aria-hidden="true" />

          {/* Top Categories */}
          {topRailItems.map((item) => {
            const key = hasCatalog ? item._id : item.value;
            const label = hasCatalog ? item.name : item.label;
            const to = hasCatalog
              ? `/products?categoryId=${item._id}`
              : `/search?categoryGroup=${item.value}`;
            const isOpen = activeCat && activeCat !== 'all' && (hasCatalog ? activeCat._id === item._id : activeCat.value === item.value);

            return (
              <Link
                key={key}
                to={to}
                onMouseEnter={() => hasCatalog && scheduleOpen(item)}
                className={`inline-flex items-center h-8 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isOpen
                    ? 'text-primary-700 bg-primary-50'
                    : 'text-secondary-700 hover:text-primary-700 hover:bg-white'
                }`}
              >
                {label}
              </Link>
            );
          })}

          <div className="flex-1 min-w-4" />

          {/* Quick Discovery Links */}
          <div className="hidden lg:flex items-center gap-1 shrink-0">
            <Link
              to="/products?sortBy=createdAt&sortOrder=-1"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <TagIcon className="h-3.5 w-3.5" />
              Deals
            </Link>
            <Link
              to="/shops"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-secondary-700 hover:text-primary-700 hover:bg-white transition-colors whitespace-nowrap"
            >
              <BuildingStorefrontIcon className="h-3.5 w-3.5" />
              Shops
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-primary-700 hover:bg-primary-50 transition-colors whitespace-nowrap"
            >
              <ScissorsIcon className="h-3.5 w-3.5" />
              Services
            </Link>
            <Link
              to="/compare"
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-secondary-700 hover:text-primary-700 hover:bg-white transition-colors whitespace-nowrap"
            >
              <ScaleIcon className="h-3.5 w-3.5" />
              Compare
            </Link>
          </div>
        </div>
      </div>

      {/* Hover Mega-Menu Panel */}
      {activeCat && (
        <div
          onMouseEnter={() => clearTimeout(closeTimerRef.current)}
          onMouseLeave={scheduleClose}
          className="absolute inset-x-0 top-full bg-white border-b border-secondary-200 shadow-2xl shadow-secondary-900/10 z-50"
        >
          <div className="container-custom py-6">
            {activeCat === 'all' ? (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-9">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-secondary-500">
                      Shop by Department
                    </h3>
                    <Link
                      to="/products"
                      className="text-xs font-bold text-primary-600 hover:text-primary-700 inline-flex items-center gap-0.5"
                    >
                      Browse all products <ChevronRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {HOMEPAGE_CATEGORY_GROUPS.map((group) => {
                      const Icon = CATEGORY_GROUP_ICONS[group.value];
                      const style = CATEGORY_GROUP_STYLES[group.value] || CATEGORY_GROUP_STYLES.speciality;
                      return (
                        <Link
                          key={group.value}
                          to={`/search?categoryGroup=${group.value}`}
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-secondary-100 hover:border-primary-200 hover:bg-primary-50/40 transition-all group"
                        >
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                            style={{ backgroundColor: style.iconBg, color: style.iconColor }}
                          >
                            {Icon && <Icon size={18} />}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-bold text-secondary-900 group-hover:text-primary-700 truncate">
                              {group.label}
                            </span>
                            <span className="block text-[11px] text-secondary-500 truncate">
                              {group.description}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Right Highlight Panel */}
                <div className="col-span-3 rounded-2xl bg-gradient-to-br from-secondary-900 to-secondary-800 p-5 text-white flex flex-col justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-500/20 text-primary-300 text-[10px] font-bold uppercase tracking-wider">
                      <SparklesIcon className="h-3 w-3" /> Hyperlocal
                    </span>
                    <h4 className="mt-3 text-base font-extrabold leading-snug">
                      Live stock from shops near you
                    </h4>
                    <p className="mt-1.5 text-xs text-secondary-300 leading-relaxed">
                      Order for fast local delivery or reserve for free in-store pickup.
                    </p>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      to="/shops"
                      className="w-full py-2 px-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-xs font-bold text-center transition-colors"
                    >
                      Explore Nearby Shops
                    </Link>
                    <Link
                      to="/services"
                      className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-center transition-colors"
                    >
                      Book Local Services
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-8">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-extrabold text-secondary-900">
                      {activeCat.name}
                    </h3>
                    <Link
                      to={`/products?categoryId=${activeCat._id}`}
                      className="text-xs font-bold text-primary-600 hover:text-primary-700 inline-flex items-center gap-0.5"
                    >
                      View all in {activeCat.name} <ChevronRightIcon className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                  {subsLoading ? (
                    <div className="grid grid-cols-3 gap-2.5">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="skeleton h-9 rounded-lg" />
                      ))}
                    </div>
                  ) : subcategories.length > 0 ? (
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                      {subcategories.map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/products?categoryId=${activeCat._id}&subcategoryId=${sub._id}`}
                          className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-secondary-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                        >
                          <span className="truncate">{sub.name}</span>
                          <ChevronRightIcon className="h-3.5 w-3.5 opacity-40 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-secondary-500">
                      Explore all items listed under {activeCat.name}.
                    </p>
                  )}
                </div>

                <div className="col-span-4 border-l border-secondary-100 pl-6">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-secondary-500 mb-3">
                    Quick Filters
                  </h4>
                  <div className="space-y-1.5">
                    <Link
                      to={`/search?categoryId=${activeCat._id}&inStock=true`}
                      className="block px-3 py-2 rounded-lg text-sm font-semibold text-secondary-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      In stock nearby
                    </Link>
                    <Link
                      to={`/search?categoryId=${activeCat._id}&maxPrice=499`}
                      className="block px-3 py-2 rounded-lg text-sm font-semibold text-secondary-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                    >
                      Under ₹499
                    </Link>
                    <Link
                      to={`/search?categoryId=${activeCat._id}&sortBy=price_asc`}
                      className="block px-3 py-2 rounded-lg text-sm font-semibold text-secondary-700 hover:bg-primary-50 hover:text-primary-700 transition-colors"
                    >
                      Lowest price first
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MegaMenu;
