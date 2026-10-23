import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPinIcon, ViewfinderCircleIcon, MagnifyingGlassIcon, XMarkIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { useLocation } from '../../context/LocationContext';
import {
  getPrecisePosition,
  reverseGeocode,
  searchPlaces,
  GOOD_ACCURACY_M,
  formatAccuracy,
  isPreciseLocation,
} from '../../utils/geo';
import { Spinner } from '../ui/Loader';

// Leaflet is only downloaded when a picker is actually opened.
const MapPinPicker = lazy(() => import('./MapPinPicker'));
// Same value as MapPinPicker's PRECISE_ZOOM (kept here so the map stays lazy).
const PRECISE_ZOOM = 16;

const MIN_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 350;
const PIN_GEOCODE_DEBOUNCE_MS = 500;

// Split a stored one-line address into the card's title / subtitle.
const detailsFromAddress = (address) => {
  if (!address) return null;
  const [title, ...rest] = address.split(',');
  return { title: title.trim(), subtitle: rest.join(',').trim(), address };
};

/**
 * "Set Location" popup: search a place (suggestions biased to where the customer
 * is), move the map under the centre pin, or use the device GPS (refined for a
 * few seconds and shown with its accuracy circle).
 *
 * Without `onSelect` the result becomes the app-wide location. With `onSelect`
 * the place is handed back as `{ lat, lng, address, details, accuracy, source }`
 * (details = street/area/city/state/pincode) — e.g. a delivery or shop pin. In
 * that mode an imprecise pin (an area, a coarse GPS fix, a far-out zoom) gets
 * one "move the pin to the exact spot" warning before it is accepted.
 */
const LocationPickerModal = ({ open, onClose, onSelect, initialPlace, title = 'Set Location' }) => {
  const { location, setManualLocation, applyDetectedLocation } = useLocation();
  const needsExactPin = Boolean(onSelect);
  const startPlace = onSelect ? initialPlace : location;

  // Where the centre pin sits, and what is known about how exact it is.
  const [pin, setPin] = useState(null);
  const [pinInfo, setPinInfo] = useState({ source: null, accuracy: null, approximate: false });
  const [details, setDetails] = useState(null);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [mapZoom, setMapZoom] = useState(null);
  const [fix, setFix] = useState(null);
  const [detecting, setDetecting] = useState(false);

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null); // { tone: 'warn' | 'error', text }
  const warnedRef = useRef(false);

  const pinRequestRef = useRef(0);
  const pinTimerRef = useRef(null);
  const detectCtrlRef = useRef(null);
  const inputRef = useRef(null);
  // Callers pass inline handlers; read the latest one without re-running the
  // open/reset effect on every parent render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const stopDetecting = () => {
    detectCtrlRef.current?.abort();
    detectCtrlRef.current = null;
    setDetecting(false);
  };

  // Start from the current place so it can be tweaked or re-set. Runs only when
  // the picker opens: a parent re-render (e.g. the silent GPS refresh on first
  // tap) must not throw away the pin the customer just placed.
  useEffect(() => {
    if (!open) return undefined;
    const around = startPlace || location;
    const hasPoint = around?.lat != null && around?.lng != null;
    setPin(hasPoint ? { lat: around.lat, lng: around.lng } : null);
    setPinInfo({
      source: hasPoint ? around.source || (around.isManual ? 'search' : 'gps') : null,
      accuracy: around?.accuracy || null,
      // Starting from the browsing location (not this address's own pin): it
      // may be a whole area, so an exact pin gets confirmed first.
      approximate: needsExactPin && hasPoint && !startPlace && !isPreciseLocation(around),
    });
    setDetails(startPlace?.address ? detailsFromAddress(startPlace.address) : null);
    setFix(around?.source === 'gps' && around.accuracy ? { lat: around.lat, lng: around.lng, accuracy: around.accuracy } : null);
    setMapZoom(null);
    setResolvingPin(false);
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setNotice(null);
    warnedRef.current = false;
    if (hasPoint && !startPlace?.address) resolvePin({ lat: around.lat, lng: around.lng }, 0);
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(pinTimerRef.current);
      pinRequestRef.current += 1;
      detectCtrlRef.current?.abort();
      detectCtrlRef.current = null;
      setDetecting(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Resolve the address under the pin (debounced; only the latest request wins).
  const resolvePin = useCallback((point, delay = PIN_GEOCODE_DEBOUNCE_MS) => {
    setResolvingPin(true);
    clearTimeout(pinTimerRef.current);
    const request = ++pinRequestRef.current;
    pinTimerRef.current = setTimeout(async () => {
      const resolved = await reverseGeocode(point.lat, point.lng).catch(() => null);
      if (request !== pinRequestRef.current) return;
      setDetails(resolved || { title: 'Pinned location', subtitle: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`, address: 'Pinned location' });
      setResolvingPin(false);
    }, delay);
  }, []);

  // The customer moved the map under the pin (or tapped a spot).
  const handlePinMove = useCallback((point, zoom) => {
    // Moving the map by hand overrides a GPS detection still in progress.
    detectCtrlRef.current?.abort();
    detectCtrlRef.current = null;
    setDetecting(false);
    setPin(point);
    if (zoom != null) setMapZoom(zoom);
    setPinInfo({ source: 'pin', accuracy: null, approximate: false });
    setShowSuggestions(false);
    setNotice(null);
    warnedRef.current = false;
    resolvePin(point);
  }, [resolvePin]);

  // Debounced suggestions, biased to the pin / current location; aborts the
  // previous request when the query changes.
  const near = pin || (location?.lat != null ? { lat: location.lat, lng: location.lng } : null);
  const nearKey = near ? `${near.lat.toFixed(2)},${near.lng.toFixed(2)}` : '';
  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || (trimmed.length < MIN_QUERY_LENGTH && !/^[0-9]{6}$/.test(trimmed))) {
      setSuggestions([]);
      setSearching(false);
      return undefined;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchPlaces(trimmed, { signal: controller.signal, near });
        setSuggestions(results);
        setActiveIndex(-1);
        setSearching(false);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setSuggestions([]);
          setSearching(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, showSuggestions, nearKey]);

  if (!open) return null;

  const handleChange = (e) => {
    setQuery(e.target.value);
    setShowSuggestions(true);
    setNotice(null);
  };

  const handlePick = (place) => {
    pinRequestRef.current += 1;
    clearTimeout(pinTimerRef.current);
    stopDetecting();
    setResolvingPin(false);
    // An area (city, locality, pincode) is shown zoomed out so the customer can
    // find their street; an exact address goes straight to building level.
    setPin({ lat: place.lat, lng: place.lng, zoom: place.approximate ? 15 : 18 });
    setMapZoom(place.approximate ? 15 : 18);
    setPinInfo({ source: 'search', accuracy: null, approximate: place.approximate });
    setDetails(place.details || detailsFromAddress(place.address));
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    warnedRef.current = false;
    setNotice(
      place.approximate
        ? { tone: 'warn', text: `Showing ${place.title}. Move the map so the pin sits on your exact building.` }
        : null
    );
    inputRef.current?.blur();
  };

  // Hand the place back / make it the app location, then close.
  const commit = async (point, info, placeDetails) => {
    if (onSelect) {
      let resolved = placeDetails;
      if (!resolved?.city && !resolved?.pincode) {
        setSubmitting(true);
        resolved = (await reverseGeocode(point.lat, point.lng).catch(() => null)) || placeDetails;
        setSubmitting(false);
      }
      onSelect({
        lat: point.lat,
        lng: point.lng,
        address: resolved?.address || 'Pinned location',
        details: resolved?.city || resolved?.pincode ? resolved : null,
        accuracy: info.accuracy || null,
        source: info.source,
      });
    } else if (info.source === 'gps') {
      await applyDetectedLocation({ lat: point.lat, lng: point.lng, accuracy: info.accuracy }, placeDetails || undefined);
    } else {
      setManualLocation(point.lat, point.lng, placeDetails?.address || 'Pinned location', {
        source: info.source === 'pin' ? 'pin' : 'search',
      });
    }
    onClose();
  };

  // GPS: watch for a few seconds, moving the pin as the fix improves. A fix
  // within GOOD_ACCURACY_M is used straight away (`autoConfirm`); a coarser one
  // stays on the map so the customer can drag it to the right spot.
  const handleDetect = async (autoConfirm = true) => {
    stopDetecting();
    const controller = new AbortController();
    detectCtrlRef.current = controller;
    setDetecting(true);
    setNotice(null);
    setShowSuggestions(false);
    try {
      const best = await getPrecisePosition({
        targetAccuracy: 20,
        maxWait: 12000,
        signal: controller.signal,
        onProgress: (f) => {
          if (controller.signal.aborted) return;
          setFix(f);
          setPin({ lat: f.lat, lng: f.lng, zoom: f.accuracy && f.accuracy > 300 ? 16 : 18 });
          setPinInfo({ source: 'gps', accuracy: f.accuracy, approximate: false });
        },
      });
      if (controller.signal.aborted) return;
      setFix(best);
      setPin({ lat: best.lat, lng: best.lng, zoom: best.accuracy && best.accuracy > 300 ? 16 : 18 });
      const info = { source: 'gps', accuracy: best.accuracy, approximate: false };
      setPinInfo(info);
      setResolvingPin(true);
      pinRequestRef.current += 1;
      const resolved = await reverseGeocode(best.lat, best.lng).catch(() => null);
      if (controller.signal.aborted) return;
      setDetails(resolved || { title: 'Current location', subtitle: formatAccuracy(best.accuracy), address: 'Current location' });
      setResolvingPin(false);
      setDetecting(false);
      detectCtrlRef.current = null;
      warnedRef.current = false;
      if (autoConfirm && best.accuracy && best.accuracy <= GOOD_ACCURACY_M) {
        await commit(best, info, resolved);
        return;
      }
      setNotice({
        tone: 'warn',
        text: `Your device located you only approximately (${formatAccuracy(best.accuracy)}). Move the map so the pin sits on your exact spot, then confirm.`,
      });
    } catch (err) {
      if (controller.signal.aborted || err.code === 'aborted') return;
      setDetecting(false);
      setResolvingPin(false);
      detectCtrlRef.current = null;
      setNotice({ tone: 'error', text: err.message || 'Could not detect your location — search for it instead.' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // React bubbles submit through the portal to the page's own form (checkout,
    // create shop…); without this, "Confirm" would also submit that form.
    e.stopPropagation();

    // Enter while typing a search: take the highlighted / first match.
    const trimmed = query.trim();
    if (trimmed && showSuggestions) {
      let place = suggestions[activeIndex] || suggestions[0];
      if (!place) {
        setSubmitting(true);
        try {
          [place] = await searchPlaces(trimmed, { near });
        } catch {
          place = null;
        } finally {
          setSubmitting(false);
        }
      }
      if (!place) {
        setNotice({ tone: 'error', text: 'Location not found — try a nearby area, landmark or pincode.' });
        return;
      }
      handlePick(place);
      // Browsing "shops near me" only needs the area; an exact pin is confirmed on the map.
      if (!needsExactPin) await commit(place, { source: 'search', approximate: place.approximate }, place.details);
      return;
    }

    if (!pin) {
      setNotice({ tone: 'error', text: 'Search for your area, use your current location, or move the map to your spot.' });
      return;
    }
    if (resolvingPin || detecting) return;

    if (needsExactPin && !warnedRef.current) {
      const tooFar = pinInfo.source === 'pin' && mapZoom != null && mapZoom < PRECISE_ZOOM;
      const coarseGps = pinInfo.source === 'gps' && pinInfo.accuracy > GOOD_ACCURACY_M;
      if (pinInfo.approximate || tooFar || coarseGps) {
        warnedRef.current = true;
        setNotice({
          tone: 'warn',
          text: tooFar
            ? 'Zoom in and place the pin on the exact building. Tap Confirm again to use this spot anyway.'
            : 'This pin may not be on the exact spot. Move the map to fine-tune it, or tap Confirm again to use it.',
        });
        return;
      }
    }
    await commit(pin, pinInfo, details);
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  };

  const listOpen = showSuggestions && query.trim().length > 0 && (suggestions.length > 0 || searching);
  const busy = submitting || resolvingPin || detecting;

  // Portalled to <body>: callers sit inside their own <form> (nested forms are
  // invalid) and inside animated containers that would break `position: fixed`.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="relative w-full max-w-lg max-h-[100dvh] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white rounded-t-2xl sm:rounded-xl shadow-2xl px-4 sm:px-6 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-between">
          <h2 id="location-picker-title" className="text-xl font-semibold text-primary-700">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 rounded-md p-1.5 text-secondary-500 hover:bg-secondary-100"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-4">
          <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-secondary-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => query.trim() && setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="Search area, street, landmark or pincode"
            aria-label="Search location"
            role="combobox"
            aria-expanded={listOpen}
            aria-controls="location-suggestions"
            aria-autocomplete="list"
            autoComplete="off"
            enterKeyHint="search"
            className="w-full pl-10 pr-10 py-3 rounded-md border-2 border-primary-300 text-secondary-800 text-base placeholder:text-secondary-400 focus:outline-none focus:border-primary-600"
          />
          {searching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2"><Spinner size="xs" /></span>
          )}
          {listOpen && (
            <ul
              id="location-suggestions"
              role="listbox"
              className="absolute left-0 right-0 top-full mt-1 z-[500] max-h-72 overflow-y-auto bg-white border border-secondary-200 rounded-md shadow-lg"
            >
              {suggestions.length === 0 && (
                <li className="px-3 py-2.5 text-sm text-secondary-500">Searching…</li>
              )}
              {suggestions.map((place, index) => (
                <li key={place.id} role="option" aria-selected={index === activeIndex}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handlePick(place)}
                    className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-secondary-50 ${index === activeIndex ? 'bg-secondary-50' : ''}`}
                  >
                    <MapPinIcon className="h-4 w-4 mt-0.5 shrink-0 text-secondary-400" />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-secondary-800 truncate">{place.title}</span>
                      {place.subtitle && (
                        <span className="block text-xs text-secondary-500 line-clamp-2">{place.subtitle}</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleDetect(true)}
          disabled={detecting}
          className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-md border border-primary-300 text-primary-700 text-base font-medium hover:bg-primary-50 transition-colors disabled:opacity-60"
        >
          {detecting ? <Spinner size="sm" /> : <ViewfinderCircleIcon className="h-5 w-5" />}
          {detecting
            ? `Finding you…${fix?.accuracy ? ` (${formatAccuracy(fix.accuracy)})` : ''}`
            : 'Use my current location'}
        </button>

        <div className="mt-3">
          <Suspense
            fallback={(
              <div className="flex h-[260px] items-center justify-center rounded-md border border-secondary-200 bg-secondary-50">
                <Spinner size="sm" />
              </div>
            )}
          >
            <MapPinPicker
              position={pin}
              onChange={handlePinMove}
              onZoomChange={setMapZoom}
              fix={fix}
              onLocate={() => handleDetect(false)}
              locating={detecting}
              height={260}
            />
          </Suspense>
        </div>

        {/* What the pin points at — confirm before saving, like delivery apps do. */}
        <div className="mt-3 flex items-start gap-2.5 rounded-md bg-secondary-50 px-3 py-2.5 min-h-[3.25rem]" aria-live="polite">
          <MapPinIcon className="h-5 w-5 mt-0.5 shrink-0 text-primary-600" />
          <div className="min-w-0 flex-1">
            {resolvingPin ? (
              <p className="text-sm text-secondary-500">Finding the address for this pin…</p>
            ) : details ? (
              <>
                <p className="text-sm font-semibold text-secondary-800 truncate">{details.title}</p>
                {details.subtitle && <p className="text-xs text-secondary-500 line-clamp-2">{details.subtitle}</p>}
              </>
            ) : (
              <p className="text-sm text-secondary-500">Move the map to place the pin on your exact spot.</p>
            )}
          </div>
          {pinInfo.source === 'gps' && pinInfo.accuracy ? (
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${pinInfo.accuracy <= GOOD_ACCURACY_M ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}
              title="GPS accuracy"
            >
              {formatAccuracy(pinInfo.accuracy)}
            </span>
          ) : null}
        </div>

        {notice && (
          <p
            role={notice.tone === 'error' ? 'alert' : 'status'}
            className={`mt-2 flex items-start gap-1.5 text-sm ${notice.tone === 'error' ? 'text-red-600' : 'text-amber-700'}`}
          >
            <ExclamationTriangleIcon className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{notice.text}</span>
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="py-3 rounded-md border border-primary-300 text-primary-700 text-base font-medium hover:bg-primary-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="py-3 rounded-md bg-primary-700 text-white text-base font-semibold shadow-md hover:bg-primary-800 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Saving…' : 'Confirm location'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

export default LocationPickerModal;
