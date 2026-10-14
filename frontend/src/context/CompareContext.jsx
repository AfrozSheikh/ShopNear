import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { COMPARISON_LIMIT, COMPARISON_TYPES } from '../config/comparison';

/**
 * Items picked for comparison, one list per type (products, services, shops)
 * so unlike things are never mixed. Kept in this browser only (localStorage)
 * and holds nothing but ids, names and a thumbnail — no personal data.
 */
const STORAGE_KEY = 'buyntra-compare';
const EMPTY = Object.fromEntries(Object.keys(COMPARISON_TYPES).map((t) => [t, []]));

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return EMPTY;
    return Object.fromEntries(
      Object.keys(COMPARISON_TYPES).map((t) => [
        t,
        (Array.isArray(saved[t]) ? saved[t] : [])
          .filter((i) => i && /^[a-f\d]{24}$/i.test(i.id) && typeof i.name === 'string')
          .slice(0, COMPARISON_LIMIT)
          .map((i) => ({ id: i.id, name: i.name.slice(0, 120), image: typeof i.image === 'string' ? i.image : null })),
      ])
    );
  } catch {
    return EMPTY;
  }
};

const CompareContext = createContext(null);

export const CompareProvider = ({ children }) => {
  const [selected, setSelected] = useState(load);
  // The type whose list the tray shows: the one last added to.
  const [activeType, setActiveType] = useState(() => Object.keys(COMPARISON_TYPES).find((t) => load()[t].length) || 'products');

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(selected)); } catch { /* storage unavailable: keep in memory */ }
  }, [selected]);

  const isSelected = useCallback((type, id) => selected[type]?.some((i) => i.id === id), [selected]);

  const add = useCallback((type, item) => {
    setActiveType(type);
    if (selected[type].some((i) => i.id === item.id)) return;
    // Checked here, not inside the state updater, so the message shows once.
    if (selected[type].length >= COMPARISON_LIMIT) {
      toast.error(`You can compare up to ${COMPARISON_LIMIT} ${COMPARISON_TYPES[type].label.toLowerCase()}. Remove one first.`);
      return;
    }
    setSelected((prev) => (
      prev[type].some((i) => i.id === item.id) || prev[type].length >= COMPARISON_LIMIT
        ? prev
        : { ...prev, [type]: [...prev[type], { id: item.id, name: item.name, image: item.image || null }] }
    ));
  }, [selected]);

  const remove = useCallback((type, id) => {
    setSelected((prev) => ({ ...prev, [type]: prev[type].filter((i) => i.id !== id) }));
  }, []);

  const clear = useCallback((type) => setSelected((prev) => ({ ...prev, [type]: [] })), []);

  const toggle = useCallback((type, item) => {
    if (isSelected(type, item.id)) remove(type, item.id);
    else add(type, item);
  }, [isSelected, add, remove]);

  const value = useMemo(
    () => ({ selected, activeType, setActiveType, isSelected, add, remove, clear, toggle }),
    [selected, activeType, isSelected, add, remove, clear, toggle]
  );
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
};

export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
};
