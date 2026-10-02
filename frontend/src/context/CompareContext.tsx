'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  COMPARISON_LIMIT,
  COMPARISON_MIN_ITEMS,
  COMPARISON_STORAGE_KEY,
  COMPARISON_TYPES,
} from '../config/comparison';
import { buildComparePath } from '../utils/comparison';

/**
 * The items a visitor has picked to compare. One entity type at a time (a
 * product cannot be compared with a shop), at most COMPARISON_LIMIT items.
 * Kept in localStorage like the cart, so picks survive page changes.
 */

export type CompareType = keyof typeof COMPARISON_TYPES;

export type CompareItem = {
  key: string; // catalog product id, service id or shop id
  name: string;
  image?: string | null;
};

type CompareState = { type: CompareType | null; items: CompareItem[] };

type CompareContextValue = CompareState & {
  count: number;
  canCompare: boolean;
  comparePath: string | null;
  isSelected: (type: CompareType, key: string) => boolean;
  toggle: (type: CompareType, item: CompareItem) => void;
  remove: (key: string) => void;
  clear: () => void;
  replaceWith: (type: CompareType, items: CompareItem[]) => void;
};

const EMPTY: CompareState = { type: null, items: [] };

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

const readStored = (): CompareState => {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const parsed = JSON.parse(localStorage.getItem(COMPARISON_STORAGE_KEY) || 'null');
    if (!parsed || !(parsed.type in COMPARISON_TYPES) || !Array.isArray(parsed.items)) return EMPTY;
    const items = parsed.items
      .filter((i: CompareItem) => i && typeof i.key === 'string' && typeof i.name === 'string')
      .slice(0, COMPARISON_LIMIT);
    return items.length ? { type: parsed.type, items } : EMPTY;
  } catch {
    return EMPTY;
  }
};

export const CompareProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<CompareState>(readStored);

  useEffect(() => {
    try {
      if (state.items.length) localStorage.setItem(COMPARISON_STORAGE_KEY, JSON.stringify(state));
      else localStorage.removeItem(COMPARISON_STORAGE_KEY);
    } catch {
      /* storage blocked: picks last for this visit only */
    }
  }, [state]);

  const isSelected = useCallback(
    (type: CompareType, key: string) => state.type === type && state.items.some((i) => i.key === key),
    [state]
  );

  // Decide from the current state, then set it: toasts must not live inside a
  // state updater, which React may run twice.
  const toggle = useCallback((type: CompareType, item: CompareItem) => {
    const prev = state;
    if (prev.type === type && prev.items.some((i) => i.key === item.key)) {
      const items = prev.items.filter((i) => i.key !== item.key);
      setState(items.length ? { type, items } : EMPTY);
      return;
    }
    if (prev.type && prev.type !== type && prev.items.length) {
      toast(`Started a new ${COMPARISON_TYPES[type].singular} comparison`, { icon: '↔️' });
      setState({ type, items: [item] });
      return;
    }
    if (prev.items.length >= COMPARISON_LIMIT) {
      toast.error(`You can compare up to ${COMPARISON_LIMIT} ${COMPARISON_TYPES[type].plural} at a time`);
      return;
    }
    setState({ type, items: [...prev.items, item] });
  }, [state]);

  const remove = useCallback((key: string) => {
    setState((prev) => {
      const items = prev.items.filter((i) => i.key !== key);
      return items.length ? { ...prev, items } : EMPTY;
    });
  }, []);

  const clear = useCallback(() => setState(EMPTY), []);

  const replaceWith = useCallback((type: CompareType, items: CompareItem[]) => {
    const next = items.slice(0, COMPARISON_LIMIT);
    setState(next.length ? { type, items: next } : EMPTY);
  }, []);

  const value = useMemo<CompareContextValue>(() => {
    const canCompare = Boolean(state.type) && state.items.length >= COMPARISON_MIN_ITEMS;
    return {
      ...state,
      count: state.items.length,
      canCompare,
      comparePath: canCompare && state.type ? buildComparePath(state.type, state.items.map((i) => i.key)) : null,
      isSelected,
      toggle,
      remove,
      clear,
      replaceWith,
    };
  }, [state, isSelected, toggle, remove, clear, replaceWith]);

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
};

export const useCompare = () => {
  const context = useContext(CompareContext);
  if (!context) throw new Error('useCompare must be used within a CompareProvider');
  return context;
};
