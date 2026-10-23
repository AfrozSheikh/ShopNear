// Device location + geocoding shared by the location picker, the header location
// and the shop / service / address pin forms.
//
// Accuracy techniques used here (the same ones delivery / ride apps rely on):
// - A GPS chip needs a few seconds to warm up; the first fix a browser hands out
//   is usually Wi-Fi / cell based (100 m – 2 km off). `getPrecisePosition` watches
//   the position for a few seconds and keeps the best (smallest `accuracy`) fix,
//   stopping as soon as one is good enough.
// - Every fix carries its accuracy radius so the UI can show it as a circle and
//   ask the customer to confirm / move the pin when it is coarse.
// - Typeahead search uses Photon (built for search-as-you-type, biased towards the
//   map / customer position); Nominatim is used for reverse geocoding and pincodes
//   and is kept to its 1 request / second usage policy with a queue and a cache.

export const INDIA_BOUNDS = { minLng: 68.1, minLat: 6.5, maxLng: 97.4, maxLat: 35.7 };

// A fix at or under this radius is treated as "exact" and used without asking.
export const GOOD_ACCURACY_M = 50;
// Beyond this the fix is only good for "shops near me", not for a delivery pin.
export const COARSE_ACCURACY_M = 150;

export class GeoError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'GeoError';
    this.code = code; // unsupported | insecure | denied | unavailable | timeout
  }
}

const deniedMessage = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return 'Location access is off. Turn it on in Settings › Privacy › Location Services › Safari (or your browser), then try again.';
  }
  if (/Android/i.test(ua)) {
    return 'Location access is blocked. Tap the lock icon in the address bar › Permissions › Location › Allow, then try again.';
  }
  return 'Location access is blocked. Click the lock icon in the address bar, allow Location for this site and try again.';
};

const toGeoError = (err) => {
  if (err instanceof GeoError) return err;
  switch (err?.code) {
    case 1:
      return new GeoError('denied', deniedMessage());
    case 2:
      return new GeoError('unavailable', 'Your device could not find its location. Turn on GPS / Location and try again, or search for your area.');
    case 3:
      return new GeoError('timeout', 'Finding your location took too long. Try again, or search for your area.');
    default:
      return new GeoError('unavailable', 'Could not detect your location. Search for your area instead.');
  }
};

const toFix = (position) => ({
  lat: position.coords.latitude,
  lng: position.coords.longitude,
  accuracy: Math.round(position.coords.accuracy || 0) || null,
  timestamp: position.timestamp || Date.now(),
});

/**
 * Best location fix the device can produce within `maxWait` ms.
 * Resolves `{ lat, lng, accuracy, timestamp }`; rejects with a GeoError.
 * `onProgress(fix)` is called every time a better fix arrives, so a map can
 * follow the pin while the GPS settles.
 */
export const getPrecisePosition = ({
  targetAccuracy = 20,
  maxWait = 12000,
  onProgress,
  signal,
} = {}) =>
  new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new GeoError('unsupported', 'Location is not supported on this device. Search for your area instead.'));
      return;
    }
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      reject(new GeoError('insecure', 'Location needs a secure (HTTPS) connection.'));
      return;
    }

    let best = null;
    let watchId = null;
    let timer = null;
    let done = false;

    const finish = (error) => {
      if (done) return;
      done = true;
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (best) resolve(best);
      else reject(error || new GeoError('timeout', 'Finding your location took too long. Try again, or search for your area.'));
    };
    const onAbort = () => {
      best = null;
      finish(new GeoError('aborted', 'Cancelled'));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort);

    // High accuracy failed outright (no GPS, indoors): one network-based attempt
    // still beats nothing for "shops near me".
    const lowAccuracyFallback = (originalError) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          best = toFix(position);
          onProgress?.(best);
          finish();
        },
        () => finish(toGeoError(originalError)),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
      );
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        const fix = toFix(position);
        if (!best || (fix.accuracy || Infinity) <= (best.accuracy || Infinity)) {
          best = fix;
          onProgress?.(best);
        }
        if (best.accuracy && best.accuracy <= targetAccuracy) finish();
      },
      (error) => {
        if (error.code === 1) {
          finish(toGeoError(error));
          return;
        }
        // Keep whatever fix we already have; otherwise try the network fallback.
        if (best) {
          finish();
          return;
        }
        if (watchId != null) navigator.geolocation.clearWatch(watchId);
        watchId = null;
        lowAccuracyFallback(error);
      },
      { enableHighAccuracy: true, maximumAge: 0 }
    );

    timer = setTimeout(() => finish(), maxWait);
  });

// ─── Distances ────────────────────────────────────────────────────────────────

export const distanceMeters = (a, b) => {
  if (!a || !b) return Infinity;
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const formatAccuracy = (meters) => {
  if (!meters) return '';
  return meters >= 1000 ? `±${(meters / 1000).toFixed(1)} km` : `±${Math.round(meters)} m`;
};

/**
 * Good enough to measure a delivery distance from: a pin placed on the map, or
 * a GPS fix within COARSE_ACCURACY_M. A searched area / city centre is not.
 */
export const isPreciseLocation = (loc) => {
  if (!loc || loc.lat == null || loc.lng == null) return false;
  if (loc.source === 'pin') return true;
  if (loc.source === 'gps') return !loc.accuracy || loc.accuracy <= COARSE_ACCURACY_M;
  return false;
};

// ─── Nominatim (reverse geocoding, pincodes, fallback search) ────────────────

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const PHOTON = 'https://photon.komoot.io/api/';

// Nominatim allows one request per second; queue calls instead of getting blocked.
let nominatimChain = Promise.resolve();
let lastNominatimAt = 0;
const nominatimFetch = (path, signal) => {
  const run = async () => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const wait = 1000 - (Date.now() - lastNominatimAt);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    lastNominatimAt = Date.now();
    const response = await fetch(`${NOMINATIM}${path}`, { signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Nominatim ${response.status}`);
    return response.json();
  };
  const result = nominatimChain.then(run, run);
  nominatimChain = result.catch(() => {});
  return result;
};

const uniqueParts = (parts) => {
  const seen = new Set();
  return parts.filter((part) => {
    const key = String(part || '').trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// Turns Nominatim address parts into the address-form fields plus a short,
// readable label ("Shop 4, MG Road, Shivajinagar, Pune 411005") instead of the
// very long display_name with district / country noise.
const parseNominatimAddress = (data) => {
  const a = data?.address || {};
  const road = a.road || a.pedestrian || a.footway || a.street || '';
  const placeName = data?.name && data.name !== road ? data.name : '';
  const street = [a.house_number, road].filter(Boolean).join(' ')
    || a.building || a.amenity || placeName || '';
  const area = a.suburb || a.neighbourhood || a.quarter || a.residential || a.hamlet || a.city_district || '';
  const city = a.city || a.town || a.village || a.municipality || a.county || a.state_district || '';
  const state = a.state || '';
  const rawPin = String(a.postcode || '').replace(/\s/g, '');
  const pincode = /^[0-9]{6}$/.test(rawPin) ? rawPin : '';

  const title = uniqueParts([placeName || a.building || a.amenity || a.shop, street])[0] || area || city || 'Pinned location';
  const subtitle = uniqueParts([area, city, [state, pincode].filter(Boolean).join(' ')])
    .filter((p) => p.toLowerCase() !== title.toLowerCase())
    .join(', ');
  return {
    street,
    area,
    city,
    state,
    pincode,
    title,
    subtitle,
    address: uniqueParts([title, subtitle]).join(', ') || data?.display_name || null,
    fullAddress: data?.display_name || null,
  };
};

const reverseCache = new Map();
const cacheKey = (lat, lng) => `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`; // ≈1 m

/** Address details for a point, or null when it could not be resolved. */
export const reverseGeocode = (lat, lng, { signal } = {}) => {
  const key = cacheKey(lat, lng);
  if (reverseCache.has(key)) return reverseCache.get(key);
  const request = nominatimFetch(
    `/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`,
    signal
  )
    .then((data) => (data && !data.error ? parseNominatimAddress(data) : null))
    .catch((error) => {
      reverseCache.delete(key);
      if (error.name === 'AbortError') throw error;
      console.error('Reverse geocoding failed:', error);
      return null;
    });
  reverseCache.set(key, request);
  if (reverseCache.size > 200) reverseCache.delete(reverseCache.keys().next().value);
  return request;
};

// place_rank ≥ 26 is a street / building / POI; below that it is an area.
const fromNominatimResult = (place) => {
  const details = parseNominatimAddress(place);
  return {
    id: `n${place.place_id}`,
    lat: parseFloat(place.lat),
    lng: parseFloat(place.lon),
    title: details.title,
    subtitle: details.subtitle,
    address: details.address || place.display_name,
    approximate: Number(place.place_rank || 0) < 26,
    details,
  };
};

const searchNominatim = async (query, { signal, near } = {}) => {
  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    limit: '6',
    countrycodes: 'in',
    'accept-language': 'en',
  });
  if (/^[0-9]{6}$/.test(query)) params.set('postalcode', query);
  else params.set('q', query);
  if (near) {
    // Prefer (not restrict to) ~50 km around the customer.
    const d = 0.5;
    params.set('viewbox', `${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`);
  }
  const data = await nominatimFetch(`/search?${params}`, signal);
  return (Array.isArray(data) ? data : []).map(fromNominatimResult);
};

// ─── Photon (typeahead search) ───────────────────────────────────────────────

const PHOTON_PRECISE_TYPES = new Set(['house', 'street', 'other']);

const fromPhotonFeature = (feature) => {
  const p = feature.properties || {};
  const [lng, lat] = feature.geometry?.coordinates || [];
  const road = p.street || '';
  const street = [p.housenumber, road].filter(Boolean).join(' ');
  const area = p.district || p.locality || '';
  const city = p.city || p.county || '';
  const pincode = /^[0-9]{6}$/.test(String(p.postcode || '').replace(/\s/g, '')) ? String(p.postcode).replace(/\s/g, '') : '';
  const title = p.name || street || area || city || p.state || '';
  const subtitle = uniqueParts([p.name ? street : '', area, city, [p.state, pincode].filter(Boolean).join(' ')])
    .filter((part) => part.toLowerCase() !== title.toLowerCase())
    .join(', ');
  return {
    id: `p${p.osm_type}${p.osm_id}`,
    lat,
    lng,
    title,
    subtitle,
    address: uniqueParts([title, subtitle]).join(', '),
    approximate: !PHOTON_PRECISE_TYPES.has(p.type) || p.osm_key === 'place' || p.osm_key === 'boundary',
    countrycode: p.countrycode,
    details: {
      street: street || (p.name && p.type !== 'city' ? p.name : ''),
      area,
      city,
      state: p.state || '',
      pincode,
      title,
      subtitle,
      address: uniqueParts([title, subtitle]).join(', '),
    },
  };
};

const searchPhoton = async (query, { signal, near } = {}) => {
  const params = new URLSearchParams({
    q: query,
    limit: '8',
    lang: 'en',
    bbox: `${INDIA_BOUNDS.minLng},${INDIA_BOUNDS.minLat},${INDIA_BOUNDS.maxLng},${INDIA_BOUNDS.maxLat}`,
  });
  if (near) {
    params.set('lat', String(near.lat));
    params.set('lon', String(near.lng));
    params.set('zoom', '12');
    params.set('location_bias_scale', '0.3');
  }
  const response = await fetch(`${PHOTON}?${params}`, { signal });
  if (!response.ok) throw new Error(`Photon ${response.status}`);
  const data = await response.json();
  const seen = new Set();
  return (data.features || [])
    .map(fromPhotonFeature)
    .filter((place) => {
      if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) return false;
      if (place.countrycode && place.countrycode.toUpperCase() !== 'IN') return false;
      const key = place.address.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
};

/**
 * Place suggestions for the search box, biased towards `near` ({ lat, lng }).
 * Each result: { id, lat, lng, title, subtitle, address, approximate, details }.
 * `approximate` means it is an area (city, locality, pincode), not an exact spot.
 */
export const searchPlaces = async (query, { signal, near } = {}) => {
  const trimmed = String(query || '').trim();
  if (!trimmed) return [];
  // Pincodes resolve best on Nominatim; everything else on Photon. Each falls
  // back to the other so one provider being down never empties the search.
  const providers = /^[0-9]{6}$/.test(trimmed)
    ? [searchNominatim, searchPhoton]
    : [searchPhoton, searchNominatim];
  for (const provider of providers) {
    try {
      const results = await provider(trimmed, { signal, near });
      if (results.length) return results;
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      console.error('Place search failed:', error);
    }
  }
  return [];
};
