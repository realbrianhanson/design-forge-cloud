import { useState, useEffect } from 'react';
import { Link, useSearchParams } from '@/lib/navigation';
import { Search, Pin } from 'lucide-react';
import { toast } from 'sonner';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { NeighborhoodCard, NeighborhoodCardSkeleton } from '@/components/neighborhood/NeighborhoodCard';
import { matchesNeighborhood, useNeighborhoodHeadlines, useNeighborhoods } from '@/hooks/useNeighborhoods';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';

const pinsKey = '904news-pinned-neighborhoods';

function readPins(): string[] {
  try {
    const items = JSON.parse(localStorage.getItem(pinsKey) || '[]');
    return Array.isArray(items) ? items.filter(value => typeof value === 'string') : [];
  } catch { return []; }
}

export default function Neighborhoods() {
  const { language, t } = useLanguage();
  const { profile } = useAuth();
  const es = language === 'es';
  const { data: places = [], isLoading, isError, refetch } = useNeighborhoods();
  const headlines = useNeighborhoodHeadlines();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const [pins, setPins] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setPins(readPins());
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const filtered = places.filter(place => matchesNeighborhood(place, search)).sort((a, b) =>
    Number(pins.includes(b.id)) - Number(pins.includes(a.id))
    || Number(b.id === profile?.primary_neighborhood_id) - Number(a.id === profile?.primary_neighborhood_id)
    || a.name.localeCompare(b.name)
  );

  function togglePin(id: string) {
    const selected = pins.includes(id);
    const next = selected ? pins.filter(pin => pin !== id) : [...pins, id];
    try {
      localStorage.setItem(pinsKey, JSON.stringify(next));
      setPins(next);
      toast.success(selected ? (es ? 'Barrio desfijado' : 'Neighborhood unpinned') : (es ? 'Fijado en este dispositivo' : 'Pinned on this device'));
    } catch {
      toast.error(es ? 'No se pudo guardar en este dispositivo.' : 'Couldn’t save on this device.');
    }
  }

  return (
    <Layout>
      <SEO title={es ? 'Barrios de Jacksonville' : 'Jacksonville neighborhoods'}
        description={es ? 'Busca noticias, eventos y negocios por barrio o código postal.' : 'Find local coverage, events and nearby businesses by Jacksonville neighborhood or ZIP code.'}
        url="/neighborhoods" />
      <section className="container-news py-8 sm:py-12">
        <div className="mb-6 grid items-end gap-5 lg:grid-cols-[1fr_23rem]">
          <div>
            <h1 className="font-editorial text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">{t.nav.neighborhoods}</h1>
            <p className="mt-3 max-w-2xl">{es ? 'Noticias, eventos y negocios de Jacksonville y sus alrededores.' : 'Local reporting, upcoming events and businesses across greater Jacksonville.'}</p>
          </div>
          <label className="flex items-center gap-3 rounded-sm border border-primary/40 px-4 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
            <Search className="size-5 shrink-0 text-accent" aria-hidden />
            <input type="search" aria-label={es ? 'Buscar barrios' : 'Find a neighborhood'} value={search} maxLength={100}
              onChange={e => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
              placeholder={es ? 'Nombre, lugar o código postal' : 'Name, landmark or ZIP code'}
              className="min-w-0 flex-1 bg-transparent py-3 outline-none" />
          </label>
        </div>
        {!isLoading && !isError && !!places.length && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span role="status">{filtered.length} {es ? 'de' : 'of'} {places.length}</span>
            <span className="flex items-center gap-2"><Pin className="size-4 text-accent" />{es ? 'Fija tus barrios favoritos para verlos primero.' : 'Pin a neighborhood to see it first on this device.'}</span>
          </div>
        )}
        {headlines.isError && !isError && <p className="mb-5 text-sm">{es ? 'No se pudieron cargar los titulares.' : 'Couldn’t load headlines.'}
          <button className="ml-2 font-semibold text-accent underline" onClick={() => headlines.refetch()}>{es ? 'Reintentar' : 'Try again'}</button></p>}
        {isLoading || filtered.length > 0 ? (
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading ? Array.from({ length: 6 }, (_, i) => <NeighborhoodCardSkeleton key={i} />)
              : filtered.map(place => <NeighborhoodCard key={place.id} neighborhood={place} headline={headlines.data?.[place.id]}
                loading={headlines.isLoading} pinned={pins.includes(place.id)} onPin={() => togglePin(place.id)} />)}
          </div>
        ) : (
          <div className="border-t py-10">
            <h2 className="mb-3 font-editorial text-2xl font-bold">{isError ? (es ? 'No se pudieron cargar los barrios' : 'Couldn’t load neighborhoods')
              : (es ? 'No hay barrios que coincidan' : 'No matching neighborhoods')}</h2>
            {isError ? <button className="text-accent underline" onClick={() => refetch()}>{es ? 'Reintentar' : 'Try again'}</button>
              : search ? <button className="text-accent underline" onClick={() => setParams({})}>{es ? 'Ver todos los barrios' : 'Show all neighborhoods'}</button>
                : <Link className="text-accent underline" to="/news">{t.nav.news}</Link>}
          </div>
        )}
      </section>
    </Layout>
  );
}
