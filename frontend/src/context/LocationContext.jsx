import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  getPrecisePosition,
  reverseGeocode,
  searchPlaces,
  distanceMeters,
  GOOD_ACCURACY_M,
  formatAccuracy,
} from '../utils/geo';

const LocationContext = createContext();

// How long a cached fix is trusted before we silently ask the browser for a fresh one.
const STALE_LOCATION_MS = 15 * 60 * 1000;

// The GPS fix and the address the visitor typed are kept under separate keys so
// neither overwrites the other; `locationMode` records which one is active.
const STORAGE_KEYS = {
  auto: 'autoLocation',
  manual: 'manualLocation',
  mode: 'locationMode',
  legacy: 'userLocation',
  radius: 'searchRadius',
  // When the GPS fix was last re-checked. Kept apart from the fix itself so a
  // re-check that finds the device has not moved does not change the location
  // object (which would refetch every list keyed on it).
  checkedAt: 'autoLocationCheckedAt',
};

// Default search radius: the furthest any shop delivers.
export const DEFAULT_RADIUS_KM = 25;
export const RADIUS_OPTIONS_KM = [5, 10, 25, 50, 100, 200];

const storage = {
  get: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Storage blocked — the in-memory value still applies this session.
    }
  },
};

const readStoredRadius = () => {
  const value = Number(storage.get(STORAGE_KEYS.radius));
  return value >= 1 && value <= 200 ? value : DEFAULT_RADIUS_KM;
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

// Kept for existing callers; see utils/geo.js for the implementations.
export const fetchAddressFromCoords = async (lat, lng) => (await reverseGeocode(lat, lng))?.address || null;
export const fetchAddressDetails = (lat, lng) => reverseGeocode(lat, lng);
export const searchAddress = (query, signal, near) => searchPlaces(query, { signal, near });

// Only trust a saved value shaped like { lat, lng }; anything else is discarded
// instead of crashing.
const readStoredLocation = (key) => {
  try {
    const saved = JSON.parse(storage.get(key));
    if (saved && typeof saved === 'object' && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) {
      return saved;
    }
  } catch {
    // Malformed JSON — fall through and clear it.
  }
  storage.set(key, null);
  return null;
};

const writeStoredLocation = (key, value) => storage.set(key, value ? JSON.stringify(value) : null);

// Older builds kept a single `userLocation`; move it into the matching slot once.
const migrateLegacyLocation = () => {
  const legacy = readStoredLocation(STORAGE_KEYS.legacy);
  if (!legacy) return;
  const key = legacy.isManual ? STORAGE_KEYS.manual : STORAGE_KEYS.auto;
  if (!storage.get(key)) writeStoredLocation(key, legacy);
  if (legacy.isManual && !storage.get(STORAGE_KEYS.mode)) storage.set(STORAGE_KEYS.mode, 'manual');
  storage.set(STORAGE_KEYS.legacy, null);
};

// A new fix replaces the stored one only when the device really moved, or the
// new fix is clearly more accurate — GPS jitter of a few metres must not
// refetch every shop list or flicker the header address.
const isMeaningfulMove = (prev, fix) => {
  if (!prev) return true;
  const moved = distanceMeters(prev, fix);
  const noise = Math.max(30, Math.min(fix.accuracy || 0, prev.accuracy || Infinity));
  if (moved > noise) return true;
  return Boolean(fix.accuracy && prev.accuracy && fix.accuracy < prev.accuracy / 2);
};

export const LocationProvider = ({ children }) => {
  const [autoLocation, setAutoLocation] = useState(() => {
    migrateLegacyLocation();
    return readStoredLocation(STORAGE_KEYS.auto);
  });
  const [manualLocation, setManualLocationState] = useState(() => readStoredLocation(STORAGE_KEYS.manual));
  const [mode, setMode] = useState(() => (storage.get(STORAGE_KEYS.mode) === 'manual' ? 'manual' : 'auto'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  // One search radius for the whole app (header, home, /shops, /products, /services).
  const [radius, setRadiusState] = useState(readStoredRadius);
  const autoRef = useRef(autoLocation);
  autoRef.current = autoLocation;
  const inFlightRef = useRef(null);

  // The location the rest of the app uses: the typed address when the visitor
  // picked one, otherwise the GPS fix (or the other one if the preferred is missing).
  const location =
    mode === 'manual' ? manualLocation || autoLocation : autoLocation || manualLocation;

  useEffect(() => writeStoredLocation(STORAGE_KEYS.auto, autoLocation), [autoLocation]);
  useEffect(() => writeStoredLocation(STORAGE_KEYS.manual, manualLocation), [manualLocation]);
  useEffect(() => storage.set(STORAGE_KEYS.mode, mode), [mode]);
  useEffect(() => storage.set(STORAGE_KEYS.radius, String(radius)), [radius]);

  const setRadius = (value) => {
    const next = Number(value);
    if (next >= 1 && next <= 200) setRadiusState(next);
  };

  // A fix saved by an older build without an address: resolve it once.
  useEffect(() => {
    if (!autoLocation || autoLocation.address) return undefined;
    let cancelled = false;
    reverseGeocode(autoLocation.lat, autoLocation.lng)
      .then((details) => {
        if (cancelled || !details?.address) return;
        setAutoLocation((prev) =>
          prev && prev.lat === autoLocation.lat && prev.lng === autoLocation.lng
            ? { ...prev, address: details.address }
            : prev
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [autoLocation]);

  /**
   * Store a GPS fix as the device location. The address is resolved before the
   * state changes, so lists keyed on `location` refetch once, not twice.
   * `activate` also makes it the active location (over a typed one).
   */
  const commitGpsFix = async (fix, { activate = true, details } = {}) => {
    storage.set(STORAGE_KEYS.checkedAt, String(Date.now()));
    const prev = autoRef.current;
    let next = prev;
    if (isMeaningfulMove(prev, fix) || !prev?.address) {
      const resolved = details !== undefined ? details : await reverseGeocode(fix.lat, fix.lng).catch(() => null);
      next = {
        lat: fix.lat,
        lng: fix.lng,
        accuracy: fix.accuracy || null,
        address: resolved?.address || prev?.address || null,
        source: 'gps',
        timestamp: Date.now(),
        isManual: false,
      };
      setAutoLocation(next);
    }
    if (activate) setMode('auto');
    return next;
  };

  /**
   * Detect the device location. Explicit requests show progress and errors and
   * make the fix the active location; `{ silent: true }` only refreshes the
   * stored fix. Resolves with the stored fix, or null.
   *
   * Also safe as an `onClick` handler (the event object is not "silent").
   */
  const getCurrentLocation = async (options) => {
    const silent = options === true || options?.silent === true;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      // Share one GPS session between overlapping calls (header + page button).
      inFlightRef.current = inFlightRef.current || getPrecisePosition({
        targetAccuracy: silent ? 50 : 20,
        maxWait: silent ? 8000 : 12000,
      });
      const fix = await inFlightRef.current;
      setPermissionDenied(false);
      const stored = await commitGpsFix(fix, { activate: !silent });
      if (!silent) {
        if (fix.accuracy && fix.accuracy > GOOD_ACCURACY_M * 4) {
          toast(`Location found, but only approximately (${formatAccuracy(fix.accuracy)}). Tap the location bar to fine-tune the pin.`, { icon: '📍', duration: 5000 });
        } else {
          toast.success('Location detected');
        }
      }
      return stored;
    } catch (err) {
      if (err.code === 'denied') setPermissionDenied(true);
      if (!silent && err.code !== 'aborted') {
        setError(err.message);
        toast.error(err.message, { duration: 6000 });
      }
      return null;
    } finally {
      inFlightRef.current = null;
      if (!silent) setLoading(false);
    }
  };

  // Keep `permissionDenied` in sync when the visitor changes the site setting.
  useEffect(() => {
    let status;
    const sync = () => setPermissionDenied(status?.state === 'denied');
    navigator.permissions?.query?.({ name: 'geolocation' })
      .then((result) => {
        status = result;
        sync();
        status.addEventListener?.('change', sync);
      })
      .catch(() => {});
    return () => status?.removeEventListener?.('change', sync);
  }, []);

  // Refresh a stale GPS fix on app load so the home screen does not keep using
  // an old position. If permission is already granted this is silent and runs
  // right away. Otherwise the browser would show its permission prompt, which
  // must not appear before the visitor has done anything — so it waits for the
  // first tap, and only when there is no location at all (a visitor who typed
  // an address is not prompted out of the blue).
  useEffect(() => {
    const checkedAt = Number(storage.get(STORAGE_KEYS.checkedAt)) || autoLocation?.timestamp || 0;
    const isStale = !autoLocation || Date.now() - checkedAt > STALE_LOCATION_MS;
    if (!isStale || !navigator.geolocation) return undefined;

    let cancelled = false;
    const events = ['pointerdown', 'keydown'];
    const onFirstInteraction = () => {
      events.forEach((type) => window.removeEventListener(type, onFirstInteraction));
      if (!cancelled) getCurrentLocation({ silent: true });
    };
    const waitForInteraction = () => {
      if (manualLocation && mode === 'manual') return;
      events.forEach((type) => window.addEventListener(type, onFirstInteraction, { once: true, passive: true }));
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (cancelled || status.state === 'denied') return;
          if (status.state === 'granted') getCurrentLocation({ silent: true });
          else waitForInteraction();
        })
        .catch(waitForInteraction);
    } else {
      waitForInteraction();
    }

    return () => {
      cancelled = true;
      events.forEach((type) => window.removeEventListener(type, onFirstInteraction));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Make a place the active location.
   * `meta.source`: 'pin' (placed on the map) or 'search' (a searched area).
   */
  const setManualLocation = (lat, lng, address, meta = {}) => {
    setManualLocationState({
      lat,
      lng,
      address,
      source: meta.source || 'search',
      accuracy: meta.accuracy || null,
      timestamp: Date.now(),
      isManual: true,
    });
    setMode('manual');
    toast.success('Location updated');
  };

  // A fix the location picker already detected (and the customer confirmed).
  const applyDetectedLocation = async (fix, details) => {
    setPermissionDenied(false);
    await commitGpsFix(fix, { activate: true, details });
    toast.success('Location updated');
  };

  // Switch between the stored GPS fix and the stored manual address without re-fetching.
  const selectSavedLocation = (which) => {
    if (which === 'manual' && manualLocation) setMode('manual');
    if (which === 'auto' && autoLocation) setMode('auto');
  };

  const clearLocation = () => {
    setAutoLocation(null);
    setManualLocationState(null);
    storage.set(STORAGE_KEYS.checkedAt, null);
    setMode('auto');
    toast.success('Location cleared');
  };

  const value = {
    location,
    autoLocation,
    manualLocation,
    locationMode: location?.isManual ? 'manual' : 'auto',
    loading,
    error,
    permissionDenied,
    getCurrentLocation,
    setManualLocation,
    applyDetectedLocation,
    selectSavedLocation,
    clearLocation,
    radius,
    setRadius,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};
