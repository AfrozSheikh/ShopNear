import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { fetchAddressDetails } from '../context/LocationContext';

const ADDRESS_FIELDS = ['street', 'city', 'state', 'pincode'];

/**
 * The exact spot of a shop/service, kept with its readable address instead of
 * raw lat/lng. `detect()` uses the device GPS; `applyPlace()` takes a result from
 * LocationPickerModal's `onSelect` (map pin or search). Either way the address
 * fields are filled through `fillField(name, value)` (e.g. react-hook-form's
 * `(name, value) => setValue(`address.${name}`, value)`).
 */
export function useAddressPin({ initialPin = null, fillField } = {}) {
  const [pin, setPin] = useState(initialPin);
  const [detecting, setDetecting] = useState(false);
  const fillRef = useRef(fillField);

  useEffect(() => {
    fillRef.current = fillField;
  }, [fillField]);

  const applyPlace = ({ lat, lng, address, details }) => {
    setPin({ lat, lng, address: address || details?.address || 'Pinned location' });
    if (!details || !fillRef.current) return;
    ADDRESS_FIELDS.forEach((name) => {
      if (details[name]) fillRef.current(name, details[name]);
    });
  };

  const detect = () => {
    if (!navigator.geolocation) {
      toast.error('Location is not supported on this device');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const details = await fetchAddressDetails(coords.latitude, coords.longitude);
        setDetecting(false);
        applyPlace({ lat: coords.latitude, lng: coords.longitude, address: details?.address, details });
        toast.success(details ? 'Location detected — address filled in' : 'Location detected');
      },
      (error) => {
        setDetecting(false);
        toast.error(
          error.code === error.PERMISSION_DENIED
            ? 'Location access is blocked — allow it in your browser settings'
            : 'Could not detect your location — pick it on the map instead'
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  return { pin, setPin, detecting, detect, applyPlace };
}

export default useAddressPin;
