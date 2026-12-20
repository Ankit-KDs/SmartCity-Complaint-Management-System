import { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './Button';
import { ensureLeafletDefaultIcon } from '../utils/leafletIcon';

ensureLeafletDefaultIcon();

const STATE_CAPITALS = {
  'andaman and nicobar islands': [11.6234, 92.7265],
  'andhra pradesh': [16.5062, 80.648],
  'arunachal pradesh': [27.0844, 93.6053],
  assam: [26.1445, 91.7362],
  bihar: [25.5941, 85.1376],
  chandigarh: [30.7333, 76.7794],
  chhattisgarh: [21.2514, 81.6296],
  'dadra and nagar haveli and daman and diu': [20.3974, 72.8328],
  delhi: [28.6139, 77.209],
  goa: [15.4909, 73.8278],
  gujarat: [23.2156, 72.6369],
  haryana: [30.7333, 76.7794],
  'himachal pradesh': [31.1048, 77.1734],
  'jammu and kashmir': [34.0837, 74.7973],
  jharkhand: [23.3441, 85.3096],
  karnataka: [12.9716, 77.5946],
  kerala: [8.5241, 76.9366],
  ladakh: [34.1526, 77.5771],
  lakshadweep: [10.5667, 72.6417],
  'madhya pradesh': [23.2599, 77.4126],
  maharashtra: [19.076, 72.8777],
  manipur: [24.817, 93.9368],
  meghalaya: [25.5788, 91.8933],
  mizoram: [23.7271, 92.7176],
  nagaland: [25.6751, 94.1086],
  odisha: [20.2961, 85.8245],
  puducherry: [11.9416, 79.8083],
  punjab: [30.7333, 76.7794],
  rajasthan: [26.9124, 75.7873],
  sikkim: [27.3389, 88.6065],
  'tamil nadu': [13.0827, 80.2707],
  telangana: [17.385, 78.4867],
  tripura: [23.8315, 91.2868],
  'uttar pradesh': [26.8467, 80.9462],
  uttarakhand: [30.3165, 78.0322],
  'west bengal': [22.5726, 88.3639],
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
