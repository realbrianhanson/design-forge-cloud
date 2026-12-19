import { useState } from 'react';
import { Link } from '@/lib/navigation';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { ExternalLink, MapPin } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { directions, eventDate, eventTime, venueQuery, type EventRow } from '@/lib/eventTime';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import 'leaflet/dist/leaflet.css';

export function EventMapView({events}: {events: EventRow[]}) {
  const es = useLanguage().language === 'es';
  const [chosen, setChosen] = useState('');
  const venues = events.filter(e => venueQuery(e));
  const current = venues.find(e => e.id === chosen) || venues[0];
  const address = current && venueQuery(current);
  // Only geocode a selected venue. Never scatter estimated pins across the city.
  const { data, isLoading } = useQuery({
    queryKey: ['event-venue', address], enabled: !!address, retry: false, staleTime: 24 * 3600000,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('geocode-address', { body: { text: address, action: 'geocode' } });
      if (error) throw error;
      const result = data?.result;
      if (!Number.isFinite(result?.lat) || !Number.isFinite(result?.lon) || !result.formatted) return null;
      const number = address.match(/^\d+\b/)?.[0];
      if (number && !result.formatted.startsWith(number + ' ')) return null;
      return { lat: Number(result.lat), lng: Number(result.lon), label: String(result.formatted) };
    },
  });

  if (!current) return <p className="py-8">{es ? 'No hay direcciones para estos eventos.' : 'These events have no published venue address.'}</p>;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.6fr]">
      <div className="max-h-56 divide-y overflow-auto border-y lg:max-h-[500px]">
        {venues.map(event => (
          <button type="button" key={event.id} onClick={() => setChosen(event.id)} aria-pressed={current.id === event.id}
            className={cn('block w-full border-l-2 p-4 text-left', current.id === event.id ? 'border-l-accent bg-accent/5' : 'border-l-transparent hover:bg-muted')}>
            <span className="block text-xs font-semibold text-accent">{eventDate(event.start_time, es)} · {eventTime(event, es)}</span>
            <span className="mt-1 block font-editorial text-xl font-bold">{event.title}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{event.location_name || event.location_address}</span>
          </button>
        ))}
      </div>
      <div className="isolate min-w-0">
        {data ? (
          <MapContainer key={address} center={[data.lat, data.lng]} zoom={15} scrollWheelZoom={false} className="h-72 w-full lg:h-96">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <CircleMarker center={[data.lat, data.lng]} radius={11} pathOptions={{fillColor:'#00736b',fillOpacity:1,color:'white'}}>
              <Popup>{data.label}</Popup>
            </CircleMarker>
          </MapContainer>
        ) : (
          <div className="flex flex-col items-center gap-3 bg-muted p-10 text-center" role="status">
            <MapPin className="size-6 text-accent" />
            {isLoading ? (es ? 'Buscando…' : 'Locating venue…') :
              (es ? 'Mapa no disponible. Abre la dirección en Google Maps.' : 'Map unavailable. Open the venue in Google Maps for directions.')}
          </div>
        )}
        <h3 className="mt-4 font-editorial text-2xl font-bold">{current.location_name || current.title}</h3>
        <p className="my-2 text-sm">{current.location_address || data?.label}</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-accent">
          <Link to={`/events/${current.slug || current.id}`}>{es ? 'Ver evento' : 'View event'}</Link>
          <a className="inline-flex items-center gap-1" href={directions(current)!} target="_blank" rel="noopener noreferrer">
            {es ? 'Cómo llegar' : 'Get directions'} <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
export default EventMapView;
