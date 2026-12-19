import { Link } from '@/lib/navigation';
import { ArrowRight, CloudSun, Mail } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import type { Tables } from '@/integrations/supabase/types';
import { categoryName } from '@/lib/publicBusiness';
import { eventDate, eventTime } from '@/lib/eventTime';

interface Props {
  topBusinesses?: Tables<'businesses'>[];
  upcomingEvents?: Tables<'events'>[];
}

export function NeighborhoodSidebar({ topBusinesses, upcomingEvents }: Props) {
  const { language, t } = useLanguage();
  const es = language === 'es';
  return (
    <aside className="min-w-0 space-y-8">
      {!!upcomingEvents?.length && <section className="border-t-2 border-primary">
        <h2 className="py-3 font-editorial text-2xl font-bold">{es ? 'Próximos eventos' : 'Coming up nearby'}</h2>
        {upcomingEvents.map(event => (
          <Link key={event.id} to={`/events/${encodeURIComponent(event.slug || event.id)}`} className="group block border-t py-3">
            <span className="text-xs font-semibold text-accent">{eventDate(event.start_time, es)} · {eventTime(event, es)}</span>
            <h3 className="mt-1 text-base font-semibold leading-tight group-hover:text-accent">{event.title}</h3>
          </Link>
        ))}
      </section>}
      {!!topBusinesses?.length && <section className="border-t-2 border-primary">
        <h2 className="py-3 font-editorial text-2xl font-bold">{es ? 'Negocios cercanos' : 'Nearby businesses'}</h2>
        {topBusinesses.map(place => (
          <Link key={place.id} to={`/businesses/${encodeURIComponent(place.slug)}`} className="group flex items-center justify-between gap-3 border-t py-3">
            <div>
              <h3 className="text-base font-semibold leading-snug group-hover:text-accent">{place.name}</h3>
              <span className="text-sm text-muted-foreground">{categoryName(place.category, es)}</span>
            </div>
            <ArrowRight className="size-4 shrink-0 text-accent" />
          </Link>
        ))}
      </section>}
      <div className="divide-y border-y">
        <Link to="/weather" className="flex items-center gap-3 py-4 text-sm font-semibold hover:text-accent">
          <CloudSun className="size-5 text-accent" />{t.weather.viewForecast}
        </Link>
        <Link to="/newsletter" className="flex items-center gap-3 py-4 text-sm font-semibold hover:text-accent">
          <Mail className="size-5 text-accent" />{es ? 'Recibe el boletín' : 'Get the newsletter'}
        </Link>
      </div>
    </aside>
  );
}
