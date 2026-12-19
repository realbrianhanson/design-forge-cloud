import { ArrowUpRight, Pin } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { StoryImage } from '@/components/StoryImage';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import { neighborhoodDescription, type LocalHeadline } from '@/hooks/useNeighborhoods';
import type { Tables } from '@/integrations/supabase/types';
import { cleanStoryText, storyDate } from '@/lib/storyPresentation';

interface Props {
  neighborhood: Tables<'neighborhoods'>;
  headline?: LocalHeadline;
  loading: boolean;
  pinned: boolean;
  onPin: () => void;
}

export function NeighborhoodCard({ neighborhood, headline, loading, pinned, onPin }: Props) {
  const { language, t } = useLanguage();
  const es = language === 'es';
  const path = '/neighborhoods/' + encodeURIComponent(neighborhood.slug);
  const pinAction = pinned ? (es ? 'Desfijar' : 'Unpin') : (es ? 'Fijar en este dispositivo' : 'Pin on this device');
  return (
    <article className="flex min-w-0 flex-col border-t border-primary pb-3 pt-4">
      <div className="flex items-start justify-between gap-2">
        <Link to={path} className="group">
          <h2 className="font-editorial text-[1.7rem] font-bold leading-tight tracking-tight group-hover:text-accent">
            {neighborhood.name} <ArrowUpRight className="inline h-4 w-4 align-middle text-accent" />
          </h2>
          <span className="text-xs font-medium tracking-wide text-muted-foreground">{neighborhood.zip_codes?.join(' · ')}</span>
        </Link>
        <button type="button" aria-pressed={pinned} aria-label={`${pinAction} · ${neighborhood.name}`} title={pinAction} onClick={onPin}
          className="-mr-2 -mt-1.5 shrink-0 rounded-sm p-3 text-muted-foreground hover:bg-muted aria-pressed:text-accent">
          <Pin className="size-[18px]" fill={pinned ? 'currentColor' : 'none'} />
        </button>
      </div>
      {loading ? <Skeleton className="my-4 h-24" /> : headline ? (
        <Link className="group my-4 flex items-start gap-3" to={`/news/${encodeURIComponent(headline.slug || headline.id)}`}>
          {headline.image_url && <StoryImage src={headline.image_url} alt="" className="size-[5.25rem] shrink-0 rounded-sm object-cover" />}
          <div className="min-w-0">
            <span className="mb-1 block text-xs font-medium text-accent">{storyDate(headline.published_at, language)}</span>
            <h3 className="line-clamp-3 text-base font-semibold leading-tight group-hover:underline">{cleanStoryText(headline.title)}</h3>
          </div>
        </Link>
      ) : (
        <p className="my-4 line-clamp-3 text-sm">{neighborhoodDescription(neighborhood, language)}</p>
      )}
      <div className="mt-auto flex flex-wrap gap-x-5 border-t pt-2 text-sm font-semibold">
        {[['news', t.nav.news], ['events', t.nav.events], ['businesses', t.nav.businesses]].map(([tab, label]) => (
          <Link key={tab} to={`${path}?tab=${tab}`} className="py-1.5 hover:text-accent hover:underline">{label}</Link>
        ))}
      </div>
    </article>
  );
}

export function NeighborhoodCardSkeleton() {
  return <div className="space-y-4 border-t pt-4" aria-hidden>
    <Skeleton className="h-7 w-1/2" /><Skeleton className="h-24" /><Skeleton className="h-4 w-2/3" />
  </div>;
}
