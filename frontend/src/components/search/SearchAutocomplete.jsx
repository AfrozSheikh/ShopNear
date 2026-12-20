import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation as useRouterLocation } from 'react-router-dom';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  ArrowLeftIcon,
  MicrophoneIcon,
} from '@heroicons/react/24/outline';
import { searchApi } from '../../api/search';
import { useLocation } from '../../context/LocationContext';
import { useDebounce } from '../../hooks/useDebounce';

const RECENT_KEY = 'buyntra:recent-searches';
const MAX_RECENT = 6;
const FALLBACK_COORDS = { lat: 22.9734, lng: 78.6569 };

const SCOPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'products', label: 'Products' },
  { value: 'shops', label: 'Shops' },
];

const readRecent = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(raw) ? raw.filter((v) => typeof v === 'string' && v.trim()) : [];
  } catch {
    return [];
  }
};

const saveRecent = (query) => {
  const clean = query.trim();
  if (!clean) return;
  try {
    const next = [clean, ...readRecent().filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
};

const removeRecent = (query) => {
  try {
    const next = readRecent().filter((q) => q !== query);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
};

const highlightMatch = (text, query) => {
  if (!query || !text) return text;
  const idx = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <strong className="font-bold text-secondary-900">{text.slice(idx, idx + query.trim().length)}</strong>
      {text.slice(idx + query.trim().length)}
    </>
  );
};

/**
 * Shared predictive search bar with live suggestions, recent queries, popular
 * searches, optional desktop category scope, keyboard navigation, and optional
 * fullscreen mobile overlay.
 */
const SearchAutocomplete = ({
  variant = 'desktop', // 'desktop' | 'mobile-overlay'
  onClose = null,
  autoFocus = false,
  className = '',
}) => {
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const { location, radius } = useLocation();
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const initialQuery = routerLocation.pathname === '/search'
    ? new URLSearchParams(routerLocation.search).get('q') || ''
    : '';

  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState('all');
  const [open, setOpen] = useState(variant === 'mobile-overlay');
  const [suggestions, setSuggestions] = useState([]);
  const [popular, setPopular] = useState([]);
  const [recent, setRecent] = useState(readRecent);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [listening, setListening] = useState(false);

  const debouncedQuery = useDebounce(query, 240);
  const popularLoadedRef = useRef(false);

  // Sync search input with URL when navigating around
  useEffect(() => {
    if (routerLocation.pathname === '/search') {
      const q = new URLSearchParams(routerLocation.search).get('q') || '';
      setQuery(q);
    }
  }, [routerLocation.pathname, routerLocation.search]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  // Close dropdown on outside click (desktop)
  useEffect(() => {
    if (variant !== 'desktop') return;
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [variant]);

  // Lazy-load popular searches once when opened
  useEffect(() => {
    if (!open || popularLoadedRef.current) return;
    popularLoadedRef.current = true;
    searchApi.getPopularSearches(8)
      .then((res) => {
        const list = res?.data?.popular || res?.data?.searches || [];
        setPopular(
          list
            .map((entry) => (typeof entry === 'string' ? entry : entry?.query || entry?.term || entry?.text || ''))
            .filter(Boolean)
        );
      })
      .catch(() => {});
  }, [open]);

  // Fetch live suggestions
  useEffect(() => {
    if (!open) return;
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const coords = location ? { lat: location.lat, lng: location.lng, radius } : { ...FALLBACK_COORDS, radius: 5000 };
    searchApi.getSuggestions({ q: trimmed, ...coords, limit: 8 })
      .then((res) => {
        if (!cancelled) {
          setSuggestions(res?.data?.suggestions || []);
          setActiveIndex(-1);
        }
      })
      .catch(() => {
        if (!cancelled) setSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [debouncedQuery, open, location, radius]);

  const executeSearch = useCallback((term, targetScope = scope) => {
    const clean = (term ?? query).trim();
    if (clean) {
      saveRecent(clean);
      setRecent(readRecent());
    }
    const params = new URLSearchParams();
    if (clean) params.set('q', clean);
    if (targetScope && targetScope !== 'all') params.set('tab', targetScope);
    setOpen(false);
    onClose?.();
    navigate(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  }, [query, scope, navigate, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setQuery(transcript);
          executeSearch(transcript);
        }
      };
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const supportsVoice = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  // Flat list of selectable items for keyboard arrows
  const showSuggestions = query.trim().length >= 2;
  const selectableItems = showSuggestions
    ? suggestions.map((s) => ({ kind: 'suggestion', text: s.text, type: s.type }))
    : [
        ...recent.map((text) => ({ kind: 'recent', text })),
        ...popular.map((text) => ({ kind: 'popular', text })),
      ];

  const handleKeyDown = (e) => {
    if (!open && e.key !== 'Escape') setOpen(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (selectableItems.length ? (prev + 1) % selectableItems.length : -1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (selectableItems.length ? (prev - 1 + selectableItems.length) % selectableItems.length : -1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && selectableItems[activeIndex]) {
      e.preventDefault();
      const item = selectableItems[activeIndex];
      setQuery(item.text);
      executeSearch(item.text, item.type === 'shop' ? 'shops' : item.type === 'product' ? 'products' : scope);
    } else if (e.key === 'Escape') {
      setOpen(false);
      onClose?.();
      inputRef.current?.blur();
    }
  };

  const renderPanelContent = () => {
    if (showSuggestions) {
      if (loading && suggestions.length === 0) {
        return (
          <div className="p-4 space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-8 w-full rounded-lg" />
            ))}
          </div>
        );
      }
      if (suggestions.length === 0) {
        return (
          <button
            type="button"
            onClick={() => executeSearch(query)}
            className="w-full px-4 py-3.5 text-left text-sm text-secondary-600 hover:bg-secondary-50 flex items-center gap-3"
          >
            <MagnifyingGlassIcon className="h-4 w-4 text-primary-600 shrink-0" />
            <span>
              Search for <strong className="text-secondary-900">"{query.trim()}"</strong>
            </span>
          </button>
        );
      }
      return (
        <ul role="listbox" className="py-1.5 divide-y divide-secondary-50">
          {suggestions.map((s, idx) => {
            const isShop = s.type === 'shop';
            const isActive = idx === activeIndex;
            return (
              <li key={`${s.type}-${s.text}-${idx}`} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery(s.text);
                    executeSearch(s.text, isShop ? 'shops' : s.type === 'product' ? 'products' : scope);
                  }}
                  className={`w-full px-4 py-2.5 text-left flex items-center gap-3 transition-colors ${
                    isActive ? 'bg-primary-50' : 'hover:bg-secondary-50'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isShop ? 'bg-primary-50 text-primary-600' : 'bg-secondary-100 text-secondary-600'
                    }`}
                  >
                    {isShop ? (
                      <BuildingStorefrontIcon className="h-4 w-4" />
                    ) : (
                      <ShoppingBagIcon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="flex-1 min-w-0 truncate text-sm text-secondary-700">
                    {highlightMatch(s.text, query)}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-secondary-400 shrink-0">
                    {isShop ? 'Shop' : 'Product'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      );
    }

    // Empty query: show Recent + Popular searches
    return (
      <div className="py-2">
        {recent.length > 0 && (
          <div className="px-4 py-1.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-secondary-500 flex items-center gap-1.5">
                <ClockIcon className="h-3.5 w-3.5" /> Recent searches
              </span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  try { localStorage.removeItem(RECENT_KEY); } catch {}
                  setRecent([]);
                }}
                className="text-[11px] font-semibold text-primary-600 hover:text-primary-700"
              >
                Clear
              </button>
            </div>
            <ul className="space-y-0.5">
              {recent.map((term, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={term} className="flex items-center gap-1">
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => { setQuery(term); executeSearch(term); }}
                      className={`flex-1 flex items-center gap-2.5 px-2 py-2 rounded-lg text-sm text-secondary-700 text-left ${
                        isActive ? 'bg-primary-50' : 'hover:bg-secondary-50'
                      }`}
                    >
                      <ClockIcon className="h-4 w-4 text-secondary-400 shrink-0" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${term}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setRecent(removeRecent(term))}
                      className="p-1.5 text-secondary-400 hover:text-secondary-700 rounded-lg hover:bg-secondary-100"
                    >
                      <XMarkIcon className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {popular.length > 0 && (
          <div className={`px-4 py-2 ${recent.length > 0 ? 'border-t border-secondary-100 mt-1' : ''}`}>
            <span className="text-[11px] font-bold uppercase tracking-wider text-secondary-500 flex items-center gap-1.5 mb-2">
              <ArrowTrendingUpIcon className="h-3.5 w-3.5 text-primary-600" /> Trending searches
            </span>
            <div className="flex flex-wrap gap-1.5">
              {popular.map((term) => (
                <button
                  key={term}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { setQuery(term); executeSearch(term); }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-secondary-100 hover:bg-primary-50 hover:text-primary-700 text-xs font-semibold text-secondary-700 transition-colors"
                >
                  <MagnifyingGlassIcon className="h-3 w-3 opacity-60" />
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {recent.length === 0 && popular.length === 0 && (
          <div className="px-4 py-4">
            <p className="text-xs text-secondary-500 mb-2 font-medium">Try searching for</p>
            <div className="flex flex-wrap gap-1.5">
              {['Groceries', 'Fresh Milk', 'Phone Charger', 'Bakery', 'Salon'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { setQuery(sample); executeSearch(sample); }}
                  className="px-3 py-1.5 rounded-full bg-secondary-100 hover:bg-primary-50 hover:text-primary-700 text-xs font-semibold text-secondary-700 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (variant === 'mobile-overlay') {
    return (
      <div className="fixed inset-0 z-[80] bg-white flex flex-col">
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-secondary-200 bg-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-2 -ml-1 rounded-full text-secondary-700 hover:bg-secondary-100"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <form onSubmit={handleSubmit} className="flex-1 flex items-center bg-secondary-100 rounded-xl px-3 py-1.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary-500/30 border border-transparent focus-within:border-primary-400">
            <MagnifyingGlassIcon className="h-4.5 w-4.5 text-secondary-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search products, shops, services..."
              className="flex-1 min-w-0 bg-transparent px-2 py-1 text-sm text-secondary-900 placeholder:text-secondary-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                aria-label="Clear search"
                className="p-1 text-secondary-400"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
            {supportsVoice && !query && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice search"
                className={`p-1 rounded-full ${listening ? 'text-primary-600 animate-pulse' : 'text-secondary-500'}`}
              >
                <MicrophoneIcon className="h-4.5 w-4.5" />
              </button>
            )}
          </form>
        </div>

        {/* Scope chips */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-secondary-100 bg-secondary-50/70">
          {SCOPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setScope(opt.value)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                scope === opt.value
                  ? 'bg-secondary-900 text-white border-secondary-900'
                  : 'bg-white text-secondary-600 border-secondary-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto bg-white">
          {renderPanelContent()}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={handleSubmit}
        role="search"
        className={`flex items-stretch rounded-xl border-2 bg-secondary-50 transition-all duration-200 overflow-hidden ${
          open
            ? 'border-primary-500 bg-white ring-4 ring-primary-500/10 shadow-sm'
            : 'border-secondary-200 hover:border-secondary-300'
        }`}
      >
        <label className="sr-only" htmlFor="desktop-search-scope">Search scope</label>
        <select
          id="desktop-search-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="hidden xl:block bg-secondary-100 border-r border-secondary-200 px-3 text-xs font-bold text-secondary-700 hover:bg-secondary-200/70 focus:outline-none cursor-pointer"
        >
          {SCOPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <div className="relative flex-1 flex items-center min-w-0">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search products, brands, local shops..."
            className="w-full h-11 bg-transparent pl-4 pr-16 text-sm text-secondary-900 placeholder:text-secondary-500 focus:outline-none"
          />
          <div className="absolute right-2 flex items-center gap-0.5">
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                aria-label="Clear search"
                className="p-1.5 rounded-lg text-secondary-400 hover:text-secondary-700 hover:bg-secondary-100"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
            {supportsVoice && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice search"
                title="Voice search"
                className={`p-1.5 rounded-lg transition-colors ${
                  listening
                    ? 'text-primary-600 bg-primary-50 animate-pulse'
                    : 'text-secondary-400 hover:text-primary-600 hover:bg-secondary-100'
                }`}
              >
                <MicrophoneIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <button
          type="submit"
          aria-label="Search"
          className="px-4 bg-primary-600 hover:bg-primary-700 text-white flex items-center justify-center transition-colors shrink-0"
        >
          <MagnifyingGlassIcon className="h-5 w-5" />
        </button>
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-secondary-200 shadow-2xl shadow-secondary-900/15 overflow-hidden z-[60] max-h-[70vh] overflow-y-auto">
          {renderPanelContent()}
        </div>
      )}
    </div>
  );
};

export default SearchAutocomplete;
