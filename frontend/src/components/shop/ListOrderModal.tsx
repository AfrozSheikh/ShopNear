'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon,
  PlusIcon,
  MinusIcon,
  MagnifyingGlassIcon,
  ShoppingCartIcon,
  ClipboardDocumentListIcon,
  CheckIcon,
  ArrowRightIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { formatCurrency } from '../../utils/helpers';
import SmartImage from '../ui/SmartImage';

const API_BASE = (typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_VITE_API_URL : '')?.replace('/api/v1', '') || 'http://localhost:3000';

const getImgUrl = (url: string | null | undefined) => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
};

const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" fill="#e2e8f0"><rect width="100" height="100"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="12" fill="#94a3b8">IMG</text></svg>'
)}`;

interface ListOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: any[];
  shop: any;
  onConfirm: (selectedItems: Array<{ product: any; quantity: number }>) => void;
}

const ListOrderModal = ({ isOpen, onClose, products, shop, onConfirm }: ListOrderModalProps) => {
  const [search, setSearch] = useState('');
  const [selections, setSelections] = useState<Record<string, number>>({}); // { [productId]: quantity }

  const availableProducts = useMemo(
    () => products.filter(p => p.isInStock !== false && p.isActive !== false),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? availableProducts.filter((p) =>
          (p.name || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
        )
      : availableProducts;
  }, [availableProducts, search]);

  const selectedCount = useMemo(
    () => Object.values(selections).filter(q => q > 0).length,
    [selections]
  );

  const totalAmount = useMemo(() =>
    availableProducts.reduce((sum, p) => sum + (p.price * (selections[p._id] || 0)), 0),
    [availableProducts, selections]
  );

  const totalItems = useMemo(
    () => Object.values(selections).reduce((s, q) => s + q, 0),
    [selections]
  );

  const setQty = useCallback((productId: string, qty: number) => {
    setSelections(prev => {
      if (qty <= 0) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: qty };
    });
  }, []);

  const toggleSelect = useCallback((productId: string) => {
    setSelections(prev => {
      if (prev[productId]) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: 1 };
    });
  }, []);

  const clearAll = () => setSelections({});

  const handleConfirm = () => {
    const selectedItems = availableProducts
      .filter(p => selections[p._id] > 0)
      .map(p => ({ product: p, quantity: selections[p._id] }));

    if (selectedItems.length === 0) return;
    onConfirm(selectedItems);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="bg-white w-full sm:max-w-2xl sm:rounded-3xl rounded-t-3xl flex flex-col max-h-[92vh] overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 pt-6 pb-4 border-b border-secondary-100 flex-shrink-0">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="p-2 bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl text-white">
                      <ClipboardDocumentListIcon className="h-5 w-5" />
                    </span>
                    <h2 className="text-xl font-extrabold text-secondary-900">Create List Order</h2>
                  </div>
                  <p className="text-sm text-secondary-500">
                    Select items from <span className="font-semibold text-secondary-700">{shop?.name}</span>
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-xl hover:bg-secondary-100 transition-colors text-secondary-400 hover:text-secondary-600 flex-shrink-0"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>

              {/* Search */}
              <div className="relative mt-3">
                <MagnifyingGlassIcon className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary-400" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-secondary-200 bg-secondary-50 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition-all"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary-400 hover:text-secondary-600"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Product List */}
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {filtered.length === 0 ? (
                <div className="text-center py-10 sm:py-16 text-secondary-400">
                  <ShoppingCartIcon className="h-12 w-12 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No products found</p>
                  <p className="text-xs mt-1">Try a different search term</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map(product => {
                    const qty = selections[product._id] || 0;
                    const isSelected = qty > 0;
                    return (
                      <motion.div
                        key={product._id}
                        layout
                        className={`relative flex items-center gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all duration-200 ${
                          isSelected
                            ? 'border-primary-400 bg-primary-50/60 shadow-sm shadow-primary-200'
                            : 'border-secondary-100 bg-white hover:border-secondary-200 hover:shadow-sm'
                        }`}
                      >
                        {/* Selection indicator */}
                        <div
                          onClick={() => toggleSelect(product._id)}
                          className={`flex-shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                            isSelected
                              ? 'border-primary-500 bg-primary-500'
                              : 'border-secondary-300 bg-white'
                          }`}
                        >
                          {isSelected && <CheckIcon className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                        </div>

                        {/* Image */}
                        <div
                          onClick={() => toggleSelect(product._id)}
                          className="flex-shrink-0"
                        >
                          <SmartImage
                            src={getImgUrl(product.images?.[0]?.url) || PLACEHOLDER}
                            alt={product.name}
                            fallback={PLACEHOLDER}
                            className="w-14 h-14 rounded-xl border border-secondary-100"
                            backdrop={false}
                          />
                        </div>

                        {/* Details */}
                        <div
                          onClick={() => toggleSelect(product._id)}
                          className="flex-1 min-w-0"
                        >
                          <p className="font-semibold text-secondary-900 text-sm truncate">{product.name}</p>
                          {product.quantity && (
                            <p className="text-xs text-secondary-400">{product.quantity} {product.unit}</p>
                          )}
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-primary-600 font-bold text-sm">{formatCurrency(product.price)}</span>
                            {product.mrp > product.price && (
                              <span className="text-xs text-secondary-400 line-through">{formatCurrency(product.mrp)}</span>
                            )}
                          </div>
                        </div>

                        {/* Quantity stepper — only when selected */}
                        <AnimatePresence>
                          {isSelected && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              className="flex-shrink-0 flex items-center bg-white border border-secondary-200 rounded-xl shadow-sm overflow-hidden"
                              onClick={e => e.stopPropagation()}
                            >
                              <button
                                onClick={() => setQty(product._id, qty - 1)}
                                className="p-2 hover:bg-secondary-50 transition-colors text-secondary-600"
                              >
                                <MinusIcon className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-3 py-1.5 font-bold text-secondary-900 text-sm min-w-[32px] text-center border-x border-secondary-200">
                                {qty}
                              </span>
                              <button
                                onClick={() => setQty(product._id, qty + 1)}
                                className="p-2 hover:bg-secondary-50 transition-colors text-secondary-600"
                              >
                                <PlusIcon className="h-3.5 w-3.5" />
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Per-item total */}
                        {isSelected && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex-shrink-0 text-right min-w-[60px]"
                          >
                            <p className="text-xs text-secondary-400">Total</p>
                            <p className="text-sm font-bold text-secondary-800">
                              {formatCurrency(product.price * qty)}
                            </p>
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer — Order Summary & Actions */}
            <div className="px-6 py-4 border-t border-secondary-100 flex-shrink-0 bg-white">
              {selectedCount > 0 ? (
                <>
                  {/* Mini summary table */}
                  <div className="mb-4 bg-secondary-50 rounded-2xl p-4 border border-secondary-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-secondary-500 uppercase tracking-wider">
                        Your List Summary
                      </span>
                      <button
                        onClick={clearAll}
                        className="flex items-center gap-1 text-xs text-red-500 hover:text-red-600 font-medium"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        Clear All
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {availableProducts
                        .filter(p => selections[p._id] > 0)
                        .map(p => (
                          <div key={p._id} className="flex justify-between text-sm">
                            <span className="text-secondary-600 truncate max-w-[200px]">
                              {p.name}
                              <span className="text-secondary-400 ml-1">×{selections[p._id]}</span>
                            </span>
                            <span className="font-semibold text-secondary-800 flex-shrink-0">
                              {formatCurrency(p.price * selections[p._id])}
                            </span>
                          </div>
                        ))}
                    </div>
                    <div className="border-t border-secondary-200 mt-3 pt-3 flex justify-between items-center">
                      <div>
                        <span className="text-sm font-bold text-secondary-700">
                          {selectedCount} product{selectedCount > 1 ? 's' : ''}
                        </span>
                        <span className="text-xs text-secondary-400 ml-2">({totalItems} units)</span>
                      </div>
                      <span className="text-lg font-extrabold text-primary-600">{formatCurrency(totalAmount)}</span>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleConfirm}
                    className="w-full py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-primary-600 to-primary-600 shadow-lg shadow-primary-500/30 flex items-center justify-center gap-2 text-base"
                  >
                    <CheckCircleIcon className="h-5 w-5" />
                    Add List to Cart
                    <ArrowRightIcon className="h-4 w-4 ml-1" />
                  </motion.button>
                </>
              ) : (
                <div className="text-center py-2">
                  <p className="text-sm text-secondary-400">
                    Select items above to build your list order
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ListOrderModal;

