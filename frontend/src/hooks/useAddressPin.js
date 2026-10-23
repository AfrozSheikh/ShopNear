import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getPrecisePosition, reverseGeocode, GOOD_ACCURACY_M, formatAccuracy } from '../utils/geo';

const ADDRESS_FIELDS = ['street', 'city', 'state', 'pincode'];

/**
 * The exact spot of a shop/service, kept with its readable address instead of
 * raw lat/lng. `detect()` uses the device GPS (refined for a few seconds);
 * `applyPlace()` takes a result from LocationPickerModal's `onSelect` (map pin
 * or search). Either way the address fields are filled through
 * `fillField(name, value)` (e.g. react-hook-form's
 * `(name, value) => setValue(`address.${name}`, value)`).
 *
 * `pin.accuracy` is set for GPS fixes; `pin.approximate` is true when it is
 * too coarse to trust without checking it on the map.
 */
export function useAddressPin({ initialPin = null, fillField } = {}) {
  const [pin, setPin] = useState(initialPin);
  const [detecting, setDetecting] = useState(false);
  const fillRef = useRef(fillField);

  useEffect(() => {
    fillRef.current = fillField;
  }, [fillField]);

  const applyPlace = ({ lat, lng, address, details, accuracy = null }) => {
    setPin({
      lat,
      lng,
      address: address || details?.address || 'Pinned location',
      accuracy,
      approximate: Boolean(accuracy && accuracy > GOOD_ACCURACY_M),
    });
    if (!details || !fillRef.current) return;
    ADDRESS_FIELDS.forEach((name) => {
      if (details[name]) fillRef.current(name, details[name]);
    });
  };

  const detect = async () => {
    setDetecting(true);
    try {
      const fix = await getPrecisePosition({ targetAccuracy: 15, maxWait: 15000 });
      const details = await reverseGeocode(fix.lat, fix.lng).catch(() => null);
      applyPlace({ lat: fix.lat, lng: fix.lng, address: details?.address, details, accuracy: fix.accuracy });
      if (fix.accuracy && fix.accuracy > GOOD_ACCURACY_M) {
        toast(
          `Location is approximate (${formatAccuracy(fix.accuracy)}). Use "Adjust on map" to put the pin on the exact spot.`,
          { icon: '📍', duration: 6000 }
        );
      } else {
        toast.success(details ? 'Location detected — address filled in' : 'Location detected');
      }
    } catch (error) {
      toast.error(error.message || 'Could not detect your location — pick it on the map instead', { duration: 6000 });
    } finally {
      setDetecting(false);
    }
  };

  return { pin, setPin, detecting, detect, applyPlace };
}

export default useAddressPin;
