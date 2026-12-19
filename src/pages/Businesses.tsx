import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '@/lib/navigation';
import { Bookmark, List, Map, Plus, Search } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BusinessCard, BusinessCardSkeleton } from '@/components/directory/BusinessCard';
import { CategoryTabs } from '@/components/directory/CategoryTabs';
import { EnhancedFilterBar } from '@/components/directory/EnhancedFilterBar';
import { SearchSuggestions } from '@/components/directory/SearchSuggestions';
import { useBusinessDirectory } from '@/hooks/useBusinessDirectory';
import { useNeighborhoods } from '@/hooks/useNeighborhoods';
import { useSavedStories } from '@/hooks/useSavedStories';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { categoryName, hasLocation } from '@/lib/publicBusiness';
import { directoryResults } from '@/lib/directoryFilter';

const BusinessMap = lazy(() => import('@/components/directory/BusinessMap'));
const pageSize = 12;

export default function Businesses() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const es = useLanguage().language === 'es';
  const [mapOpen, setMapOpen] = useState<boolean | null>(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const screen = window.matchMedia('(min-width: 1024px)');
    const onResize = () => setWide(screen.matches);
    onResize();
    screen.addEventListener('change', onResize);
    return () => screen.removeEventListener('change', onResize);
  }, []);
  const savedOnly = params.get('saved') === '1';
  const deviceOnly = savedOnly && !!user && params.get('scope') === 'device';
  const saved = useSavedStories(deviceOnly, 'business');
  const directory = useBusinessDirectory();
  const areas = useNeighborhoods();
  const listings = useMemo(() => directory.data ?? [], [directory.data]);
  const neighborhoods = useMemo(() => areas.data ?? [], [areas.data]);
  const query = params.get('q') || '';
  const category = params.get('category') || '';
  const loading = directory.isLoading || (savedOnly && saved.loading) || (params.has('neighborhood') && areas.isLoading);
  const failed = directory.isError || (savedOnly && saved.error) || (params.has('neighborhood') && areas.isError);
  const { categories, counts, results, total, area } = useMemo(
    () => directoryResults(listings, neighborhoods, params, saved.ids), [listings, neighborhoods, params, saved.ids]
  );
  const page = Math.max(1, Math.floor(Number(params.get('page')) || 1));
  const visible = results.slice(0, page * pageSize);
  const canMap = results.some(hasLocation);
  const showMap = canMap && (mapOpen ?? wide);
  const title = savedOnly ? (es ? 'Lugares guardados' : 'Saved places')
    : (es ? 'Directorio de Jacksonville' : 'Jacksonville business directory');
  const suggestions = !results.length && !savedOnly && query.trim().length > 1
    ? listings.filter(b => b.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 4) : [];

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key === 'category') next.delete('subcategories');
    if (key === 'saved') next.delete('scope');
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'q' || key === 'page' });
  }

  return (
    <Layout>
      <SEO title={category ? `${categoryName(category, es)} · Jacksonville` : title}
        description={es ? 'Explora los negocios de Jacksonville por zona, precio y puntuación.' : 'Find places to eat, exercise and shop in Jacksonville. Compare ratings and prices, search by ZIP code and get directions.'}
        url={category ? `/businesses?category=${encodeURIComponent(category)}` : '/businesses'} noindex={savedOnly || !!query} />
      <div className="container-news py-7 md:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-primary pb-5">
          <h1 className="font-editorial text-4xl font-bold sm:text-5xl">{title}</h1>
          <div className="flex flex-wrap gap-2">
            <Button variant={savedOnly ? 'default' : 'outline'} className="h-11" aria-pressed={savedOnly}
              onClick={() => update('saved', savedOnly ? '' : '1')}>
              <Bookmark fill={savedOnly ? 'currentColor' : 'none'} />
              {savedOnly ? (es ? 'Ver todos' : 'All places') : (es ? 'Guardados' : 'Saved places')}
              {!!saved.ids.length && !savedOnly && <span>({saved.ids.length})</span>}
            </Button>
            <Button asChild className="h-11 bg-accent hover:bg-accent/90">
              <Link to="/businesses/add"><Plus />{es ? 'Añadir negocio' : 'Add a business'}</Link>
            </Button>
          </div>
        </header>
        {savedOnly && (
          <p className="mt-4 text-sm">
            {saved.account ? (es ? 'Sincronizados con tu cuenta.' : 'Synced to your account.')
              : (es ? 'Guardados en este navegador.' : 'Saved in this browser.')}
            {user && (saved.hasDeviceStories || deviceOnly) && (
              <button className="ml-2 font-semibold text-accent underline" onClick={() => update('scope', deviceOnly ? '' : 'device')}>
                {deviceOnly ? (es ? 'Ver mi cuenta' : 'View account saves') : (es ? 'Ver guardados del dispositivo' : 'View device saves')}
              </button>
            )}
          </p>
        )}
        <div className="grid items-start gap-3 mt-5 lg:grid-cols-[1fr_1.6fr]">
          <label className="flex items-center rounded border border-primary/30 focus-within:border-accent px-3 h-11 gap-3">
            <Search className="size-5 shrink-0 text-accent" />
            <input type="search" aria-label={es ? 'Buscar negocios' : 'Search businesses'}
              placeholder={es ? 'Nombre, calle o código postal' : 'Name, street, area or ZIP code'}
              className="min-w-0 flex-1 bg-transparent outline-none text-base" maxLength={100} value={query}
              onChange={e => update('q', e.target.value)} />
          </label>
          <EnhancedFilterBar neighborhoods={neighborhoods} listings={listings} params={params} update={update} />
        </div>
        {loading ? <Skeleton className="my-5 h-12" /> : !failed && (
          <CategoryTabs categories={categories} counts={counts} total={total} selectedCategory={category}
            onCategorySelect={value => update('category', value)} />
        )}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
            {Array.from({ length: 6 }, (_, i) => <BusinessCardSkeleton key={i} />)}
          </div>
        ) : failed ? (
          <div role="alert" className="text-center py-14">
            <p>{es ? 'No se pudo cargar el directorio.' : 'The directory couldn’t be loaded.'}</p>
            <Button className="mt-4" onClick={() => {
              if (directory.isError) void directory.refetch();
              if (areas.isError) void areas.refetch();
              if (saved.error) void saved.retry();
            }}>{es ? 'Reintentar' : 'Try again'}</Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-3 justify-between items-center mb-4">
              <div className="flex items-baseline gap-3 flex-wrap">
                <h2 className="font-editorial text-2xl font-bold" aria-live="polite">
                  {results.length} {es ? (results.length === 1 ? 'lugar' : 'lugares') : (results.length === 1 ? 'place' : 'places')}
                  {area && ` · ${area.name}`}
                </h2>
                {Array.from(params.keys()).some(k => !['saved', 'page', 'scope'].includes(k)) && (
                  <button className="text-accent font-semibold text-sm hover:underline" onClick={() => setParams(
                    savedOnly ? (deviceOnly ? { saved: '1', scope: 'device' } : { saved: '1' }) : {}
                  )}>{es ? 'Quitar filtros' : 'Clear filters'}</button>
                )}
              </div>
              {canMap && (
                <Button variant="outline" className="h-11" onClick={() => setMapOpen(!showMap)} aria-expanded={showMap}>
                  {showMap ? <List /> : <Map />}
                  {showMap ? (es ? 'Ocultar mapa' : 'Hide map') : (es ? 'Ver mapa' : 'Show map')}
                </Button>
              )}
            </div>
            {area && <p className="text-sm mb-4">{es ? 'Incluye negocios de los códigos postales de la zona.' : 'Includes listings in ZIP codes that overlap this area.'}</p>}
            {results.length ? (
              <div className={cn('grid gap-6', showMap && 'lg:grid-cols-[.9fr_1.1fr] lg:gap-10')}>
                {showMap && (
                  <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-32 self-start">
                    <Suspense fallback={<Skeleton className="h-[42vh]" />}><BusinessMap listings={results} /></Suspense>
                  </aside>
                )}
                <section aria-label={title} className="min-w-0">
                  <div className={cn('grid gap-x-7 sm:grid-cols-2', showMap ? 'lg:grid-cols-1' : 'lg:grid-cols-3')}>
                    {visible.map(b => <BusinessCard key={b.id} business={b} deviceOnly={deviceOnly} />)}
                  </div>
                  {visible.length < results.length && (
                    <Button variant="outline" className="w-full h-12 mt-4" onClick={() => update('page', String(page + 1))}>
                      {es ? 'Ver más' : 'Show more'} ({visible.length}/{results.length})
                    </Button>
                  )}
                </section>
              </div>
            ) : (
              <div className="py-10 text-center border-t">
                <h2 className="font-editorial text-2xl">{savedOnly && !saved.ids.length
                  ? (es ? 'Guarda tus lugares favoritos' : 'Save your favorite places')
                  : (es ? 'No hay resultados' : 'No places match your search')}</h2>
                <p className="mt-2">{savedOnly && !saved.ids.length
                  ? (es ? 'Usa el marcador para ver un negocio aquí.' : 'Tap the bookmark on a listing to find it here later.')
                  : (es ? 'Prueba otra zona o quita los filtros.' : 'Try another area or clear your filters.')}</p>
                <SearchSuggestions suggestions={suggestions} onSuggestionClick={name => setParams({ q: name })} />
                <Button className="mt-6" onClick={() => setParams({})}>{es ? 'Ver todos los negocios' : 'Browse all places'}</Button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
