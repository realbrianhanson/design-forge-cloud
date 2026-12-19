import { Link } from '@/lib/navigation';
import { ArrowUpRight, Building2, CalendarDays, MapPin, Newspaper } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';
import { getResultPath, useSearchLabels, type SearchResult, type SearchResultType } from '@/hooks/useSearch';
import { StoryImage } from '@/components/StoryImage';
import { cleanStoryText, storyCategory } from '@/lib/storyPresentation';
import { categoryName } from '@/lib/publicBusiness';
import { cn } from '@/lib/utils';

const icons = { article: Newspaper, event: CalendarDays, business: Building2, neighborhood: MapPin };

function highlight(text: string, query: string) {
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return text;
  return text.split(new RegExp(`(${escaped})`, 'gi')).map((part, i) =>
    i % 2 ? <mark key={i} className="bg-accent/15 text-inherit">{part}</mark> : part
  );
}

interface ResultProps {
  result: SearchResult;
  query: string;
  compact?: boolean;
  index?: number;
  active?: boolean;
  onClose?: () => void;
}

export function ResultLink({ result, query, compact, active, index, onClose }: ResultProps) {
  const { language } = useLanguage();
  const labels = useSearchLabels();
  const Icon = icons[result.type];
  const date = result.date && Number.isFinite(Date.parse(result.date))
    ? new Intl.DateTimeFormat(language === 'es' ? 'es-US' : 'en-US', {
        timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric',
        ...(result.type === 'event' && { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }),
      }).format(new Date(result.date))
    : '';
  return (
    <Link
      to={getResultPath(result)}
      id={compact ? `search-hit-${index}` : undefined}
      onClick={onClose}
      className={cn('group flex min-w-0 items-start gap-3 py-5 sm:gap-5', compact && 'px-4 py-3 hover:bg-muted sm:gap-3', active && 'bg-accent/10')}
    >
      {compact ? (
        <Icon aria-hidden className="mt-1 h-4 w-4 shrink-0 text-accent" />
      ) : result.image_url && (
        <StoryImage src={result.image_url} alt="" className="h-16 w-20 shrink-0 rounded-sm object-cover sm:h-28 sm:w-40" />
      )}
      <div className="min-w-0 grow break-words">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {compact && <span className="font-semibold text-accent">{labels[result.type]}</span>}
          {date && <time dateTime={result.date || undefined}>{date}</time>}
          {!compact && result.category && <span className="font-medium text-accent">{result.type === 'article' ? storyCategory(result.category, language) : categoryName(result.category, language === 'es')}</span>}
        </div>
        <div className={cn('mt-1 font-editorial text-xl font-bold leading-tight tracking-tight text-primary group-hover:text-accent sm:text-2xl', compact && 'line-clamp-2 text-lg sm:text-xl')}>
          {highlight(cleanStoryText(result.title), query)}
        </div>
        {!compact && result.excerpt && (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{highlight(cleanStoryText(result.excerpt), query)}</p>
        )}
        {result.location && <span className="mt-1 block truncate text-xs text-muted-foreground">{result.location}</span>}
      </div>
      <ArrowUpRight aria-hidden className="hidden h-4 w-4 shrink-0 text-muted-foreground group-hover:text-accent sm:block" />
    </Link>
  );
}

export function BrowseLinks({ onClose }: { onClose?: () => void }) {
  const { language, t } = useLanguage();
  return (
    <section className="py-5">
      <h2 className="mb-4 font-editorial text-xl font-bold">{language === 'es' ? 'Explora Jacksonville' : 'Explore Jacksonville'}</h2>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {[
          { to: '/news', title: t.nav.news, Icon: Newspaper },
          { to: '/events', title: t.nav.events, Icon: CalendarDays },
          { to: '/businesses', title: t.nav.businesses, Icon: Building2 },
          { to: '/neighborhoods', title: t.nav.neighborhoods, Icon: MapPin },
        ].map(({ to, title, Icon }) => (
          <Link key={to} onClick={onClose} to={to} className="flex items-center gap-2 border-t py-3 text-sm font-medium hover:text-accent">
            <Icon aria-hidden className="h-4 w-4 text-accent" />{title}<ArrowUpRight aria-hidden className="ml-auto h-4 w-4" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function PartialSearchError({ types, retry, busy }: { types: SearchResultType[]; retry: () => void; busy: boolean }) {
  const labels = useSearchLabels();
  const { language } = useLanguage();
  if (!types.length) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-muted p-4 text-sm text-foreground">
      <span>{language === 'es' ? 'No se pudo buscar en' : 'Couldn’t search'} {types.map(type => labels[type]).join(', ')}.</span>
      <button type="button" onClick={retry} disabled={busy} className="font-semibold text-accent underline">{language === 'es' ? 'Reintentar' : 'Try again'}</button>
    </div>
  );
}
