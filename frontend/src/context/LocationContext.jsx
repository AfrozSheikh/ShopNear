import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';

const LocationContext = createContext();

// How long a cached fix is trusted before we silently ask the browser for a fresh one.
const STALE_LOCATION_MS = 15 * 60 * 1000;

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

const fetchAddressFromCoords = async (lat, lng) => {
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

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(() => {
    const saved = localStorage.getItem('userLocation');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (location) {
      localStorage.setItem('userLocation', JSON.stringify(location));
    }
  }, [location]);

  // Resolve a human-readable address whenever we have coords but no address yet,
  // so the header label actually changes instead of showing raw lat/lng forever.
  useEffect(() => {
    if (location?.lat && location?.lng && !location.address) {
      let cancelled = false;
      fetchAddressFromCoords(location.lat, location.lng).then((address) => {
        if (!cancelled && address) {
          setLocation((prev) =>
            prev && prev.lat === location.lat && prev.lng === location.lng
              ? { ...prev, address }
              : prev
          );
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [location?.lat, location?.lng]);

  const getCurrentLocation = (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }

    if (!navigator.geolocation) {
      if (!silent) {
        setError('Geolocation is not supported by your browser');
        setLoading(false);
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: Date.now(),
        };
        setLocation(newLocation);
        setPermissionDenied(false);
        if (!silent) {
          setLoading(false);
          toast.success('Location detected successfully');
        }
      },
      (error) => {
        if (!silent) {
          setLoading(false);
          setPermissionDenied(true);
          switch (error.code) {
            case error.PERMISSION_DENIED:
              setError('Please allow location access to find nearby shops');
              break;
            case error.POSITION_UNAVAILABLE:
              setError('Location information is unavailable');
              break;
            case error.TIMEOUT:
              setError('Location request timed out');
              break;
            default:
              setError('An unknown error occurred');
          }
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
  // indefinitely, which reads as "location never updates".
  useEffect(() => {
    const isStale = !location?.timestamp || Date.now() - location.timestamp > STALE_LOCATION_MS;
    if (isStale && navigator.geolocation) {
      getCurrentLocation(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setManualLocation = (lat, lng, address) => {
    setLocation({
      lat,
      lng,
      address,
      timestamp: Date.now(),
      isManual: true,
    });
    toast.success('Location set manually');
  };

  const clearLocation = () => {
    setLocation(null);
    localStorage.removeItem('userLocation');
    toast.success('Location cleared');
  };

  const value = {
    location,
    loading,
    error,
    permissionDenied,
    getCurrentLocation,
    setManualLocation,
    clearLocation,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
};