import React, { useState } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDownIcon, XMarkIcon, StarIcon } from '@heroicons/react/24/solid';
import { publicCatalogApi } from '../../api/publicCatalog';
import { BUSINESS_CATEGORIES, HOMEPAGE_CATEGORY_GROUPS } from '../../utils/constants';

const PRICE_PRESETS = [
  { label: 'Under ₹299', min: '', max: '299' },
  { label: '₹299 – ₹999', min: '299', max: '999' },
  { label: '₹1,000 – ₹4,999', min: '1000', max: '4999' },
  { label: '₹5,000+', min: '5000', max: '' },
];

const RADIUS_PILLS = ['2', '5', '10', '25', '50', '200'];
const RATING_OPTIONS = [4, 3];
const DISCOUNT_OPTIONS = [10, 25, 50];

const Section = ({ title, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-secondary-100 last:border-b-0 py-3.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <span className="text-xs font-extrabold uppercase tracking-wider text-secondary-800">
          {title}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 text-secondary-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
};

export const FilterPanelContent = ({
  filters,
  onChange,
  onClear,
  showShopCategory = true,
  showRadius = true,
  showProductFacets = true,
  showQuickToggles = true,
}) => {
  const [showAllShopCats, setShowAllShopCats] = useState(false);

  const { data: catData } = useQuery({
    queryKey: ['public-catalog-categories'],
    queryFn: () => publicCatalogApi.getCategories(),
    staleTime: 15 * 60 * 1000,
    enabled: showProductFacets,
  });

  const { data: subData } = useQuery({
    queryKey: ['public-catalog-subcategories', filters.categoryId],
    queryFn: () => publicCatalogApi.getSubcategories({ categoryId: filters.categoryId }),
    staleTime: 15 * 60 * 1000,
    enabled: Boolean(showProductFacets && filters.categoryId),
  });

  const categories = catData?.data?.categories || [];
  const subcategories = subData?.data?.subcategories || [];
  const visibleShopCats = showAllShopCats ? BUSINESS_CATEGORIES : BUSINESS_CATEGORIES.slice(0, 7);

  const patch = (next) => onChange({ ...filters, ...next });

  return (
    <div className="divide-y divide-secondary-100">
      {/* Distance Radius */}
      {showRadius && (
        <Section title="Distance">
          <div className="flex flex-wrap gap-1.5">
            {RADIUS_PILLS.map((km) => {
              const active = String(filters.radius) === km;
              return (
                <button
                  key={km}
                  type="button"
                  onClick={() => patch({ radius: km })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white text-secondary-700 border-secondary-200 hover:border-primary-300'
                  }`}
                >
                  {km} km
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {/* Availability & Quick Toggles */}
      {showQuickToggles && (
        <Section title="Availability">
          <div className="space-y-2.5">
            {showProductFacets && (
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.inStock === 'true' || filters.inStock === true}
                  onChange={(e) => patch({ inStock: e.target.checked ? 'true' : '' })}
                  className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-secondary-700">In Stock Only</span>
              </label>
            )}
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.deliveryOnly === 'true' || filters.deliveryOnly === true}
                onChange={(e) => patch({ deliveryOnly: e.target.checked ? 'true' : '' })}
                className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-secondary-700">Delivery Available</span>
            </label>
            {showShopCategory && (
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.openNow === 'true' || filters.openNow === true}
                  onChange={(e) => patch({ openNow: e.target.checked ? 'true' : '' })}
                  className="h-4 w-4 rounded border-secondary-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm font-medium text-secondary-700">Open Now</span>
              </label>
            )}
          </div>
        </Section>
      )}

      {/* Price Range */}
      {showProductFacets && (
        <Section title="Price">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {PRICE_PRESETS.map((preset) => {
              const active =
                String(filters.minPrice || '') === preset.min &&
                String(filters.maxPrice || '') === preset.max;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    patch(
                      active
                        ? { minPrice: '', maxPrice: '' }
                        : { minPrice: preset.min, maxPrice: preset.max }
                    )
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                    active
                      ? 'bg-secondary-900 text-white border-secondary-900'
                      : 'bg-secondary-50 text-secondary-700 border-secondary-200 hover:border-secondary-400'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="sr-only">Min price</label>
              <input
                type="number"
                min="0"
                value={filters.minPrice || ''}
                onChange={(e) => patch({ minPrice: e.target.value })}
                placeholder="Min ₹"
                className="w-full px-2.5 py-2 rounded-lg border border-secondary-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400"
              />
            </div>
            <div>
              <label className="sr-only">Max price</label>
              <input
                type="number"
                min="0"
                value={filters.maxPrice || ''}
                onChange={(e) => patch({ maxPrice: e.target.value })}
                placeholder="Max ₹"
                className="w-full px-2.5 py-2 rounded-lg border border-secondary-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400"
              />
            </div>
          </div>
        </Section>
      )}

      {/* Catalog Category */}
      {showProductFacets && categories.length > 0 && (
        <Section title="Product Category">
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => patch({ categoryId: '', subcategoryId: '', masterProductId: '', productVariantId: '' })}
              className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                !filters.categoryId ? 'bg-primary-50 text-primary-700' : 'text-secondary-600 hover:bg-secondary-50'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() =>
                  patch({
                    categoryId: cat._id,
                    subcategoryId: '',
                    masterProductId: '',
                    productVariantId: '',
                  })
                }
                className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filters.categoryId === cat._id
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-secondary-700 hover:bg-secondary-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          {subcategories.length > 0 && (
            <div className="mt-2.5 pt-2.5 border-t border-secondary-100 pl-2 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-secondary-400 mb-1">Subcategory</p>
              {subcategories.map((sub) => (
                <button
                  key={sub._id}
                  type="button"
                  onClick={() =>
                    patch({
                      subcategoryId: filters.subcategoryId === sub._id ? '' : sub._id,
                      masterProductId: '',
                      productVariantId: '',
                    })
                  }
                  className={`w-full text-left px-2 py-1 rounded text-xs transition-colors ${
                    filters.subcategoryId === sub._id
                      ? 'font-bold text-primary-700 bg-primary-50'
                      : 'text-secondary-600 hover:bg-secondary-50'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
        </Section>
      )}

      {/* Shop Category / Department */}
      {showShopCategory && (
        <Section title="Department" defaultOpen={false}>
          <div className="space-y-1">
            {HOMEPAGE_CATEGORY_GROUPS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() =>
                  patch({
                    categoryGroup: filters.categoryGroup === g.value ? '' : g.value,
                    category: '',
                  })
                }
                className={`w-full text-left px-2 py-1.5 rounded-lg text-xs transition-colors ${
                  filters.categoryGroup === g.value
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-secondary-700 hover:bg-secondary-50 font-medium'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-secondary-400 mt-3 mb-1.5">
            Shop Type
          </p>
          <div className="space-y-1">
            {visibleShopCats.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() =>
                  patch({
                    category: filters.category === cat.value ? '' : cat.value,
                    categoryGroup: '',
                  })
                }
                className={`w-full text-left px-2 py-1 rounded-lg text-xs transition-colors ${
                  filters.category === cat.value
                    ? 'bg-primary-50 text-primary-700 font-bold'
                    : 'text-secondary-600 hover:bg-secondary-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowAllShopCats((v) => !v)}
            className="mt-2 px-2 text-[11px] font-bold text-primary-600 hover:underline"
          >
            {showAllShopCats ? 'Show less' : `Show all ${BUSINESS_CATEGORIES.length}`}
          </button>
        </Section>
      )}

      {/* Rating */}
      <Section title="Customer Rating" defaultOpen={false}>
        <div className="space-y-1.5">
          {RATING_OPTIONS.map((r) => {
            const active = String(filters.minRating || '') === String(r);
            return (
              <button
                key={r}
                type="button"
                onClick={() => patch({ minRating: active ? '' : String(r) })}
                className={`w-full flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-transparent hover:bg-secondary-50 text-secondary-700'
                }`}
              >
                <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                  {r} <StarIcon className="h-3.5 w-3.5" />
                </span>
                <span>& above</span>
              </button>
            );
          })}
        </div>
      </Section>

      {/* Discount */}
      {showProductFacets && (
        <Section title="Discount" defaultOpen={false}>
          <div className="space-y-1.5">
            {DISCOUNT_OPTIONS.map((d) => {
              const active = String(filters.minDiscount || '') === String(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => patch({ minDiscount: active ? '' : String(d) })}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-white border-transparent hover:bg-secondary-50 text-secondary-700'
                  }`}
                >
                  {d}% off or more
                </button>
              );
            })}
          </div>
        </Section>
      )}

      {onClear && (
        <div className="pt-3">
          <button
            type="button"
            onClick={onClear}
            className="w-full py-2 rounded-xl border border-secondary-200 text-xs font-bold text-secondary-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Persistent left sidebar on desktop (`lg:block`) + reusable MobileFilterSheet.
 */
export const FacetedFilterSidebar = (props) => (
  <aside
    aria-label="Filters"
    className="hidden lg:block w-64 shrink-0 self-start sticky sticky-below-header-gap bg-white rounded-2xl border border-secondary-200/80 shadow-xs p-4 max-h-[calc(100vh-var(--header-desktop-h)-2rem)] overflow-y-auto"
  >
    <div className="flex items-center justify-between pb-2.5 border-b border-secondary-100">
      <h2 className="text-sm font-extrabold text-secondary-900">Filters</h2>
      {props.onClear && (
        <button
          type="button"
          onClick={props.onClear}
          className="text-[11px] font-bold text-primary-600 hover:underline"
        >
          Clear all
        </button>
      )}
    </div>
    <FilterPanelContent {...props} onClear={null} />
  </aside>
);

export const MobileFilterSheet = ({ open, onClose, resultCount, ...props }) => (
  <Dialog open={open} onClose={onClose} className="relative z-[75] lg:hidden">
    <div className="fixed inset-0 bg-secondary-900/50 backdrop-blur-xs" aria-hidden="true" />
    <div className="fixed inset-0 flex items-end">
      <DialogPanel className="w-full max-h-[88vh] bg-white rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-secondary-100">
          <DialogTitle className="text-base font-extrabold text-secondary-900">Filters</DialogTitle>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="p-2 rounded-full text-secondary-500 hover:bg-secondary-100"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <FilterPanelContent {...props} onClear={null} />
        </div>
        <div className="p-3.5 border-t border-secondary-200 bg-white flex items-center gap-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          {props.onClear && (
            <button
              type="button"
              onClick={props.onClear}
              className="flex-1 py-3 rounded-xl border border-secondary-200 text-sm font-bold text-secondary-700"
            >
              Clear All
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-[1.5] py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold shadow-sm"
          >
            {typeof resultCount === 'number' ? `Show ${resultCount} Results` : 'Apply Filters'}
          </button>
        </div>
      </DialogPanel>
    </div>
  </Dialog>
);

export default FacetedFilterSidebar;
