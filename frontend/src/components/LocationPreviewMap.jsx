import { ExternalLink } from 'lucide-react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import { ensureLeafletDefaultIcon } from '../utils/leafletIcon';

ensureLeafletDefaultIcon();

export function LocationPreviewMap({ latitude, longitude }) {
  if (latitude === null || latitude === undefined || longitude === null || longitude === undefined) {
    return null;
  }

  const googleMapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;

  return (
    <div className="space-y-1.5">
      <div className="overflow-hidden rounded-lg border border-bordergray">
        <MapContainer
          center={[latitude, longitude]}
          zoom={15}
          scrollWheelZoom={false}
          className="z-0 h-52 w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[latitude, longitude]} />
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-slate-500">
          {Number(latitude).toFixed(6)}, {Number(longitude).toFixed(6)}
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-navy hover:underline"
        >
          <span>Open in Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
        </a>
      </div>
    </div>
  );
}
