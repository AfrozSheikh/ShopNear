import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { ViewfinderCircleIcon } from '@heroicons/react/24/outline';
import { Spinner } from '../ui/Loader';

// Bundlers rename Leaflet's default marker images, so point it at the imported ones.
const pinIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

const INDIA_CENTER = { lat: 22.9734, lng: 78.6569 };

// Follow pin moves made outside the map (a picked suggestion, GPS detect).
const FollowPin = ({ position, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (!position) return;
    const current = map.getCenter();
    if (Math.abs(current.lat - position.lat) > 1e-6 || Math.abs(current.lng - position.lng) > 1e-6) {
      map.setView([position.lat, position.lng], Math.max(map.getZoom(), zoom));
    }
  }, [map, position, zoom]);
  return null;
};

// Inside a just-opened popup the container may not have its final size when
// Leaflet measures it, leaving grey tiles; measure again once it is on screen.
const FixSize = () => {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
};

const ClickToMove = ({ onMove }) => {
  useMapEvents({
    click: (e) => onMove({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
};

/**
 * OpenStreetMap (Leaflet) map with a draggable pin — no API key involved.
 * Tap the map or drag the pin to place it; `onChange` gets `{ lat, lng }`.
 */
const MapPinPicker = ({ position, onChange, height = 260 }) => {
  const [locating, setLocating] = useState(false);
  const markerRef = useRef(null);
  const start = position || INDIA_CENTER;
  const zoom = position ? 16 : 5;

  const handlers = useMemo(() => ({
    dragend: () => {
      const latlng = markerRef.current?.getLatLng();
      if (latlng) onChange({ lat: latlng.lat, lng: latlng.lng });
    },
  }), [onChange]);

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        onChange({ lat: coords.latitude, lng: coords.longitude });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="relative touch-none overflow-hidden overscroll-contain rounded-md border border-secondary-200" style={{ height }}>
      <MapContainer
        center={[start.lat, start.lng]}
        zoom={zoom}
        dragging
        touchZoom
        scrollWheelZoom
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {position && (
          <Marker
            position={[position.lat, position.lng]}
            draggable
            icon={pinIcon}
            eventHandlers={handlers}
            ref={markerRef}
          />
        )}
        <FixSize />
        <FollowPin position={position} zoom={16} />
        <ClickToMove onMove={onChange} />
      </MapContainer>
      <button
        type="button"
        onClick={locateMe}
        disabled={locating}
        aria-label="Move pin to my current location"
        className="absolute right-2 top-2 z-[400] flex h-9 w-9 items-center justify-center rounded-md bg-white text-primary-700 shadow-md hover:bg-primary-50 disabled:opacity-60"
      >
        {locating ? <Spinner size="sm" /> : <ViewfinderCircleIcon className="h-5 w-5" />}
      </button>
      {!position && (
        <p className="pointer-events-none absolute inset-x-0 bottom-2 z-[400] mx-auto w-fit rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-secondary-700 shadow">
          Tap the map to drop a pin
        </p>
      )}
    </div>
  );
};

export default MapPinPicker;
