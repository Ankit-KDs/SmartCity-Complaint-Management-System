import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { ensureLeafletDefaultIcon } from '../utils/leafletIcon';

ensureLeafletDefaultIcon();

export function LocationPreviewMap({ latitude, longitude }) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <div className="overflow-hidden rounded-lg border border-bordergray">
        <MapContainer
          center={[latitude, longitude]}
          zoom={15}
          scrollWheelZoom={false}
          className="h-52 w-full z-0"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[latitude, longitude]} />
        </MapContainer>
      </div>
      <p className="font-mono text-xs text-slate-500">
        {Number(latitude).toFixed(6)}, {Number(longitude).toFixed(6)}
      </p>
    </div>
  );
}
