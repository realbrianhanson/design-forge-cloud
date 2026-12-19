import { Link, useParams } from '@/lib/navigation';
import { ArrowLeft, ArrowUpRight, CalendarDays, CalendarPlus, ChevronDown, MapPin, Navigation, Share2, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { StoryImage } from '@/components/StoryImage';
import { EventCard } from '@/components/events/EventCard';
import { SaveEvent } from '@/components/events/SaveEvent';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useEvent, useSimilarEvents } from '@/hooks/useEvents';
import { useLanguage } from '@/hooks/useLanguage';
import { useNeighborhoods } from '@/hooks/useNeighborhoods';
import { downloadCalendar, googleCalendarUrl } from '@/lib/calendarExport';
import { EVENT_CATEGORIES, directions, eventDate, eventPrice, eventTime, overlaps, ticketLink } from '@/lib/eventTime';

async function share(title: string, es: boolean) {
  try {
    if (navigator.share) {
      await navigator.share({title, url:window.location.href});
      return;
    }
    await navigator.clipboard.writeText(window.location.href);
    toast.success(es ? 'Enlace copiado' : 'Link copied');
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      toast.error(es ? 'Copia el enlace del navegador.' : 'Copy the link from the address bar to share.');
    }
  }
}

export default function EventDetail() {
  const {slug = ''} = useParams();
  const {data: event, isLoading, error, refetch} = useEvent(slug);
  const es = useLanguage().language === 'es';
  const {data: areas} = useNeighborhoods();
  const {data: similar} = useSimilarEvents(event?.category || '', event?.id || '');

  if (isLoading) return <Layout><div className="container-news space-y-5 py-12"><Skeleton className="h-12 w-3/4" /><Skeleton className="h-80" /></div></Layout>;
  if (!event || error) return (
    <Layout>
      <SEO title={es ? 'Evento no disponible' : 'Event unavailable'} noindex />
      <div className="container-news py-16">
        <h1 className="mb-6 font-editorial text-4xl font-bold">{error ? (es ? 'No se pudo cargar el evento.' : 'We couldn’t load this event.') : (es ? 'Evento no disponible' : 'This event is no longer listed.')}</h1>
        {error && <Button className="mr-3" variant="outline" onClick={() => refetch()}>{es ? 'Reintentar' : 'Retry'}</Button>}
        <Button asChild><Link to="/events">{es ? 'Ver eventos' : 'Browse events'}</Link></Button>
      </div>
    </Layout>
  );

  const area = areas?.find(n => n.id === event.neighborhood_id || n.slug === event.area);
  const date = eventDate(event.start_time, es, true);
  const time = eventTime(event, es);
  const category = EVENT_CATEGORIES[event.category]?.[es ? 1 : 0] || event.category;
  const price = eventPrice(event, es);
  const url = `/events/${event.slug || event.id}`;
  const ticket = ticketLink(event);
  const map = directions(event);
  const past = !overlaps(event, new Date());
  const description = event.description || event.short_description;
  const virtual = event.location_name === 'Virtual Event';

  return (
    <Layout>
      <SEO title={`${event.title} · ${date}`} description={description || event.title}
        image={event.image_url || undefined} url={url} type="event" noindex={past}
        structuredData={{
          '@context':'https://schema.org', '@type':'Event',
          name:event.title, startDate:event.start_time, endDate:event.end_time || undefined,
          description:description || undefined, image:event.image_url || undefined,
          location:virtual ? {'@type':'VirtualLocation',url:ticket || undefined} :
            {'@type':'Place',name:event.location_name || undefined,address:event.location_address || undefined},
          organizer:event.organizer_name ? {'@type':'Organization',name:event.organizer_name} : undefined,
        }} />
      <article className="container-news py-7 md:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 text-sm font-semibold">
          <Link className="inline-flex items-center gap-2 hover:text-accent" to="/events"><ArrowLeft className="size-4" />{es ? 'Todos los eventos' : 'All events'}</Link>
          <Link className="text-accent hover:underline" to="/events?view=saved">{es ? 'Mi plan' : 'My plans'} →</Link>
        </div>
        <div className="mb-3 mt-7 flex items-center gap-3 text-sm font-bold text-accent">
          <Link to={`/events?category=${encodeURIComponent(event.category)}`} className="hover:underline">{category}</Link>
          {area && <Link className="border-l pl-3 hover:underline" to={`/neighborhoods/${area.slug}`}>{area.name}</Link>}
        </div>
        <h1 className="max-w-5xl break-words font-editorial text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">{event.title}</h1>
        {past && <p className="mt-5 border-l-2 border-accent bg-muted p-4 text-foreground">
          {es ? 'Ya pasó la hora de inicio. ' : 'The scheduled start time has passed. '}
          <Link to="/events" className="font-semibold text-accent underline">{es ? 'Ver próximos eventos' : 'See upcoming events'}</Link>
        </p>}
        <div className="mt-6 grid items-start gap-7 md:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)] md:gap-10">
          <div className="min-w-0">
            {event.image_url && <StoryImage priority src={event.image_url} alt="" className="mb-6 max-h-[510px] w-full rounded-sm bg-muted object-contain" />}
            {description && <p className="whitespace-pre-line break-words text-lg leading-relaxed text-foreground">{description}</p>}
            {event.organizer_name && <p className="mt-4 text-sm">{es ? 'Organización' : 'Organizer'} · {event.organizer_name}</p>}
          </div>
          <aside className="row-start-1 border-t-2 border-primary md:col-start-2">
            <div className="flex gap-4 border-b py-5">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-accent" />
              <div><time dateTime={event.start_time} className="font-semibold">{date}</time><p className="mt-1 text-sm">{time} ET</p></div>
            </div>
            {(event.location_name || event.location_address) && <div className="flex gap-4 border-b py-5">
              <MapPin className="mt-0.5 size-5 shrink-0 text-accent" />
              <div className="min-w-0 break-words">
                {event.location_name && <div className="font-semibold">{event.location_name}</div>}
                {event.location_address && <p className="mt-1 text-sm">{event.location_address}</p>}
                {map && <a href={map} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                  <Navigation className="size-3.5" />{es ? 'Cómo llegar' : 'Get directions'}
                </a>}
              </div>
            </div>}
            {price && <div className="flex items-center gap-4 border-b py-5 font-semibold">
              <Ticket className="size-5 text-accent" />{price}
            </div>}
            <div className="mt-5 flex flex-wrap gap-2">
              {ticket && <Button asChild size="lg" className="w-full bg-accent px-3 hover:bg-accent/90">
                <a href={ticket} target="_blank" rel="noopener noreferrer">
                  {past ? (es ? 'Ver fuente' : 'View original listing') :
                    virtual ? (es ? 'Ir al evento virtual' : 'Open online event') :
                    event.price_type === 'paid' ? (es ? 'Información y entradas' : 'Details and tickets') : (es ? 'Ver información oficial' : 'Visit event website')}
                  <ArrowUpRight />
                </a>
              </Button>}
              {!past && <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="outline" className="h-11 w-full">
                    <CalendarPlus />{es ? 'Añadir al calendario' : 'Add to calendar'}<ChevronDown />
                  </Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuItem asChild><a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer">Google Calendar</a></DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => downloadCalendar([event])}>Apple Calendar / Outlook (.ics)</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <SaveEvent id={event.id} showLabel />
              </>}
              <Button variant="outline" className="h-11" onClick={() => share(event.title, es)}><Share2 />{es ? 'Compartir' : 'Share'}</Button>
            </div>
            {ticket && <p className="mt-3 break-words text-xs">{es ? 'Fuente' : 'Source'} · {new URL(ticket).hostname}</p>}
          </aside>
        </div>
        {!!similar?.length && <section className="mt-12 border-t-2 border-primary pt-5">
          <h2 className="font-editorial text-3xl font-bold">{es ? 'Otros eventos' : 'More events'} · {category}</h2>
          <div className="grid gap-x-8 md:grid-cols-2">{similar.map(e => <EventCard event={e} key={e.id} variant="compact" />)}</div>
        </section>}
      </article>
    </Layout>
  );
}
