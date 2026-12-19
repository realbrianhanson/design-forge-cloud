import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import type { EventRow } from '@/lib/eventTime';
import { EventCard } from './EventCard';

export function FeaturedEventsCarousel({events}: { events: EventRow[] }) {
  const [index, setIndex] = useState(0);
  const es = useLanguage().language === 'es';
  if (!events.length) return null;
  const current = index % events.length;
  return (
    <section className="mb-7">
      <div className="flex items-center justify-between">
        <h2 className="font-editorial text-2xl font-bold">{es ? 'Destacados' : 'Featured events'}</h2>
        {events.length > 1 && (
          <div className="flex items-center gap-2 text-sm tabular-nums">
            <Button aria-label={es ? 'Anterior' : 'Previous event'} variant="outline" size="icon"
              onClick={() => setIndex((current + events.length - 1) % events.length)}><ChevronLeft /></Button>
            {current + 1} / {events.length}
            <Button aria-label={es ? 'Siguiente' : 'Next event'} variant="outline" size="icon"
              onClick={() => setIndex((current + 1) % events.length)}><ChevronRight /></Button>
          </div>
        )}
      </div>
      <div aria-live="polite"><EventCard event={events[current]} variant="featured" /></div>
    </section>
  );
}
