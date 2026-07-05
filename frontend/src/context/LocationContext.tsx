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
  loading: boolean;
  error: string | null;
  permissionDenied: boolean;
  getCurrentLocation: (showToast?: boolean) => void;
  setManualLocation: (lat: number, lng: number, address: string) => void;
  clearLocation: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

export const LocationProvider = ({ children }: { children: ReactNode }) => {
  const [location, setLocation] = useState<UserLocation | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('userLocation');
      return saved ? JSON.parse(saved) : null;
    }
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (location && typeof window !== 'undefined') {
      localStorage.setItem('userLocation', JSON.stringify(location));
    }
  }, [location]);

  const getCurrentLocation = (showToast = true) => {
    setLoading(true);
    setError(null);

    if (typeof window === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation: UserLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: Date.now(),
        };
        setLocation(newLocation);
        setPermissionDenied(false);
        setLoading(false);
        if (showToast) {
          toast.success('Location detected successfully', { id: 'location-detected' });
        }
      },
      (err) => {
        setLoading(false);
        setPermissionDenied(true);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError('Please allow location access to find nearby shops');
            break;
          case err.POSITION_UNAVAILABLE:
            setError('Location information is unavailable');
            break;
          case err.TIMEOUT:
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

  useEffect(() => {
    const autoDetectLocation = async () => {
      if (typeof window === 'undefined' || !navigator.geolocation) return;

      try {
        if (navigator.permissions && navigator.permissions.query) {
          const result = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          
          if (result.state === 'granted') {
            getCurrentLocation(false);
          } else if (result.state === 'prompt') {
            getCurrentLocation(true);
          }
          
          result.onchange = () => {
            if (result.state === 'granted') {
              getCurrentLocation(false);
            }
          };
        } else {
          const saved = localStorage.getItem('userLocation');
          if (!saved) {
            getCurrentLocation(true);
          }
        }
      } catch (err) {
        console.error('Error querying location permission:', err);
        const saved = localStorage.getItem('userLocation');
        if (!saved) {
          getCurrentLocation(true);
        }
      }
    };

    autoDetectLocation();
  }, []);

  const setManualLocation = (lat: number, lng: number, address: string) => {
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
    if (typeof window !== 'undefined') {
      localStorage.removeItem('userLocation');
    }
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

