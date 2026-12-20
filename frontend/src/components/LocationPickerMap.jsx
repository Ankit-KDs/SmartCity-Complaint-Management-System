import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './Button';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const STATE_CAPITALS = {
  maharashtra: [19.076, 72.8777],
  karnataka: [12.9716, 77.5946],
  delhi: [28.6139, 77.209],
};

const INDIA_CENTER = [20.5937, 78.9629];

export function getDefaultStateCenter(stateName) {
  if (!stateName) return INDIA_CENTER;
  return STATE_CAPITALS[stateName.trim().toLowerCase()] || INDIA_CENTER;
}

function MapViewUpdater({ center, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [map, center, zoom]);

  return null;
}

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function LocationPickerMap({
  stateName,
  latitude,
  longitude,
  onChange,
  error,
}) {
  const defaultCenter = useMemo(() => getDefaultStateCenter(stateName), [stateName]);
  const defaultZoom = stateName && STATE_CAPITALS[stateName.trim().toLowerCase()] ? 12 : 5;

  const [viewCenter, setViewCenter] = useState(defaultCenter);
  const [viewZoom, setViewZoom] = useState(defaultZoom);
  const [locating, setLocating] = useState(false);
  const markerRef = useRef(null);

  const hasCoords = latitude !== null && latitude !== undefined && longitude !== null && longitude !== undefined;

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        onChange(lat, lng);
        setViewCenter([lat, lng]);
        setViewZoom(15);
        setLocating(false);
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          toast.error('Location permission denied. Click on the map to place the pin.');
        } else {
          toast.error('Unable to retrieve your current location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const markerEventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const pos = marker.getLatLng();
          onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        }
      },
    }),
    [onChange]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">Pin issue location</span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={locating}
          onClick={handleUseCurrentLocation}
        >
          <LocateFixed className="h-4 w-4" strokeWidth={1.75} />
          <span>Use my current location</span>
        </Button>
      </div>

      <div
        className={`overflow-hidden rounded-lg border ${
          error ? 'border-red-500' : 'border-bordergray'
        }`}
      >
        <MapContainer
          center={defaultCenter}
          zoom={defaultZoom}
          className="h-72 w-full z-0"
          scrollWheelZoom
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewUpdater center={viewCenter} zoom={viewZoom} />
          <ClickHandler
            onSelect={(lat, lng) =>
              onChange(Number(lat.toFixed(6)), Number(lng.toFixed(6)))
            }
          />
          {hasCoords && (
            <Marker
              draggable
              position={[latitude, longitude]}
              ref={markerRef}
              eventHandlers={markerEventHandlers}
            />
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
        {hasCoords ? (
          <span className="font-mono text-slate-700">
            Selected coordinates: {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </span>
        ) : (
          <span className="text-slate-500">
            Click on the map or use your current location to place the pin.
          </span>
        )}
      </div>

      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}
