import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogPanel } from '@headlessui/react';
import { useQuery } from '@tanstack/react-query';
import {
  XMarkIcon,
  ChevronRightIcon,
  BuildingStorefrontIcon,
  ScissorsIcon,
  ScaleIcon,
} from '@heroicons/react/24/outline';
import { publicCatalogApi } from '../../api/publicCatalog';
import { HOMEPAGE_CATEGORY_GROUPS } from '../../utils/constants';
import { CATEGORY_GROUP_ICONS, CATEGORY_GROUP_STYLES } from '../../utils/catalogMeta';

/**
 * Flipkart/Blinkit-style two-pane mobile Categories explorer sheet.
 */
const CategoryDrawer = ({ open, onClose }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  const { data: catData } = useQuery({
    queryKey: ['public-catalog-categories'],
    queryFn: () => publicCatalogApi.getCategories(),
    staleTime: 15 * 60 * 1000,
    enabled: open,
  });

  const catalogCategories = catData?.data?.categories || [];
  const useCatalog = catalogCategories.length > 0;
  const activeCat = useCatalog ? catalogCategories[selectedIdx] || catalogCategories[0] : null;
  const activeGroup = !useCatalog ? HOMEPAGE_CATEGORY_GROUPS[selectedIdx] || HOMEPAGE_CATEGORY_GROUPS[0] : null;

  const { data: subData, isLoading: subsLoading } = useQuery({
    queryKey: ['public-catalog-subcategories', activeCat?._id],
    queryFn: () => publicCatalogApi.getSubcategories({ categoryId: activeCat._id }),
    enabled: Boolean(open && activeCat?._id),
    staleTime: 15 * 60 * 1000,
  });

  const subcategories = subData?.data?.subcategories || [];

  return (
    <Dialog open={open} onClose={onClose} className="relative z-[75] md:hidden">
      <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-xs" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end">
        <DialogPanel className="w-full h-[85vh] bg-white rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-secondary-100">
            <h2 className="text-base font-extrabold text-secondary-900">All Categories</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close categories"
              className="p-2 rounded-full text-secondary-500 hover:bg-secondary-100"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Quick links row */}
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-secondary-100 bg-slate-50 overflow-x-auto scrollbar-hide">
            <Link
              to="/shops"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-secondary-200 text-xs font-bold text-secondary-800 shrink-0"
            >
              <BuildingStorefrontIcon className="h-3.5 w-3.5 text-primary-600" />
              All Shops
            </Link>
            <Link
              to="/services"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-secondary-200 text-xs font-bold text-secondary-800 shrink-0"
            >
              <ScissorsIcon className="h-3.5 w-3.5 text-primary-600" />
              Services
            </Link>
            <Link
              to="/compare"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-secondary-200 text-xs font-bold text-secondary-800 shrink-0"
            >
              <ScaleIcon className="h-3.5 w-3.5 text-primary-600" />
              Compare
            </Link>
          </div>

          {/* Two-pane body */}
          <div className="flex-1 flex min-h-0">
            {/* Left pane */}
            <aside className="w-[36%] bg-slate-50 border-r border-secondary-100 overflow-y-auto">
              {(useCatalog ? catalogCategories : HOMEPAGE_CATEGORY_GROUPS).map((item, idx) => {
                const isActive = idx === selectedIdx;
                const label = useCatalog ? item.name : item.label;
                const Icon = !useCatalog ? CATEGORY_GROUP_ICONS[item.value] : null;
                const style = !useCatalog ? (CATEGORY_GROUP_STYLES[item.value] || CATEGORY_GROUP_STYLES.speciality) : null;
                return (
                  <button
                    key={useCatalog ? item._id : item.value}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`relative w-full px-2.5 py-3 text-left flex flex-col items-center gap-1.5 border-b border-secondary-100/80 transition-colors ${
                      isActive ? 'bg-white text-primary-700' : 'text-secondary-600'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary-600" />
                    )}
                    {Icon ? (
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: style.iconBg, color: style.iconColor }}
                      >
                        <Icon size={16} />
                      </span>
                    ) : (
                      <span className="w-9 h-9 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center text-xs font-extrabold">
                        {label.charAt(0)}
                      </span>
                    )}
                    <span className="text-[11px] font-bold leading-tight text-center line-clamp-2">
                      {label}
                    </span>
                  </button>
                );
              })}
            </aside>

            {/* Right pane */}
            <div className="flex-1 overflow-y-auto p-4">
              {useCatalog && activeCat ? (
                <>
                  <Link
                    to={`/products?categoryId=${activeCat._id}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-3 rounded-xl bg-primary-50 text-primary-800 font-bold text-sm mb-4"
                  >
                    <span>Shop all {activeCat.name}</span>
                    <ChevronRightIcon className="h-4 w-4" />
                  </Link>
                  {subsLoading ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="skeleton h-16 rounded-xl" />
                      ))}
                    </div>
                  ) : subcategories.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      {subcategories.map((sub) => (
                        <Link
                          key={sub._id}
                          to={`/products?categoryId=${activeCat._id}&subcategoryId=${sub._id}`}
                          onClick={onClose}
                          className="p-3 rounded-xl border border-secondary-100 bg-white hover:border-primary-200 text-xs font-bold text-secondary-800 flex items-center justify-between gap-1"
                        >
                          <span className="line-clamp-2">{sub.name}</span>
                          <ChevronRightIcon className="h-3.5 w-3.5 text-secondary-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-secondary-500">Tap above to browse all products in {activeCat.name}.</p>
                  )}
                </>
              ) : activeGroup ? (
                <>
                  <Link
                    to={`/search?categoryGroup=${activeGroup.value}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-3 rounded-xl bg-primary-50 text-primary-800 font-bold text-sm mb-3"
                  >
                    <span>Explore {activeGroup.label}</span>
                    <ChevronRightIcon className="h-4 w-4" />
                  </Link>
                  <p className="text-xs text-secondary-500 mb-4 leading-relaxed">
                    {activeGroup.description}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {activeGroup.categories.map((cat) => (
                      <Link
                        key={cat}
                        to={`/search?category=${cat}`}
                        onClick={onClose}
                        className="p-3 rounded-xl border border-secondary-100 bg-white hover:border-primary-200 text-xs font-bold text-secondary-800 capitalize flex items-center justify-between gap-1"
                      >
                        <span className="line-clamp-2">{cat.replace(/_/g, ' ')}</span>
                        <ChevronRightIcon className="h-3.5 w-3.5 text-secondary-400 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default CategoryDrawer;
