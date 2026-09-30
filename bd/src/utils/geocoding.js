import axios from 'axios';
import AppError from './AppError.js';
import logger from './logger.js';

export const getCoordinatesFromAddress = async (address) => {
  try {
    // Using OpenStreetMap Nominatim API (free, no API key required)
    const response = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: {
        q: address,
        format: 'json',
        limit: 1,
      },
      headers: {
        'User-Agent': 'Buyntra/1.0 (+https://www.buyntra.in)',
      },
    });

    if (response.data && response.data.length > 0) {
      const { lat, lon } = response.data[0];
      return {
        type: 'Point',
        coordinates: [parseFloat(lon), parseFloat(lat)],
      };
    }

    throw new AppError('Location not found for the given address. Please verify the address details.', 400);
  } catch (error) {
    if (error instanceof AppError) throw error;
    logger.error('Geocoding error:', error);
    throw new AppError(`Failed to get coordinates from address: ${error.message}`, 502);
  }
};

// A `{lat, lng}` pin, or undefined unless it is a real coordinate pair.
export const parseLatLng = (pin) => {
  if (!pin) return undefined;
  const lat = Number(pin.lat);
  const lng = Number(pin.lng);
  const valid = Number.isFinite(lat) && Number.isFinite(lng)
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
  return valid ? { lat, lng } : undefined;
};

export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
};

const deg2rad = (deg) => {
  return deg * (Math.PI / 180);
};

export const getAddressFromCoordinates = async (lat, lon) => {
  try {
    const response = await axios.get(
      `https://nominatim.openstreetmap.org/reverse`,
      {
        params: {
          lat,
          lon,
          format: 'json',
        },
        headers: {
          'User-Agent': 'Buyntra/1.0 (+https://www.buyntra.in)',
        },
      }
    );

    if (response.data) {
      return response.data.display_name;
    }
    
    throw new Error('Address not found');
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    throw new Error('Failed to get address from coordinates');
  }
};