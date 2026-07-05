import { useState, useEffect } from 'react';
import { useLocation as useLocationContext } from '../context/LocationContext';

export const useLocation = () => {
  const { location, loading, error, getCurrentLocation } = useLocationContext();
  const [address, setAddress] = useState(null);

  useEffect(() => {
    if (location?.lat && location?.lng && !location.address) {
      getAddressFromCoords(location.lat, location.lng).then(setAddress);
    } else if (location?.address) {
      setAddress(location.address);
    }
  }, [location]);

  const getAddressFromCoords = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
      );
      const data = await response.json();
      return data.display_name;
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
      return null;
    }
  };

  return {
    location,
    address,
    loading,
    error,
    getCurrentLocation,
  };
};
