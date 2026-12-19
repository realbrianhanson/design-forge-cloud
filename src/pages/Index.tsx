import { useState } from 'react';
import { Link } from '@/lib/navigation';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, MapPin, RefreshCw, Star } from 'lucide-react';
import { LocalReading } from '@/components/home/LocalReading';
import { Layout } from '@/components/layout/Layout';
import { SEO, generateWebsiteSchema } from '@/components/SEO';
import { BreakingNewsBanner } from '@/components/home/BreakingNewsBanner';
import { HeroSection } from '@/components/home/HeroSection';
import { SectionHeader } from '@/components/home/SectionHeader';
import { ArticleCard } from '@/components/home/ArticleCard';
import { NewsletterSignupForm } from '@/components/newsletter/NewsletterSignupForm';
import { Skeleton } from '@/components/ui/skeleton';
import { useBreakingNews } from '@/hooks/useArticles';
import { useFrontPage, type FrontStory } from '@/hooks/useFrontPage';
import { useUpcomingEvents } from '@/hooks/useEvents';
import { useFeaturedBusinesses } from '@/hooks/useBusinesses';
import { useLanguage } from '@/hooks/useLanguage';
import { useNeighborhoods } from '@/hooks/useNeighborhoods';
import { categoryName } from '@/lib/publicBusiness';
import { eventTime, EASTERN } from '@/lib/eventTime';

function MoreStories({ items }: { items: FrontStory[] }) {
  const { language } = useLanguage();
  const es = language === 'es';
  const [offset, setOffset] = useState(0);
  const pages = Math.ceil(items.length / 4);
  const start = (offset % pages) * 4;
  return (
    <section className="mt-9 border-t pt-6 sm:mt-11 sm:pt-7">
      <SectionHeader title={es ? 'Más noticias' : 'More top stories'}>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            {[-1, 1].map(dir => <button key={dir}
              className="grid size-9 place-items-center rounded-full border border-slate-300 transition-colors hover:border-accent hover:text-accent"
              aria-label={dir === 1 ? (es ? 'Más noticias' : 'Next stories') : (es ? 'Noticias anteriores' : 'Previous stories')}
              onClick={() => setOffset((offset + dir + pages) % pages)}>
              {dir === 1 ? <ChevronRight size={18}/> : <ChevronLeft size={18}/>}
            </button>)}
          </div>
        )}
      </SectionHeader>
      <div aria-live="polite" className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(start, start + 4).map(story => <ArticleCard key={story.id} article={story} showExcerpt={false}/>)}
      </div>
    </section>
  );
}

function CityGuide() {
  const { language } = useLanguage();
  const es = language === 'es';
  const { data: events } = useUpcomingEvents(4);
  const { data: businesses } = useFeaturedBusinesses(4);
  const { data: neighborhoods } = useNeighborhoods();
  const date = (instant: string, part: 'month' | 'day') => new Date(instant).toLocaleDateString(es ? 'es-US' : 'en-US',
    { timeZone: EASTERN, [part]: part === 'month' ? 'short' : 'numeric' });
  return (
    <>
      <div className="my-10 grid gap-12 border-y py-9 lg:grid-cols-2 lg:gap-16">
        <section>
          <SectionHeader title={es ? 'Qué hacer' : 'Things to do'} viewAllLink="/events" viewAllText={es ? 'Calendario' : 'Full calendar'} />
          <div className="divide-y">
            {events?.map(event => <Link key={event.id} to={'/events/' + encodeURIComponent(event.slug || event.id)}
              className="group flex items-center gap-4 py-4">
              <div className="w-14 shrink-0 rounded-md bg-teal-50 py-2 text-center">
                <div className="text-[11px] font-bold uppercase tracking-widest text-accent">{date(event.start_time, 'month')}</div>
                <div className="font-editorial text-2xl font-bold leading-none">{date(event.start_time, 'day')}</div>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-editorial text-[20px] font-bold leading-tight group-hover:text-accent">{event.title}</h3>
                <p className="mt-1 text-[13px] leading-normal">{[eventTime(event, es), event.location_name].filter(Boolean).join(' · ')}</p>
              </div>
              <ArrowUpRight className="shrink-0 text-accent" size={18}/>
            </Link>)}
          </div>
          <Link className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline" to="/events?date=weekend">
            <CalendarDays size={17}/>{es ? 'Este fin de semana' : 'Plan your weekend'} <ArrowRight size={16}/>
          </Link>
        </section>
        <section>
          <SectionHeader title={es ? 'Negocios locales' : 'Local businesses'} viewAllLink="/businesses" viewAllText={es ? 'Directorio' : 'Directory'} />
          <div className="divide-y">
            {businesses?.map(business => <Link key={business.id} to={'/businesses/' + encodeURIComponent(business.slug || business.id)}
              className="group flex min-h-[88px] items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <h3 className="font-editorial text-[20px] font-bold leading-tight group-hover:text-accent">{business.name}</h3>
                <p className="mt-1 text-[13px] leading-normal">{[categoryName(business.category, es), business.address].filter(Boolean).join(' · ')}</p>
              </div>
              {business.rating && business.review_count ? <span className="flex items-center gap-1 text-sm font-bold">
                <Star className="fill-amber-400 text-amber-500" size={15} />{business.rating.toFixed(1)}
              </span> : <ArrowUpRight className="shrink-0 text-accent" size={18}/>}
            </Link>)}
          </div>
          <Link className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-accent hover:underline" to="/businesses/add">
            {es ? 'Agrega tu negocio' : 'List your business'} <ArrowRight size={16}/>
          </Link>
        </section>
      </div>
      <section className="mb-12">
        <SectionHeader title={es ? 'Tu vecindario' : 'Your neighborhood'} viewAllLink="/neighborhoods" viewAllText={es ? 'Ver todos' : 'Explore all'} />
        <div className="flex flex-wrap gap-2">
          {neighborhoods?.map(n => <Link to={'/neighborhoods/' + encodeURIComponent(n.slug)} key={n.id}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium hover:border-accent hover:text-accent sm:px-4">
            <MapPin size={14} className="text-accent"/>{n.name}
          </Link>)}
        </div>
      </section>
    </>
  );
}

export default function Index() {
  const { language, setLanguage } = useLanguage();
  const es = language === 'es';
  const { data: breaking } = useBreakingNews();
  const { data, isLoading, isError, refetch } = useFrontPage();
  const picks = data && data.additional.length >= 6 ? data.additional.slice(0, 2) : [];
  const more = data?.additional.slice(picks.length, picks.length + 12) ?? [];
  return (
    <Layout>
      <SEO url="/" image={data?.lead?.image_url || undefined}
        title={es ? 'Noticias y eventos de Jacksonville' : 'Jacksonville news, events and local guides'}
        description={es ? 'Noticias de Jacksonville y el noreste de Florida. Consulta eventos, el tiempo y negocios de tu zona.' : 'Read the latest Jacksonville news and daily briefings. Find Northeast Florida events, neighborhood guides, local businesses and the weather forecast.'}
        structuredData={generateWebsiteSchema()} />
      <BreakingNewsBanner article={breaking || null} />
      <div className="container-news pt-5 sm:pt-8">
        {isLoading ? (
          <div className="grid gap-8 lg:grid-cols-[1.95fr_1fr]" aria-busy>
            <Skeleton className="min-h-[370px] bg-slate-100 sm:min-h-[500px]"/>
            <div className="grid gap-5">{[0,1,2,3].map(v => <Skeleton key={v} className="min-h-20"/>)}</div>
          </div>
        ) : data?.lead ? (
          <>
            <HeroSection key={data.lead.id} lead={data.lead} latest={data.latest} picks={picks}/>
            {!!more.length && <MoreStories key={language} items={more}/>}
          </>
        ) : (
          <div className="py-14 text-center">
            <h1 className="font-editorial">{isError ? (es ? 'No se pudieron cargar las noticias' : 'The news feed couldn’t load') :
              (es ? 'No hay noticias disponibles en español' : 'No stories are available right now')}</h1>
            <button className="mt-6 inline-flex items-center gap-2 font-semibold text-accent" onClick={() => void refetch()}>
              <RefreshCw size={16} />{es ? 'Reintentar' : 'Refresh stories'}
            </button>
            {es && <button className="ml-5 underline" onClick={() => setLanguage('en')}>Ver en inglés</button>}
          </div>
        )}
        <LocalReading/>
        <CityGuide/>
      </div>
      <section className="bg-[#073f40] px-5 py-12">
        <NewsletterSignupForm variant="inline" source="homepage" />
      </section>
    </Layout>
  );
}
