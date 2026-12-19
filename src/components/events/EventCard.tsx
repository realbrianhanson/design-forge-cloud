import { useState } from 'react';
import { Link } from '@/lib/navigation';
import { Clock, MapPin } from 'lucide-react';
import { StoryImage } from '@/components/StoryImage';
import { Skeleton } from '@/components/ui/skeleton';
import { SaveEvent } from './SaveEvent';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';
import { EVENT_CATEGORIES, eventDate, eventPrice, eventTime, EASTERN, type EventRow } from '@/lib/eventTime';

interface EventCardProps {
  event: EventRow;
  variant?: 'horizontal' | 'compact' | 'featured';
  showStartDate?: boolean;
}

export const EventCard = ({ event, variant = 'horizontal', showStartDate = false }: EventCardProps) => {
  const es = useLanguage().language === 'es';
  const [failed, setFailed] = useState(false);
  const price = eventPrice(event, es);
  const compact = variant === 'compact';
  const date = new Date(event.start_time);
  return (
    <article className="flex gap-1 border-b py-5 sm:gap-2">
      <Link to={`/events/${event.slug || event.id}`} className="group flex min-w-0 flex-1 items-start gap-3 sm:gap-6">
        {!compact && (event.image_url && !failed ? (
          <div className="aspect-square w-[25%] max-w-52 shrink-0 overflow-hidden rounded-sm sm:aspect-[3/2] sm:w-1/5">
            <StoryImage src={event.image_url} alt="" onError={() => setFailed(true)} className="size-full object-cover transition-transform group-hover:scale-105" />
          </div>
        ) : (
          <div className="flex aspect-square w-[25%] max-w-52 shrink-0 flex-col items-center justify-center rounded-sm bg-accent/10 text-accent sm:aspect-[3/2] sm:w-1/5">
            <span className="text-xs font-bold uppercase tracking-widest">{date.toLocaleDateString(es ? 'es-US' : 'en-US', {month:'short', timeZone: EASTERN})}</span>
            <span className="font-editorial text-4xl font-bold">{date.toLocaleDateString('en-US',{day:'numeric', timeZone:EASTERN})}</span>
          </div>
        ))}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-accent">
            <span>{EVENT_CATEGORIES[event.category]?.[es ? 1 : 0] || event.category}</span>
            {price && <span className="border-l pl-3 text-foreground">{price}</span>}
            {event.is_featured && <span className="border-l pl-3">{es ? 'Destacado' : 'Featured'}</span>}
          </div>
          <h3 className={cn('break-words font-editorial font-bold leading-tight tracking-tight group-hover:text-accent', compact ? 'text-xl' : 'text-[1.3rem] sm:text-2xl md:text-[1.75rem]')}>{event.title}</h3>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <time dateTime={event.start_time} className="flex items-center gap-1.5">
              <Clock className="size-3.5 shrink-0" />
              {(showStartDate || compact || variant === 'featured') && eventDate(event.start_time, es) + ' · '}{eventTime(event, es)} ET
            </time>
            {event.location_name && <span className="flex items-center gap-1.5"><MapPin className="size-3.5 shrink-0" />{event.location_name}</span>}
          </div>
          {!compact && event.short_description && <p className="mt-2 hidden text-sm leading-relaxed md:line-clamp-2">{event.short_description}</p>}
        </div>
      </Link>
      <SaveEvent id={event.id} />
    </article>
  );
};

export const EventCardSkeleton = ({ variant = 'horizontal' }: { variant?: 'horizontal' | 'compact' }) => (
  <div className="flex gap-6 border-b py-5">
    {variant !== 'compact' && <Skeleton className="hidden aspect-[3/2] w-1/5 max-w-52 sm:block" />}
    <div className="flex-1 space-y-3">
      <Skeleton className="h-3 w-1/4" /><Skeleton className="h-7 w-2/3" /><Skeleton className="h-4 w-1/2" />
    </div>
  </div>
);
