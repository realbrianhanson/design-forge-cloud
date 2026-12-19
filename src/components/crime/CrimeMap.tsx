import { useEffect, useRef, useState } from 'react';
import type { Map as LeafletMap, CircleMarker } from 'leaflet';
import { CrimeIncident } from '@/hooks/useCrimeData';

const colors = { violent: '#b8321f', property: '#a66300', other: '#00736c' };

interface CrimeMapProps {
  incidents: CrimeIncident[];
  selectedIncident?: CrimeIncident | null;
  onIncidentClick?: (incident: CrimeIncident) => void;
}

export function CrimeMap({ incidents, selectedIncident, onIncidentClick }: CrimeMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [L, setLeaflet] = useState<typeof import('leaflet') | null>(null);
  const [failed, setFailed] = useState(false);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef(new Map<string, CircleMarker>());
  const select = useRef(onIncidentClick);
  select.current = onIncidentClick;

  useEffect(() => {
    // Leaflet reads window on import, so only load it after hydration.
    let active = true;
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
      .then(([module]) => { if (active) setLeaflet(module); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!L || !container.current) return;
    const instance = L.map(container.current, { scrollWheelZoom: false }).setView([30.3322, -81.6557], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(instance);
    map.current = instance;
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(container.current);
    return () => {
      resize.disconnect();
      instance.remove();
      map.current = null;
    };
  }, [L]);

  useEffect(() => {
    const instance = map.current;
    if (!L || !instance) return;
    const group = L.featureGroup().addTo(instance);
    const index = markers.current;
    for (const incident of incidents) {
      if (!incident.latitude || !incident.longitude) continue;
      const category = incident.incident_category ?? 'other';
      const marker = L.circleMarker([incident.latitude, incident.longitude], {
        color: '#fff', fillColor: colors[category] ?? colors.other, fillOpacity: 1, radius: 8, weight: 2,
      });
      const popup = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = incident.incident_type;
      popup.append(title, document.createElement('br'), category);
      if (incident.occurred_at) {
        const localTime = new Date(incident.occurred_at).toLocaleString(undefined, {
          timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short',
        });
        popup.append(document.createElement('br'), localTime + ' ET');
      }
      marker.bindPopup(popup).on('click', () => select.current?.(incident)).addTo(group);
      index.set(incident.id, marker);
    }
    const bounds = group.getBounds();
    if (bounds.isValid()) instance.fitBounds(bounds, { padding: [24, 24], maxZoom: 15 });
    return () => {
      index.clear();
      group.remove();
    };
  }, [L, incidents]);

  useEffect(() => {
    if (!selectedIncident) return;
    const marker = markers.current.get(selectedIncident.id);
    if (marker) {
      map.current?.panTo(marker.getLatLng());
      marker.openPopup();
    }
  }, [L, incidents, selectedIncident]);

  if (failed) return <p role="status">The map could not load. Visit the Jacksonville Sheriff’s Office portal for incident locations.</p>;
  return <div ref={container} className="h-full w-full rounded-sm" aria-label="Incident locations" />;
}
