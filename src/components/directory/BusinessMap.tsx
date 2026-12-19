import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@/lib/navigation';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { latLngBounds } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '@/hooks/useLanguage';
import { businessAddress, hasLocation, mapsUrl, type Business } from '@/lib/publicBusiness';

function UpdateBounds({ places }: { places: Business[] }) {
  const map = useMap();
  useEffect(() => {
    if (!places.length) return;
    const bounds = latLngBounds(places.map(b => [b.latitude!, b.longitude!]));
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 15, animate: false });
  }, [map, places]);
  return null;
}

export default function BusinessMap({ listings }: { listings: Business[] }) {
  const es = useLanguage().language === 'es';
  const points = useMemo(() => listings.filter(hasLocation), [listings]);
  const hasLoaded = useRef(false);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (loaded || failed) return;
    const id = setTimeout(() => setFailed(true), 15_000);
    return () => clearTimeout(id);
  }, [loaded, failed]);
  if (!points.length) return null;
  if (failed) {
    return (
      <div className="border bg-muted p-6 rounded text-sm">
        {es ? 'El mapa no está disponible. Abre las direcciones en la lista.' : 'Map unavailable. Open an address in the list for directions.'}
        <button type="button" onClick={() => setFailed(false)} className="ml-2 text-accent underline">
          {es ? 'Reintentar' : 'Retry'}
        </button>
      </div>
    );
  }
  return (
    <div className="relative isolate z-0 self-start overflow-hidden rounded-md border" role="region" aria-label={es ? 'Mapa de negocios' : 'Business map'}>
      <MapContainer center={[points[0].latitude, points[0].longitude]} zoom={13} scrollWheelZoom={false}
        className={listings.length === 1 ? 'h-72' : 'h-[42vh] lg:h-[min(65vh,660px)]'}>
        <UpdateBounds places={points} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileload: () => { hasLoaded.current = true; setLoaded(true); },
            load: () => { if (!hasLoaded.current) setFailed(true); },
          }}
        />
        {points.map(place => (
          <CircleMarker key={place.id} center={[place.latitude, place.longitude]} radius={8}
            pathOptions={{ color: '#fff', weight: 2, fillColor: '#006b60', fillOpacity: 0.95 }}>
            <Tooltip direction="top">{place.name}</Tooltip>
            <Popup>
              <div className="grid gap-2 min-w-36">
                <strong className="text-base">{place.name}</strong>
                <span>{businessAddress(place)}</span>
                {listings.length > 1 && (
                  <Link to={`/businesses/${encodeURIComponent(place.slug || place.id)}`} className="font-semibold underline">
                    {es ? 'Ver negocio' : 'View listing'}
                  </Link>
                )}
                <a href={mapsUrl(place, true)} target="_blank" rel="noopener noreferrer" className="underline">
                  {es ? 'Cómo llegar' : 'Get directions'}
                </a>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      {!loaded && (
        <div className="absolute inset-0 z-[1000] grid place-items-center bg-muted text-sm text-muted-foreground" role="status">
          {es ? 'Cargando mapa…' : 'Loading map…'}
        </div>
      )}
    </div>
  );
}
