import React, { createContext, useState, useContext, useEffect } from 'react';
import toast from 'react-hot-toast';

const LocationContext = createContext();

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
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

  const getCurrentLocation = () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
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
        setLoading(false);
        toast.success('Location detected successfully');
      },
      (error) => {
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
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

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