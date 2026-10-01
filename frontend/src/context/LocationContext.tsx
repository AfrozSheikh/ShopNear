'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import toast from 'react-hot-toast';

export interface UserLocation {
  lat: number;
  lng: number;
  timestamp: number;
  address?: string;
  isManual?: boolean;
}

interface LocationContextType {
  location: UserLocation | null;
  autoLocation: UserLocation | null;
  manualLocation: UserLocation | null;
  locationMode: 'manual' | 'auto';
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
  getCurrentLocation: (silent?: boolean) => void;
  setManualLocation: (lat: number, lng: number, address: string) => void;
  selectSavedLocation: (which: 'manual' | 'auto') => void;
  clearLocation: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

// The provider also renders during Next.js server rendering, where there is no
// localStorage or navigator; every storage helper below is a no-op there.
const isBrowser = () => typeof window !== 'undefined';

// How long a cached fix is trusted before we silently ask the browser for a fresh one.
const STALE_LOCATION_MS = 15 * 60 * 1000;

// The GPS fix and the address the visitor typed are kept under separate keys so
// neither overwrites the other; `locationMode` records which one is active.
const STORAGE_KEYS = {
  auto: 'autoLocation',
  manual: 'manualLocation',
  mode: 'locationMode',
  legacy: 'userLocation',
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const fetchAddressFromCoords = async (lat: number, lng: number): Promise<string | null> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );
    const data = await response.json();
    return data.display_name || null;
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return null;
  }
};

// Forward geocoding for the manual location search box.
export const searchAddress = async (query: string, signal?: AbortSignal) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&limit=6&q=${encodeURIComponent(query)}`,
    { signal }
  );
  const data = await response.json();
  return (Array.isArray(data) ? data : []).map((place) => ({
    id: place.place_id,
    lat: parseFloat(place.lat),
    lng: parseFloat(place.lon),
    address: place.display_name,
  }));
};

// Only trust a saved value shaped like { lat, lng }; anything else is discarded
// instead of crashing.
const readStoredLocation = (key: string): UserLocation | null => {
  if (!isBrowser()) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(key) as string);
    if (saved && typeof saved === 'object' && saved.lat != null && saved.lng != null) {
      return saved;
    }
  } catch {
    // Malformed JSON — fall through and clear it.
  }
  localStorage.removeItem(key);
  return null;
};

const writeStoredLocation = (key: string, value: UserLocation | null) => {
  if (!isBrowser()) return;
  if (value) localStorage.setItem(key, JSON.stringify(value));
  else localStorage.removeItem(key);
};

// Older builds kept a single `userLocation`; move it into the matching slot once.
const migrateLegacyLocation = () => {
  if (!isBrowser()) return;
  const legacy = readStoredLocation(STORAGE_KEYS.legacy);
  if (!legacy) return;
  const key = legacy.isManual ? STORAGE_KEYS.manual : STORAGE_KEYS.auto;
  if (!localStorage.getItem(key)) writeStoredLocation(key, legacy);
  if (legacy.isManual && !localStorage.getItem(STORAGE_KEYS.mode)) {
    localStorage.setItem(STORAGE_KEYS.mode, 'manual');
  }
  localStorage.removeItem(STORAGE_KEYS.legacy);
};

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  const [autoLocation, setAutoLocation] = useState<UserLocation | null>(() => {
    migrateLegacyLocation();
    return readStoredLocation(STORAGE_KEYS.auto);
  });
  const [manualLocation, setManualLocationState] = useState<UserLocation | null>(() => readStoredLocation(STORAGE_KEYS.manual));
  const [mode, setMode] = useState<'manual' | 'auto'>(() =>
    isBrowser() && localStorage.getItem(STORAGE_KEYS.mode) === 'manual' ? 'manual' : 'auto'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // The location the rest of the app uses: the typed address when the visitor
  // picked one, otherwise the GPS fix (or the other one if the preferred is missing).
  const location =
    mode === 'manual' ? manualLocation || autoLocation : autoLocation || manualLocation;

  useEffect(() => writeStoredLocation(STORAGE_KEYS.auto, autoLocation), [autoLocation]);
  useEffect(() => writeStoredLocation(STORAGE_KEYS.manual, manualLocation), [manualLocation]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.mode, mode), [mode]);

  // Resolve a human-readable address for the GPS fix, so the header label
  // actually changes instead of showing raw lat/lng forever.
  useEffect(() => {
    if (autoLocation?.lat && autoLocation?.lng && !autoLocation.address) {
      let cancelled = false;
      fetchAddressFromCoords(autoLocation.lat, autoLocation.lng).then((address) => {
        if (!cancelled && address) {
          setAutoLocation((prev) =>
            prev && prev.lat === autoLocation.lat && prev.lng === autoLocation.lng
              ? { ...prev, address }
              : prev
          );
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [autoLocation?.lat, autoLocation?.lng]);

  // `silent` refreshes only update the stored GPS fix; an explicit request also
  // makes it the active location, replacing a manually entered one.
  const getCurrentLocation = (silent = false) => {
    if (!isBrowser()) return;

    if (!silent) {
      setLoading(true);
      setError(null);
    }

    if (!navigator.geolocation) {
      if (!silent) {
        setError('Geolocation is not supported by your browser');
        setLoading(false);
        toast.error('Geolocation is not supported by your browser');
      }
      return;
    }

    if (!window.isSecureContext) {
      if (!silent) {
        setError('Location requires a secure (HTTPS) connection');
        setLoading(false);
        toast.error('Location requires a secure (HTTPS) connection');
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setAutoLocation((prev) => ({
          lat,
          lng,
          // Keep the resolved address if the device hasn't really moved.
          address: prev && prev.lat === lat && prev.lng === lng ? prev.address : undefined,
          timestamp: Date.now(),
          isManual: false,
        }));
        setPermissionDenied(false);
        if (!silent) {
          setMode('auto');
          setLoading(false);
          toast.success('Location detected successfully');
        }
      },
      (error: GeolocationPositionError) => {
        if (!silent) {
          setLoading(false);
          setPermissionDenied(true);
          let message: string;
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access is blocked — allow it in your browser/site settings and try again';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information is unavailable right now';
              break;
            case error.TIMEOUT:
              message = 'Location request timed out — try again';
              break;
            default:
              message = 'Could not detect your location';
          }
          setError(message);
          toast.error(message);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Auto-refresh on app load: fetch quietly if we have no cached fix, or the
  // cached one is stale — otherwise the home screen keeps using an old GPS fix
  // indefinitely, which reads as "location never updates". A manually chosen
  // location stays active; only the stored GPS fix is refreshed.
  //
  // A permission prompt must not appear before the visitor has done anything
  // (browsers and Lighthouse treat that as hostile). If permission is already
  // granted the refresh is silent and happens right away; otherwise it waits for
  // the visitor's first tap or key press.
  useEffect(() => {
    const isStale = !autoLocation?.timestamp || Date.now() - autoLocation.timestamp > STALE_LOCATION_MS;
    if (!isStale || !navigator.geolocation) return undefined;

    let cancelled = false;
    const events = ['pointerdown', 'keydown'];
    const onFirstInteraction = () => {
      events.forEach((type) => window.removeEventListener(type, onFirstInteraction));
      if (!cancelled) getCurrentLocation(true);
    };
    const waitForInteraction = () => {
      events.forEach((type) => window.addEventListener(type, onFirstInteraction, { once: true, passive: true }));
    };

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (cancelled || status.state === 'denied') return;
          if (status.state === 'granted') getCurrentLocation(true);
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

  const setManualLocation = (lat: number, lng: number, address: string) => {
    setManualLocationState({
      lat,
      lng,
      address,
      timestamp: Date.now(),
      isManual: true,
    });
    setMode('manual');
    toast.success('Location updated');
  };

  // Switch between the stored GPS fix and the stored manual address without re-fetching.
  const selectSavedLocation = (which: 'manual' | 'auto') => {
    if (which === 'manual' && manualLocation) setMode('manual');
    if (which === 'auto' && autoLocation) setMode('auto');
  };

  const clearLocation = () => {
    setAutoLocation(null);
    setManualLocationState(null);
    setMode('auto');
    toast.success('Location cleared');
  };

  const value: LocationContextType = {
    location,
    autoLocation,
    manualLocation,
    locationMode: location?.isManual ? ('manual' as const) : ('auto' as const),
    loading,
    error,
    permissionDenied,
    getCurrentLocation,
    setManualLocation,
    selectSavedLocation,
    clearLocation,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};
