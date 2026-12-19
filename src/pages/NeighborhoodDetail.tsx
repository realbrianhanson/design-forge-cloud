import type { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from '@/lib/navigation';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { NeighborhoodHero, NeighborhoodHeroSkeleton, NeighborhoodSidebar } from '@/components/neighborhood';
import { ArticleCard, ArticleCardSkeleton } from '@/components/home/ArticleCard';
import { EventCard } from '@/components/events/EventCard';
import { BusinessCard } from '@/components/directory/BusinessCard';
import { CrimeMap } from '@/components/crime/CrimeMap';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import {
  neighborhoodDescription, useNeighborhood, useNeighborhoodArticles, useNeighborhoodEvents,
  useNeighborhoodBusinesses, useNeighborhoodCrimeStats,
} from '@/hooks/useNeighborhoods';
import { searchPath } from '@/hooks/useSearch';
import type { Tables } from '@/integrations/supabase/types';
import { cn } from '@/lib/utils';

interface FeedProps {
  query: {
    isLoading: boolean;
    isError: boolean;
    isFetchingNextPage: boolean;
    hasNextPage: boolean;
    refetch: () => unknown;
    fetchNextPage: () => unknown;
  };
  empty: boolean;
  emptyLabel: string;
  browse: string;
  browseLabel: string;
  children: ReactNode;
}

function Feed({ query, empty, emptyLabel, browse, browseLabel, children }: FeedProps) {
  const { language, t } = useLanguage();
  const es = language === 'es';
  if (query.isLoading) return <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  return (
    <>
      {empty ? !query.isError && (
        <div className="border-t py-8">
          <h2 className="font-editorial text-2xl font-bold">{emptyLabel}</h2>
          <Link to={browse} className="mt-3 inline-flex items-center gap-1 font-semibold text-accent hover:underline">
            {browseLabel}<ArrowRight className="size-4" />
          </Link>
        </div>
      ) : children}
      {query.isError ? (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 bg-muted p-4 text-sm">
          {es ? 'No se pudo cargar esta sección.' : 'Couldn’t load this section.'}
          <button onClick={() => { if (empty) query.refetch(); else query.fetchNextPage(); }} className="font-semibold text-accent underline">{es ? 'Reintentar' : 'Try again'}</button>
        </div>
      ) : query.hasNextPage && (
        <Button className="mt-6" variant="outline" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
          {query.isFetchingNextPage ? t.news.loading : t.news.loadMore}
        </Button>
      )}
    </>
  );
}

function About({ place }: { place: Tables<'neighborhoods'> }) {
  const es = useLanguage().language === 'es';
  const links = Object.entries(place.external_links || {}).filter(([, url]) => typeof url === 'string' && /^https?:\/\//i.test(url));
  return (
    <section>
      <h2 className="font-editorial text-2xl font-bold">{es ? 'Explora' : 'Explore'} {place.name}</h2>
      {!!place.highlights?.length && <div className="mt-4 divide-y border-y">
        {place.highlights.map(item => <Link key={item} to={searchPath(item)} className="flex items-center justify-between gap-3 py-3 text-sm font-medium hover:text-accent">
          {item}<ArrowRight className="size-4 shrink-0 text-accent" />
        </Link>)}
      </div>}
      <div className="my-5 flex flex-wrap gap-4">
        {links.map(([key, url]) => (
          <a key={key} href={String(url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium capitalize text-accent hover:underline">
            {key.replace(/_/g, ' ')} <ArrowUpRight className="size-4" />
          </a>
        ))}
        <Link className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline" to={searchPath(place.name)}>
          {es ? 'Buscar en 904News' : 'Search all of 904News'}<ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}

function PublicSafety({ id }: { id: string }) {
  const es = useLanguage().language === 'es';
  const { data, isLoading, isError, refetch } = useNeighborhoodCrimeStats(id);
  return (
    <section className="space-y-4">
      <h2 className="font-editorial text-2xl font-bold">{es ? 'Incidentes de los últimos siete días' : 'Incident reports from the past seven days'}</h2>
      {isLoading ? <Skeleton className="h-40" /> : isError ? (
        <div role="alert">{es ? 'No se pudieron cargar los informes.' : 'Couldn’t load reports.'}
          <button className="ml-2 text-accent underline" onClick={() => refetch()}>{es ? 'Reintentar' : 'Try again'}</button>
        </div>
      ) : data?.length ? (
        <div className="relative isolate h-96 overflow-hidden rounded-sm"><CrimeMap incidents={data} /></div>
      ) : <p>{es ? '904News no tiene informes con fuentes para esta zona y este período. Puede haber incidentes sin publicar.' : '904News has no sourced reports for this area and time period. Some incidents may be missing.'}</p>}
      <div className="flex flex-wrap gap-5 text-sm font-semibold text-accent">
        <a className="inline-flex items-center gap-1 hover:underline" target="_blank" rel="noopener noreferrer" href="https://transparency.jaxsheriff.org/">
          {es ? 'Portal oficial de JSO' : 'Jacksonville Sheriff’s Office data'}<ArrowUpRight className="size-4" />
        </a>
        <Link to="/crime" className="inline-flex items-center gap-1 hover:underline">{es ? 'Mapa de Jacksonville' : 'Jacksonville crime map'}<ArrowRight className="size-4" /></Link>
      </div>
    </section>
  );
}

export default function NeighborhoodDetail() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const { language, t } = useLanguage();
  const es = language === 'es';
  const { data: place, isLoading, isError, refetch } = useNeighborhood(slug);
  const news = useNeighborhoodArticles(place?.id);
  const events = useNeighborhoodEvents(place);
  const businesses = useNeighborhoodBusinesses(place);
  const articles = news.data?.pages.flatMap(page => page.items) || [];
  const listings = events.data?.pages.flatMap(page => page.items) || [];
  const places = businesses.data?.pages.flatMap(page => page.items) || [];

  if (isLoading) return (
    <Layout><div className="container-news py-6"><NeighborhoodHeroSkeleton /><ArticleCardSkeleton variant="horizontal" /></div></Layout>
  );
  if (!place) return (
    <Layout>
      <SEO title={t.nav.neighborhoods} url="/neighborhoods" noindex />
      <div className="container-news py-12">
        <h1 className="mb-5 font-editorial text-4xl font-bold">{isError ? (es ? 'No se pudo cargar el barrio' : 'Couldn’t load neighborhood') : (es ? 'Barrio no encontrado' : 'Neighborhood not found')}</h1>
        {isError && <Button className="mr-4" onClick={() => refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>}
        <Link className="text-accent underline" to="/neighborhoods">{t.nav.neighborhoods}</Link>
      </div>
    </Layout>
  );

  const tabs = [
    { id: 'news', label: t.nav.news, count: news.data?.pages[0]?.count },
    { id: 'events', label: t.nav.events, count: events.data?.pages[0]?.count },
    { id: 'businesses', label: t.nav.businesses, count: businesses.data?.pages[0]?.count },
    { id: 'crime', label: es ? 'Seguridad' : 'Public safety' },
    { id: 'about', label: es ? 'Acerca de' : 'About' },
  ];
  const tab = tabs.find(item => item.id === params.get('tab'))?.id || 'news';
  const path = '/neighborhoods/' + encodeURIComponent(place.slug);
  return (
    <Layout>
      <SEO title={`${place.name} · ${t.nav.news}, ${t.nav.events}, ${t.nav.businesses}`} description={neighborhoodDescription(place, language) || undefined} url={path} />
      <div className="container-news py-6 sm:py-9">
        <NeighborhoodHero neighborhood={place} />
        <nav aria-label={place.name} className="mb-7 flex flex-wrap gap-x-3 border-b sm:gap-x-8">
          {tabs.map(item => (
            <Link key={item.id} to={`${path}?tab=${item.id}`} aria-current={tab === item.id ? 'page' : undefined}
              className={cn('border-b-2 border-transparent py-3 text-[13px] font-semibold hover:text-accent sm:text-sm', tab === item.id ? 'border-accent text-accent' : 'text-muted-foreground')}>
              {item.label}{(item.count ?? 0) > 0 && <span className="ml-1 hidden text-xs tabular-nums sm:inline">({item.count})</span>}
            </Link>
          ))}
        </nav>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            {tab === 'news' && (
              <Feed query={news} empty={!articles.length} emptyLabel={es ? 'Todavía no hay noticias de este barrio' : 'No stories for this neighborhood yet'}
                browse="/news" browseLabel={es ? 'Ver noticias de Jacksonville' : 'See Jacksonville news'}>
                <div className="divide-y">
                  {articles.map(item => <ArticleCard key={item.id} article={item} variant="horizontal" className="py-5 first:pt-0" />)}
                </div>
              </Feed>
            )}
            {tab === 'events' && (
              <section>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-2xl font-bold">{es ? 'Eventos cercanos' : 'Coming up nearby'}</h2>
                  <Link className="flex items-center gap-1 text-sm font-semibold text-accent hover:underline" to="/events/submit">
                    <Plus className="size-4" />{es ? 'Publicar evento' : 'Submit an event'}
                  </Link>
                </div>
                <Feed query={events} empty={!listings.length} emptyLabel={es ? 'No hay eventos próximos en esta zona' : 'No upcoming events listed nearby'}
                  browse="/events" browseLabel={es ? 'Explorar todos los eventos' : 'Browse all events'}>
                  <div className="space-y-4">{listings.map(item => <EventCard key={item.id} event={item} variant="featured" />)}</div>
                </Feed>
              </section>
            )}
            {tab === 'businesses' && (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-editorial text-2xl font-bold">{es ? 'Negocios cercanos' : 'Nearby businesses'}</h2>
                  <Link className="flex items-center gap-1 text-sm font-semibold text-accent hover:underline" to="/businesses/add">
                    <Plus className="size-4" />{es ? 'Agregar negocio' : 'Add a business'}
                  </Link>
                </div>
                <p className="mb-4 mt-2 text-sm">{es ? 'Incluye negocios que comparten un código postal con este barrio.' : 'Includes businesses that share a ZIP code with this neighborhood.'}</p>
                <Feed query={businesses} empty={!places.length} emptyLabel={es ? 'Aún no hay negocios en la zona' : 'No nearby businesses listed yet'}
                  browse="/businesses" browseLabel={es ? 'Explorar el directorio' : 'Browse the directory'}>
                  <div className="grid gap-x-6 sm:grid-cols-2">{places.map(item => <BusinessCard key={item.id} business={item} neighborhoodName={place.name} />)}</div>
                </Feed>
              </section>
            )}
            {tab === 'crime' && <PublicSafety id={place.id} />}
            {tab === 'about' && <About place={place} />}
          </div>
          <NeighborhoodSidebar
            topBusinesses={tab === 'businesses' ? [] : places.slice(0, 3)}
            upcomingEvents={tab === 'events' ? [] : listings.slice(0, 3)}
          />
        </div>
      </div>
    </Layout>
  );
}
