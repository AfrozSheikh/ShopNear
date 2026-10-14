import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPinIcon, ViewfinderCircleIcon } from '@heroicons/react/24/outline';
import { useLocation, searchAddress, fetchAddressDetails } from '../../context/LocationContext';
import { Spinner } from '../ui/Loader';

// Leaflet is only downloaded when a picker is actually opened.
const MapPinPicker = lazy(() => import('./MapPinPicker'));

const MIN_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 400;
const PIN_GEOCODE_DEBOUNCE_MS = 600;

/**
 * "Set Location" popup: type a place (with suggestions), drop/drag a pin on the
 * map, or use the device GPS. Both results are saved separately (see LocationContext).
 *
 * With `onSelect`, the picked place is handed back as
 * `{ lat, lng, address, details }` (details = street/area/city/state/pincode)
 * instead of becoming the app-wide location (e.g. a checkout delivery pin).
 */
const LocationPickerModal = ({ open, onClose, onSelect, initialPlace, title = 'Set Location' }) => {
  const { location, manualLocation, loading, getCurrentLocation, setManualLocation } = useLocation();
  const [detecting, setDetecting] = useState(false);
  const startPlace = onSelect ? initialPlace : manualLocation;
  // Where the map pin sits; the address box follows it.
  const [pin, setPin] = useState(null);
  const [resolvingPin, setResolvingPin] = useState(false);
  const pinRequestRef = useRef(0);
  const pinTimerRef = useRef(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  // Callers pass inline handlers; read the latest one without re-running the
  // open/reset effect on every parent render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Start from the last manually entered place so it can be tweaked or re-set.
  // Runs only when the picker opens: a parent re-render (e.g. the silent GPS
  // refresh on first tap) must not throw away the pin the customer just placed.
  useEffect(() => {
    if (!open) return undefined;
    setQuery(startPlace?.address || '');
    setSelected(startPlace ? { ...startPlace } : null);
    const around = startPlace || location;
    setPin(around?.lat != null && around?.lng != null ? { lat: around.lat, lng: around.lng } : null);
    setResolvingPin(false);
    setSuggestions([]);
    setShowSuggestions(false);
    setError(null);
    if (window.matchMedia('(pointer: fine)').matches) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => () => clearTimeout(pinTimerRef.current), []);

  // Pin dragged or the map tapped: keep the exact spot, then show its address.
  const handlePinMove = useCallback((point) => {
    setPin(point);
    setSelected({ lat: point.lat, lng: point.lng, address: '' });
    setShowSuggestions(false);
    setError(null);
    setResolvingPin(true);
    clearTimeout(pinTimerRef.current);
    const request = ++pinRequestRef.current;
    pinTimerRef.current = setTimeout(async () => {
      const details = await fetchAddressDetails(point.lat, point.lng);
      if (request !== pinRequestRef.current) return;
      const address = details?.address || 'Pinned location';
      setQuery(address);
      setSelected({ lat: point.lat, lng: point.lng, address, details });
      setResolvingPin(false);
    }, PIN_GEOCODE_DEBOUNCE_MS);
  }, []);

  // Debounced suggestions; aborts the previous request when the query changes.
  useEffect(() => {
    const trimmed = query.trim();
    if (!showSuggestions || trimmed.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSuggestions(await searchAddress(trimmed, controller.signal));
      } catch (err) {
        if (err.name !== 'AbortError') setSuggestions([]);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, showSuggestions]);

  if (!open) return null;

  const handleChange = (e) => {
    setQuery(e.target.value);
    setSelected(null);
    setShowSuggestions(true);
    setError(null);
  };

  const handlePick = (place) => {
    pinRequestRef.current += 1;
    setResolvingPin(false);
    setQuery(place.address);
    setSelected(place);
    setPin({ lat: place.lat, lng: place.lng });
    setShowSuggestions(false);
    setError(null);
  };

  const handleDetect = () => {
    if (!onSelect) {
      getCurrentLocation();
      onClose();
      return;
    }
    if (!navigator.geolocation) {
      setError('Location is not supported on this device');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const details = await fetchAddressDetails(coords.latitude, coords.longitude);
        setDetecting(false);
        onSelect({
          lat: coords.latitude,
          lng: coords.longitude,
          address: details?.address || 'Current location',
          details,
        });
        onClose();
      },
      () => {
        setDetecting(false);
        setError('Could not detect your location — search for it instead');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Use the picked suggestion, otherwise geocode whatever was typed.
  const handleSet = async (e) => {
    e.preventDefault();
    // React bubbles submit through the portal to the page's own form (checkout,
    // create shop…); without this, "Set" would also submit that form.
    e.stopPropagation();
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter a location');
      return;
    }
    let place = selected;
    if (!place) {
      setSubmitting(true);
      try {
        [place] = await searchAddress(trimmed);
      } catch {
        place = null;
      } finally {
        setSubmitting(false);
      }
    }
    if (!place) {
      setError('Location not found — try a nearby area or city');
      return;
    }
    if (onSelect) {
      let details = place.details;
      if (!details) {
        setSubmitting(true);
        details = await fetchAddressDetails(place.lat, place.lng);
        setSubmitting(false);
      }
      onSelect({ lat: place.lat, lng: place.lng, address: place.address || details?.address || 'Pinned location', details });
    } else {
      setManualLocation(place.lat, place.lng, place.address || 'Pinned location');
    }
    onClose();
  };

  // Portalled to <body>: callers sit inside their own <form> (nested forms are
  // invalid) and inside animated containers that would break `position: fixed`.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="relative w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white rounded-xl shadow-2xl px-5 sm:px-8 pt-6 pb-6"
      >
        <h2 id="location-picker-title" className="text-2xl font-semibold text-primary-700 text-center">
          {title}
        </h2>

        <div className="relative mt-6">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleChange}
            onFocus={() => query.trim().length >= MIN_QUERY_LENGTH && !selected && setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="Enter your area, city or pincode"
            aria-label="Location"
            autoComplete="off"
            className="w-full px-4 py-4 rounded-md border-2 border-primary-300 text-secondary-800 text-base placeholder:text-secondary-400 focus:outline-none focus:border-primary-600"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 top-full mt-1 z-10 max-h-60 overflow-y-auto bg-white border border-secondary-200 rounded-md shadow-lg">
              {suggestions.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handlePick(place)}
                    className="w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-secondary-50"
                  >
                    <MapPinIcon className="h-4 w-4 mt-0.5 shrink-0 text-secondary-400" />
                    <span className="text-sm text-secondary-700 line-clamp-2">{place.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

        <div className="mt-4">
          <Suspense
            fallback={(
              <div className="flex h-[240px] items-center justify-center rounded-md border border-secondary-200 bg-secondary-50">
                <Spinner size="sm" />
              </div>
            )}
          >
            <MapPinPicker position={pin} onChange={handlePinMove} height={240} />
          </Suspense>
          <p className="mt-1.5 text-xs text-secondary-500">
            {resolvingPin
              ? 'Finding the address for this pin…'
              : 'Drag the pin or tap the map to mark the exact spot.'}
          </p>
        </div>

        <div className="flex items-center gap-3 my-5" aria-hidden="true">
          <span className="flex-1 h-px bg-secondary-200" />
          <span className="text-sm text-secondary-400">Or</span>
          <span className="flex-1 h-px bg-secondary-200" />
        </div>

        <button
          type="button"
          onClick={handleDetect}
          disabled={loading || detecting}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-md border border-primary-300 text-primary-700 text-base font-medium hover:bg-primary-50 transition-colors disabled:opacity-60"
        >
          {loading || detecting ? <Spinner size="sm" /> : <ViewfinderCircleIcon className="h-5 w-5" />}
          {loading || detecting ? 'Detecting…' : 'Use Current Location'}
        </button>

        <div className="grid grid-cols-2 gap-5 mt-7">
          <button
            type="button"
            onClick={onClose}
            className="py-3.5 rounded-md border border-primary-300 text-primary-700 text-base font-medium hover:bg-primary-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || resolvingPin}
            className="py-3.5 rounded-md bg-primary-700 text-white text-base font-semibold shadow-md hover:bg-primary-800 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Setting…' : 'Set'}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

export default LocationPickerModal;
