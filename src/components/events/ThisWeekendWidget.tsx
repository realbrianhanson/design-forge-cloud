import { Link } from '@/lib/navigation';
import { useLanguage } from '@/hooks/useLanguage';
import { getDateRange, overlaps, type EventRow } from '@/lib/eventTime';
import { EventCard, EventCardSkeleton } from './EventCard';

export function ThisWeekendWidget({events, isLoading}: {events: EventRow[]; isLoading?: boolean}) {
  const es = useLanguage().language === 'es';
  const { start, until } = getDateRange('weekend');
  const weekend = events.filter(e => overlaps(e, start, until)).slice(0, 5);
  return (
    <section>
      <h3 className="font-editorial text-2xl font-bold">{es ? 'Este fin de semana' : 'This weekend in Jax'}</h3>
      {isLoading ? <EventCardSkeleton variant="compact" /> :
        weekend.map(e => <EventCard key={e.id} event={e} variant="compact" />)}
      <Link className="mt-4 inline-block text-sm font-semibold text-accent" to="/events?date=weekend">
        {es ? 'Ver el calendario' : 'Browse the weekend calendar'} →
      </Link>
    </section>
  );
}
