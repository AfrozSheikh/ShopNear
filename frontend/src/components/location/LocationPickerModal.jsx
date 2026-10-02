import React, { useEffect, useRef, useState } from 'react';
import { MapPinIcon, ViewfinderCircleIcon } from '@heroicons/react/24/outline';
import { useLocation, searchAddress, fetchAddressFromCoords } from '../../context/LocationContext';
import { Spinner } from '../ui/Loader';

const MIN_QUERY_LENGTH = 3;
const SEARCH_DEBOUNCE_MS = 400;

/**
 * "Set Location" popup: type a place (with suggestions) and press Set, or use
 * the device GPS. Both results are saved separately (see LocationContext).
 *
 * With `onSelect`, the picked place is handed back as `{ lat, lng, address }`
 * instead of becoming the app-wide location (e.g. a checkout delivery pin).
 */
const LocationPickerModal = ({ open, onClose, onSelect, initialPlace, title = 'Set Location' }) => {
  const { manualLocation, loading, getCurrentLocation, setManualLocation } = useLocation();
  const [detecting, setDetecting] = useState(false);
  const startPlace = onSelect ? initialPlace : manualLocation;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  // Start from the last manually entered place so it can be tweaked or re-set.
  useEffect(() => {
    if (!open) return undefined;
    setQuery(startPlace?.address || '');
    setSelected(startPlace ? { ...startPlace } : null);
    setSuggestions([]);
    setShowSuggestions(false);
    setError(null);
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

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
    setQuery(place.address);
    setSelected(place);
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
        const address = await fetchAddressFromCoords(coords.latitude, coords.longitude);
        setDetecting(false);
        onSelect({ lat: coords.latitude, lng: coords.longitude, address: address || 'Current location' });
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
    if (onSelect) onSelect({ lat: place.lat, lng: place.lng, address: place.address });
    else setManualLocation(place.lat, place.lng, place.address);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="relative w-full max-w-md bg-white rounded-xl shadow-2xl px-6 sm:px-8 pt-7 pb-7"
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

        <div className="flex items-center gap-3 my-6" aria-hidden="true">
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
            disabled={submitting}
            className="py-3.5 rounded-md bg-primary-700 text-white text-base font-semibold shadow-md hover:bg-primary-800 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Setting…' : 'Set'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default LocationPickerModal;
