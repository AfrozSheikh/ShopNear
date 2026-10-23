import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Circle, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ViewfinderCircleIcon } from '@heroicons/react/24/outline';
import { Spinner } from '../ui/Loader';
import { distanceMeters } from '../../utils/geo';

const INDIA_CENTER = { lat: 22.9734, lng: 78.6569 };
// Below this zoom a pin cannot point at a building; the picker asks to zoom in.
export const PRECISE_ZOOM = 16;
const PIN_ZOOM = 18;
// Ignore sub-metre "moves" (rounding, a tap without a drag).
const MIN_MOVE_M = 0.5;

/**
 * Keeps the map and the pin in sync. The pin is drawn fixed at the centre of
 * the map and the map moves underneath it (the pattern delivery and ride apps
 * use): a finger never covers the pin, and the spot is exact to the pixel.
 */
const CenterSync = ({ position, onMove, onDragState, onZoom }) => {
  const map = useMap();
  // Set while the map is moved by code, so that move is not reported back.
  const programmatic = useRef(false);
  const lastReported = useRef(position);

  useMapEvents({
    dragstart: () => {
      programmatic.current = false;
      onDragState(true);
    },
    zoomstart: () => onDragState(true),
    zoomend: () => onZoom(map.getZoom()),
    moveend: () => {
      onDragState(false);
      if (programmatic.current) {
        programmatic.current = false;
        return;
      }
      const c = map.getCenter();
      const point = { lat: c.lat, lng: c.lng };
      if (lastReported.current && distanceMeters(lastReported.current, point) < MIN_MOVE_M) return;
      lastReported.current = point;
      onMove(point, map.getZoom());
    },
    // Tapping a spot brings it under the pin.
    click: (e) => map.panTo(e.latlng),
  });

  // Follow pin moves made outside the map (a picked suggestion, GPS detect).
  useEffect(() => {
    if (!position) return;
    lastReported.current = position;
    const c = map.getCenter();
    if (distanceMeters({ lat: c.lat, lng: c.lng }, position) < MIN_MOVE_M) return;
    programmatic.current = true;
    const zoom = position.zoom || Math.max(map.getZoom(), PIN_ZOOM);
    map.setView([position.lat, position.lng], zoom, { animate: true });
  }, [map, position]);

  // A just-opened popup may not have its final size when Leaflet measures it,
  // leaving grey tiles; measure again whenever the container resizes.
  useEffect(() => {
    const container = map.getContainer();
    const timer = setTimeout(() => map.invalidateSize(), 150);
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => map.invalidateSize())
      : null;
    observer?.observe(container);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [map]);

  return null;
};

const CenterPin = ({ lifted }) => (
  <div className="pointer-events-none absolute left-1/2 top-1/2 z-[401]" aria-hidden="true">
    {/* Shadow marks the exact spot; the pin lifts off it while the map moves. */}
    <span
      className={`absolute left-0 top-0 block h-1.5 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/35 transition-transform ${lifted ? 'scale-125' : 'scale-100'}`}
    />
    <svg
      viewBox="0 0 24 36"
      className={`absolute left-0 top-0 h-10 w-7 -translate-x-1/2 -translate-y-full drop-shadow-md transition-transform duration-150 ${lifted ? '-mt-2' : ''}`}
    >
      <path
        d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 36 12 36s12-15.2 12-24.1C24 5.3 18.6 0 12 0z"
        className="fill-primary-600"
      />
      <circle cx="12" cy="12" r="4.5" fill="#fff" />
    </svg>
  </div>
);

/**
 * OpenStreetMap (Leaflet) map with a centre pin — no API key involved.
 * Drag / zoom the map or tap a spot to move the pin; `onChange(point, zoom)`.
 *
 * `fix` ({ lat, lng, accuracy }) draws the device location and its accuracy
 * circle. `onLocate` / `locating` drive the "my location" button.
 */
const MapPinPicker = ({ position, onChange, onZoomChange, height = 260, fix, onLocate, locating = false }) => {
  const [moving, setMoving] = useState(false);
  const start = position || INDIA_CENTER;
  const [zoom, setZoom] = useState(position ? PIN_ZOOM : 5);

  return (
    <div
      className="relative touch-none overflow-hidden overscroll-contain rounded-md border border-secondary-200"
      style={{ height }}
    >
      <MapContainer
        center={[start.lat, start.lng]}
        zoom={position ? PIN_ZOOM : 5}
        maxZoom={19}
        // Zoom around the centre so zooming never moves the pin.
        scrollWheelZoom="center"
        touchZoom="center"
        doubleClickZoom="center"
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {fix?.accuracy ? (
          <Circle
            center={[fix.lat, fix.lng]}
            radius={fix.accuracy}
            pathOptions={{ color: '#2563eb', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.12 }}
            interactive={false}
          />
        ) : null}
        {fix ? (
          <CircleMarker
            center={[fix.lat, fix.lng]}
            radius={6}
            pathOptions={{ color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }}
            interactive={false}
          />
        ) : null}
        <CenterSync position={position} onMove={onChange} onDragState={setMoving} onZoom={(z) => { setZoom(z); onZoomChange?.(z); }} />
      </MapContainer>

      {(position || zoom >= PRECISE_ZOOM) && <CenterPin lifted={moving} />}

      {onLocate && (
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-label="Move pin to my current location"
          title="Use my current location"
          className="absolute right-2 top-2 z-[402] flex h-9 w-9 items-center justify-center rounded-md bg-white text-primary-700 shadow-md hover:bg-primary-50 disabled:opacity-60"
        >
          {locating ? <Spinner size="sm" /> : <ViewfinderCircleIcon className="h-5 w-5" />}
        </button>
      )}

      {!moving && (!position || zoom < PRECISE_ZOOM) && (
        <p className="pointer-events-none absolute inset-x-0 bottom-2 z-[402] mx-auto w-fit max-w-[90%] rounded-full bg-white/95 px-3 py-1 text-center text-xs font-medium text-secondary-700 shadow">
          {position ? 'Zoom in to place the pin on your exact building' : 'Search, or zoom in and move the map to your spot'}
        </p>
      )}
    </div>
  );
};

export default MapPinPicker;
