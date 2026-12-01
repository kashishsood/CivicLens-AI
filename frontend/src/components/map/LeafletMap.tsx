import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Complaint, HeatmapPoint, SeverityLevel } from '../../types';

// Custom Marker Icons colored by severity
const createCustomIcon = (severity: SeverityLevel | string) => {
  let color = '#10b981'; // low
  if (severity === 'medium') color = '#f59e0b';
  if (severity === 'high') color = '#f97316';
  if (severity === 'critical') color = '#ef4444';

  const svgHtml = `
    <div style="
      background-color: ${color};
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 3px solid #ffffff;
      box-shadow: 0 0 10px ${color};
      display: flex;
      align-items: center;
      justify-content: center;
    "></div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-leaflet-marker',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  interactiveSelect?: boolean;
  selectedPos?: [number, number];
  onSelectPos?: (lat: number, lon: number) => void;
  complaints?: Complaint[];
  heatmapPoints?: HeatmapPoint[];
  showHeatmap?: boolean;
  onSelectComplaint?: (complaint: Complaint) => void;
  height?: string;
}

// Subcomponent to handle map click events in interactive select mode
const MapLocationPicker: React.FC<{
  onSelectPos?: (lat: number, lon: number) => void;
}> = ({ onSelectPos }) => {
  useMapEvents({
    click(e) {
      if (onSelectPos) {
        onSelectPos(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
};

// Heatmap Layer using leaflet.heat
const HeatmapLayer: React.FC<{ points: HeatmapPoint[] }> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !points || points.length === 0) return;

    let cancelled = false;
    let heatLayer: any = null;

    const mountHeatLayer = async () => {
      if (!(L as any).heatLayer) {
        (window as any).L = L;
        await import('leaflet.heat');
      }
      if (cancelled || !(L as any).heatLayer) return;

      const heatPoints = points.map((p) => [p.lat, p.lon, Math.max(0.2, p.priority_score / 100.0)]);
      heatLayer = (L as any).heatLayer(heatPoints, {
        radius: 28,
        blur: 18,
        maxZoom: 17,
        gradient: { 0.4: 'blue', 0.65: 'lime', 0.8: 'yellow', 1.0: 'red' },
      }).addTo(map);
    };

    mountHeatLayer();

    return () => {
      cancelled = true;
      if (heatLayer && map.hasLayer(heatLayer)) {
        map.removeLayer(heatLayer);
      }
    };
  }, [map, points]);

  return null;
};

export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [37.7749, -122.4194],
  zoom = 13,
  interactiveSelect = false,
  selectedPos,
  onSelectPos,
  complaints = [],
  heatmapPoints = [],
  showHeatmap = false,
  onSelectComplaint,
  height = '400px',
}) => {
  return (
    <div style={{ height }} className="w-full relative rounded-xl overflow-hidden border border-slate-800 shadow-xl">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {interactiveSelect && (
          <>
            <MapLocationPicker onSelectPos={onSelectPos} />
            {selectedPos && (
              <Marker position={selectedPos} icon={defaultIcon}>
                <Popup>
                  <span className="font-semibold text-xs">Selected Location</span>
                </Popup>
              </Marker>
            )}
          </>
        )}

        {showHeatmap && heatmapPoints.length > 0 && <HeatmapLayer points={heatmapPoints} />}

        {!showHeatmap &&
          complaints.map((c) => (
            <Marker
              key={c.id}
              position={[c.latitude, c.longitude]}
              icon={createCustomIcon(c.severity_level)}
              eventHandlers={{
                click: () => onSelectComplaint && onSelectComplaint(c),
              }}
            >
              <Popup>
                <div className="p-1 max-w-xs">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-sm capitalize">{c.issue_type.replace('_', ' ')}</span>
                    <span className={`badge-${c.severity_level} capitalize text-[10px]`}>{c.severity_level}</span>
                  </div>
                  <p className="text-xs text-slate-300 line-clamp-2">{c.description || 'No description provided.'}</p>
                  <div className="mt-2 text-xs font-mono text-blue-400">Priority Score: {c.priority_score}/100</div>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};
