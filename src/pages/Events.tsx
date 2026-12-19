import { lazy, Suspense, useState } from 'react';
import { Link, useSearchParams } from '@/lib/navigation';
import { ArrowUpRight, Bookmark, CalendarDays, Download, List, Map as MapIcon, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { addDays, endOfMonth, format, isSameDay, parseISO, startOfMonth } from 'date-fns';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { EventCard, EventCardSkeleton } from '@/components/events/EventCard';
import { EventCalendarGrid } from '@/components/events/EventCalendarGrid';
import { FeaturedEventsCarousel } from '@/components/events/FeaturedEventsCarousel';
import { Button } from '@/components/ui/button';
import { useEventListings } from '@/hooks/useEvents';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedStories } from '@/hooks/useSavedStories';
import { useNeighborhoods } from '@/hooks/useNeighborhoods';
import { dayKey, easternInstant, getDateRange, localDay, overlaps, EVENT_CATEGORIES, type DateFilter, type EventRow } from '@/lib/eventTime';
import { eventPicks } from '@/lib/eventPicks';
import { downloadCalendar } from '@/lib/calendarExport';
import { cn } from '@/lib/utils';

const EventMapView = lazy(() => import('@/components/events/EventMapView'));
const filters: [DateFilter, string, string][] = [
  ['all', 'Upcoming', 'Próximos'], ['today', 'Today', 'Hoy'], ['tomorrow', 'Tomorrow', 'Mañana'],
  ['weekend', 'This weekend', 'Fin de semana'], ['week', 'This week', 'Esta semana'], ['month', 'This month', 'Este mes'],
];
const views = [
  { value:'list', icon: List, en:'List', es:'Lista' },
  { value:'calendar', icon: CalendarDays, en:'Calendar', es:'Calendario' },
  { value:'map', icon: MapIcon, en:'Map', es:'Mapa' },
  { value:'saved', icon: Bookmark, en:'My plans', es:'Mi plan' },
];
const links = [
  ['City of Jacksonville', 'https://events.jacksonville.gov/all-events/events'],
  ['Visit Jacksonville', 'https://www.visitjacksonville.com/events/'],
  ['Jax Events', 'https://www.jaxevents.com/events-tickets/'],
];
const selectClass = 'h-11 min-w-0 rounded-md border bg-background px-2 text-sm';
const step = 20;

export default function Events() {
  const [params, setParams] = useSearchParams();
  const [limit, setLimit] = useState(step);
  const [showFilters, setShowFilters] = useState(false);
  const { language } = useLanguage();
  const es = language === 'es';
  const locale = es ? 'es-US' : 'en-US';
  const { data: areas = [] } = useNeighborhoods();
  const listings = useEventListings();
  const saved = useSavedStories(false, 'event');
  const today = localDay();
  const view = views.find(v => v.value === params.get('view'))?.value ?? 'list';
  const planning = view === 'saved';
  const calendar = view === 'calendar';
  const date = filters.find(f => f[0] === params.get('date'))?.[0] ?? 'all';
  const value = (k: string) => params.get(k) === 'all' ? '' : params.get(k) || '';
  const category = value('category');
  const neighborhood = value('neighborhood');
  const price = value('price');
  const search = params.get('q') || '';
  const filterCount = [category, neighborhood, price].filter(Boolean).length;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(value('day')) ? parseISO(value('day')) : null;
  const selected = calendar && day && day >= today ? day : null;
  const month = /^\d{4}-\d{2}$/.test(value('month')) ? parseISO(value('month') + '-01') : null;
  const currentMonth = startOfMonth(selected || (month && month >= startOfMonth(today) ? month : today));
  const active = !!(category || neighborhood || price || search || selected || !calendar && date !== 'all');
  const update = (changes: Record<string, string>, replace = false) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, val]) => val ? next.set(key, val) : next.delete(key));
    setLimit(step);
    setParams(next, { replace });
  };

  const now = new Date();
  const all = listings.data ?? (listings.isError ? eventPicks : []);
  const items = all.filter(e => overlaps(e, now));
  // A saved city listing should remain available when the live feed resumes.
  const itinerary = [...items, ...eventPicks.filter(e => overlaps(e, now) && !items.some(item => item.id === e.id))]
    .filter(e => saved.ids.includes(e.id))
    .sort((a,b) => Date.parse(a.start_time) - Date.parse(b.start_time));
  const range = getDateRange(calendar ? 'all' : date, now);
  const area = areas.find(a => a.id === neighborhood || a.slug === neighborhood);
  const matching = (planning ? itinerary : items).filter(e =>
    overlaps(e, range.start, range.until)
    && (!category || category === e.category)
    && (!price || price === e.price_type)
    && (!neighborhood || (area && (area.id === e.neighborhood_id || e.area === area.slug)))
    && (!search || [e.title, e.location_name, e.organizer_name, e.location_address, e.short_description]
      .join(' ').toLowerCase().includes(search.trim().toLowerCase())));
  const periodStart = selected || currentMonth;
  const periodEnd = addDays(selected || endOfMonth(currentMonth), 1);
  const start = easternInstant(dayKey(periodStart))!;
  const until = easternInstant(dayKey(periodEnd))!;
  const results = calendar ? matching.filter(e => overlaps(e, start, until)) : matching;
  const grouped = new Map<string, EventRow[]>();
  for (const event of results.slice(0, limit)) {
    const begins = new Date(event.start_time);
    const group = dayKey(localDay(begins < range.start ? range.start : begins));
    if (!grouped.has(group)) grouped.set(group, []);
    grouped.get(group)!.push(event);
  }
  const loading = listings.isLoading || (planning && saved.loading);
  const clear = () => { setLimit(step); setParams(view === 'list' ? {} : {view}); };
  const dayLabel = (d: Date) => d.toLocaleDateString(locale, { weekday:'long', month:'long', day:'numeric', year: d.getFullYear() !== today.getFullYear() ? 'numeric' : undefined });
  const error = listings.isError || (planning && saved.error);

  const empty = (
    <div className="border-y py-10">
      <h2 className="font-editorial text-2xl font-bold">
        {active ? (es ? 'Sin coincidencias' : 'No events match these filters') :
          planning ? (es ? 'Guarda un evento en tu plan' : 'Start a plan with a bookmark') :
          (es ? 'Sin eventos para estas fechas' : 'No listings for these dates yet')}
      </h2>
      {planning && !active && <p className="mt-2 text-sm">{es ? 'Guarda los próximos eventos y descárgalos en tu calendario.' : 'Save upcoming events and download them together for your calendar.'}</p>}
      {items.length ? (
        <Button className="mt-4" variant="outline" onClick={() => {setLimit(step); setParams({});}}>
          {es ? 'Ver todos los eventos' : 'See all events'}
        </Button>
      ) : (
        <Button asChild className="mt-4" variant="outline">
          <a href="https://events.jacksonville.gov/all-events/events" target="_blank" rel="noopener noreferrer">
            {es ? 'Abrir calendario municipal' : 'Open the city calendar'} <ArrowUpRight />
          </a>
        </Button>
      )}
    </div>
  );

  return (
    <Layout>
      <SEO title={es ? 'Eventos en Jacksonville' : 'Jacksonville events'} url="/events"
        description={es ? 'Encuentra actividades locales y guarda tus planes en Jacksonville.' : 'Find concerts, markets, family activities and sports around Jacksonville. Save your picks and add them to your calendar.'} />
      <div className="container-news py-5 md:py-10">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
          <div>
            <h1 className="font-editorial text-4xl font-bold tracking-tight md:text-5xl"><span className="sr-only sm:not-sr-only">{es ? 'Eventos en Jacksonville' : 'Jacksonville events'}</span><span className="sm:hidden" aria-hidden>{es ? 'Eventos' : 'Events'}</span></h1>
            <p className="mt-2 hidden text-sm sm:block">{es ? 'Todas las horas corresponden a Jacksonville (ET).' : 'All times are local to Jacksonville (ET).'}</p>
          </div>
          <Button className="h-11" asChild><Link to="/events/submit"><Plus /> <span className="hidden sm:inline">{es ? 'Enviar un evento' : 'Submit an event'}</span><span className="sm:hidden">{es ? 'Enviar' : 'Submit'}</span></Link></Button>
        </header>
        {view === 'list' && !active && <FeaturedEventsCarousel events={items.filter(e => e.is_featured).slice(0, 5)} />}

        <nav className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-y py-2" aria-label={es ? 'Vista' : 'Event views'}>
          <div className="flex flex-wrap gap-1">
            {views.map(({value, icon: Icon, ...label}) =>
              <button key={value} type="button" aria-pressed={view === value}
                onClick={() => {
                  if (view === value) return;
                  if (value === 'saved') { setParams({view:'saved'}); setLimit(step); return; }
                  update({view: value === 'list' ? '' : value, day: '', date: value === 'calendar' || date === 'all' ? '' : date});
                }}
                className={cn('flex h-11 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold sm:px-4',
                  view === value ? 'bg-primary text-white' : 'hover:bg-muted')}>
                <Icon className="hidden size-4 sm:block" /> {label[language]} {value === 'saved' && itinerary.length > 0 && `(${itinerary.length})`}
              </button>)}
          </div>
          {!calendar && <div className="flex max-w-full items-center gap-x-4 overflow-x-auto scrollbar-hide">
            {filters.map(([key, en, spanish]) =>
              <button key={key} type="button" aria-pressed={key === date}
                onClick={() => update({date:key === 'all' ? '' : key})}
                className={cn('min-h-10 shrink-0 text-sm font-semibold hover:text-accent', key === date && 'text-accent underline decoration-2 underline-offset-8')}>
                {es ? spanish : en}
              </button>)}
          </div>}
        </nav>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:grid-cols-[1.7fr_1fr_1.2fr_0.85fr]">
          <label className="flex h-11 min-w-0 items-center gap-2 rounded-md border px-3 focus-within:ring-2 focus-within:ring-accent">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input type="search" aria-label={es ? 'Buscar eventos' : 'Search events'} placeholder={es ? 'Buscar evento o lugar' : 'Search event or venue'}
              className="w-full min-w-0 bg-transparent text-base outline-none" value={search}
              onChange={e => update({q:e.target.value}, true)} />
          </label>
          <Button variant="outline" className="h-11 gap-1.5 px-3 md:hidden" aria-expanded={showFilters} aria-controls="event-filters" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal />{es ? 'Filtros' : 'Filters'}{filterCount ? ` (${filterCount})` : ''}
          </Button>
          <div id="event-filters" className={cn('col-span-2 grid-cols-2 gap-2 md:contents', showFilters ? 'grid' : 'hidden')}>
            <select aria-label={es ? 'Categoría' : 'Category'} className={selectClass} value={category} onChange={e => update({category:e.target.value})}>
              <option value="">{es ? 'Categorías' : 'All categories'}</option>
              {Object.entries(EVENT_CATEGORIES).map(([key, labels]) => <option key={key} value={key}>{labels[es ? 1 : 0]}</option>)}
            </select>
            <select aria-label={es ? 'Barrio' : 'Neighborhood'} className={selectClass} value={area?.id || ''} onChange={e => update({neighborhood:e.target.value})}>
              <option value="">{es ? 'Todos los barrios' : 'All neighborhoods'}</option>
              {areas.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <select aria-label={es ? 'Precio' : 'Price'} className={cn(selectClass, 'col-span-2 md:col-span-1')} value={price} onChange={e => update({price:e.target.value})}>
              <option value="">{es ? 'Precios' : 'All prices'}</option>
              <option value="free">{es ? 'Gratis' : 'Free'}</option>
              <option value="paid">{es ? 'De pago' : 'Paid'}</option>
              <option value="donation">{es ? 'Donación' : 'Donation'}</option>
            </select>
          </div>
        </div>

        {error && <div className="mt-4 flex flex-wrap items-center gap-3 text-sm" role="alert">
          {es ? 'No pudimos actualizar todas las listas.' : 'Some listings could not be refreshed.'}
          <button className="font-bold text-accent" onClick={() => {void listings.refetch(); if (saved.error) void saved.retry();}}>{es ? 'Reintentar' : 'Try again'}</button>
        </div>}

        <div className="my-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm" aria-live="polite">
            {loading ? (es ? 'Cargando…' : 'Loading events…') :
              `${results.length} ${es ? 'evento' : 'event'}${results.length === 1 ? '' : 's'}`}
            {results.some(e => e.source_type === 'curated') && (es ? ' · Selección de calendarios locales' : ' · Picks from local calendars')}
          </p>
          {active && <button className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-accent" onClick={clear}>
            <X className="size-4" />{es ? 'Quitar filtros' : 'Clear filters'}
          </button>}
          {planning && results.length > 0 && <Button variant="outline" onClick={() => downloadCalendar(results)}><Download /> {es ? 'Descargar plan' : 'Download calendar'} (.ics)</Button>}
        </div>

        {loading ? [1,2,3].map(i => <EventCardSkeleton key={i} />) :
          calendar ? (
            <div className="grid items-start gap-7 lg:grid-cols-[1.3fr_1fr]">
              <EventCalendarGrid currentMonth={currentMonth} events={matching} selectedDate={selected}
                onDateSelect={d => update({day: selected && isSameDay(d, selected) ? '' : dayKey(d), month:format(d, 'yyyy-MM')})}
                onMonthChange={d => update({day:'', month:format(d, 'yyyy-MM')})} />
              <section>
                <h2 className="border-b pb-3 font-editorial text-2xl font-bold">{selected ? dayLabel(selected) : (es ? 'Agenda del mes' : 'Month’s agenda')}</h2>
                {results.length ? results.map(e => <EventCard key={e.id} event={e} variant="compact" />) : empty}
              </section>
            </div>
          ) : !results.length ? empty :
          view === 'map' ? <Suspense fallback={<EventCardSkeleton />}><EventMapView events={results} /></Suspense> :
          <>
            {Array.from(grouped).map(([key, group]) => (
              <section key={key} className="mt-5 md:mt-7">
                <h2 className="border-b-2 border-primary pb-2 font-editorial text-2xl font-bold">
                  {dayLabel(parseISO(key))}
                </h2>
                {group.map(event => <EventCard event={event} key={event.id} showStartDate={dayKey(localDay(event.start_time)) !== key} />)}
              </section>
            ))}
            {results.length > limit && <Button variant="outline" className="mt-6" onClick={() => setLimit(limit + step)}>
              {es ? 'Ver más eventos' : 'Show more events'}
            </Button>}
          </>}

        <aside className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-5 text-sm">
          <span className="font-bold">{es ? 'Más calendarios locales' : 'More local calendars'}</span>
          {links.map(([label, href]) => <a key={href} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" href={href} target="_blank" rel="noopener noreferrer">
            {label}<ArrowUpRight className="size-4" />
          </a>)}
        </aside>
      </div>
    </Layout>
  );
}
