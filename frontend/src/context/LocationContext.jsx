import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';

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
};

// Default search radius: the furthest any shop delivers.
export const DEFAULT_RADIUS_KM = 25;
export const RADIUS_OPTIONS_KM = [5, 10, 25, 50, 100, 200];

const readStoredRadius = () => {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEYS.radius));
    if (value >= 1 && value <= 200) return value;
  } catch {
    // Storage blocked — fall back to the default.
  }
  return DEFAULT_RADIUS_KM;
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const fetchAddressFromCoords = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&accept-language=en&lat=${lat}&lon=${lng}`
    );
    const data = await response.json();
    return data.display_name || null;
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return null;
  }
};

// Reverse geocoding split into address-form fields, so "Detect" / a map pin can
// fill street, area, city, state and pincode instead of showing raw lat/lng.
export const fetchAddressDetails = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`
    );
    const data = await response.json();
    const a = data.address || {};
    const street = [a.house_number, a.road || a.pedestrian || a.footway]
      .filter(Boolean)
      .join(' ') || a.building || a.amenity || '';
    const pincode = String(a.postcode || '').replace(/\s/g, '');
    return {
      street,
      area: a.suburb || a.neighbourhood || a.quarter || a.residential || a.city_district || '',
      city: a.city || a.town || a.village || a.municipality || a.county || a.state_district || '',
      state: a.state || '',
      pincode: /^[0-9]{6}$/.test(pincode) ? pincode : '',
      address: data.display_name || null,
    };
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return null;
  }
};

// Forward geocoding for the manual location search box.
export const searchAddress = async (query, signal) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&addressdetails=0&limit=6&countrycodes=in&accept-language=en&q=${encodeURIComponent(query)}`,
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
const readStoredLocation = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && typeof saved === 'object' && saved.lat != null && saved.lng != null) {
      return saved;
    }
  } catch {
    // Malformed JSON — fall through and clear it.
  }
  localStorage.removeItem(key);
  return null;
};

const writeStoredLocation = (key, value) => {
  if (value) localStorage.setItem(key, JSON.stringify(value));
  else localStorage.removeItem(key);
};

// Older builds kept a single `userLocation`; move it into the matching slot once.
const migrateLegacyLocation = () => {
  const legacy = readStoredLocation(STORAGE_KEYS.legacy);
  if (!legacy) return;
  const key = legacy.isManual ? STORAGE_KEYS.manual : STORAGE_KEYS.auto;
  if (!localStorage.getItem(key)) writeStoredLocation(key, legacy);
  if (legacy.isManual && !localStorage.getItem(STORAGE_KEYS.mode)) {
    localStorage.setItem(STORAGE_KEYS.mode, 'manual');
  }
  localStorage.removeItem(STORAGE_KEYS.legacy);
};

export const LocationProvider = ({ children }) => {
  const [autoLocation, setAutoLocation] = useState(() => {
    migrateLegacyLocation();
    return readStoredLocation(STORAGE_KEYS.auto);
  });
  const [manualLocation, setManualLocationState] = useState(() => readStoredLocation(STORAGE_KEYS.manual));
  const [mode, setMode] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.mode) === 'manual' ? 'manual' : 'auto'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  // One search radius for the whole app (header, home, /shops, /products, /services).
  const [radius, setRadiusState] = useState(readStoredRadius);

  // The location the rest of the app uses: the typed address when the visitor
  // picked one, otherwise the GPS fix (or the other one if the preferred is missing).
  const location =
    mode === 'manual' ? manualLocation || autoLocation : autoLocation || manualLocation;

  useEffect(() => writeStoredLocation(STORAGE_KEYS.auto, autoLocation), [autoLocation]);
  useEffect(() => writeStoredLocation(STORAGE_KEYS.manual, manualLocation), [manualLocation]);
  useEffect(() => localStorage.setItem(STORAGE_KEYS.mode, mode), [mode]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.radius, String(radius));
    } catch {
      // Not persisted this session; the in-memory value still applies.
    }
  }, [radius]);

  const setRadius = (value) => {
    const next = Number(value);
    if (next >= 1 && next <= 200) setRadiusState(next);
  };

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
      (error) => {
        if (!silent) {
          setLoading(false);
          setPermissionDenied(true);
          let message;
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
        .query({ name: 'geolocation' })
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

  const setManualLocation = (lat, lng, address) => {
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
  const selectSavedLocation = (which) => {
    if (which === 'manual' && manualLocation) setMode('manual');
    if (which === 'auto' && autoLocation) setMode('auto');
  };

  const clearLocation = () => {
    setAutoLocation(null);
    setManualLocationState(null);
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
    selectSavedLocation,
    clearLocation,
    radius,
    setRadius,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};
