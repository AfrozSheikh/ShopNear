import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { StarIcon } from '@heroicons/react/24/solid';
import { getOpenStatus } from '../../utils/shopHours';

// Lightweight div icons so Leaflet never fails to locate bundled PNG marker assets in Vite
const userIcon = L.divIcon({
  className: '',
  html: '<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,0.22)"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const makeShopIcon = (isOpen) =>
  L.divIcon({
    className: '',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${isOpen === false ? '#475569' : '#ea580c'};border:3px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:800">B</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

/**
 * Interactive Leaflet map displaying user location + nearby shops with clickable popups.
 * Lazy-loaded from SearchResults / AllShops so Leaflet stays out of the initial home bundle.
 */
const NearbyShopsMap = ({ userLocation, shops = [], radiusKm = 10, className = 'h-[420px]' }) => {
  const validShops = useMemo(
    () =>
      shops.filter(
        (s) =>
          Array.isArray(s.location?.coordinates) &&
          s.location.coordinates.length === 2 &&
          Number.isFinite(Number(s.location.coordinates[0])) &&
          Number.isFinite(Number(s.location.coordinates[1]))
      ),
    [shops]
  );

  const center = userLocation?.lat != null && userLocation?.lng != null
    ? [Number(userLocation.lat), Number(userLocation.lng)]
    : validShops.length
      ? [validShops[0].location.coordinates[1], validShops[0].location.coordinates[0]]
      : [22.9734, 78.6569];

  const zoom = radiusKm <= 2 ? 14 : radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : radiusKm <= 25 ? 11 : 9;

  return (
    <div className={`rounded-2xl overflow-hidden border border-secondary-200 shadow-xs bg-secondary-100 relative z-0 ${className}`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {userLocation?.lat != null && userLocation?.lng != null && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
              <Popup>
                <span className="text-xs font-bold text-secondary-900">Your Location</span>
              </Popup>
            </Marker>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={Math.min(Number(radiusKm) || 10, 50) * 1000}
              pathOptions={{ color: '#ea580c', fillColor: '#f97316', fillOpacity: 0.06, weight: 1.5, dashArray: '4 4' }}
            />
          </>
        )}
        {validShops.map((shop) => {
          const [lng, lat] = shop.location.coordinates;
          const isOpen = getOpenStatus(shop.businessHours);
          return (
            <Marker key={shop._id} position={[lat, lng]} icon={makeShopIcon(isOpen)}>
              <Popup>
                <div className="min-w-[160px] space-y-1">
                  <Link
                    to={`/shops/${shop._id}`}
                    className="block text-sm font-extrabold text-secondary-900 hover:text-primary-600 leading-tight"
                  >
                    {shop.name}
                  </Link>
                  <div className="flex items-center gap-2 text-[11px] text-secondary-600">
                    {shop.rating > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700">
                        {shop.rating.toFixed(1)} <StarIcon className="h-3 w-3" />
                      </span>
                    )}
                    {shop.distance != null && <span>{Number(shop.distance).toFixed(1)} km</span>}
                    {isOpen !== null && (
                      <span className={isOpen ? 'text-emerald-700 font-bold' : 'text-secondary-500 font-semibold'}>
                        {isOpen ? 'Open' : 'Closed'}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/shops/${shop._id}`}
                    className="inline-block mt-1 text-xs font-bold text-primary-600 hover:underline"
                  >
                    Visit shop →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default NearbyShopsMap;
