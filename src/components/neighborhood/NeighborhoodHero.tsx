import { Link } from '@/lib/navigation';
import { ArrowLeft } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { neighborhoodDescription } from '@/hooks/useNeighborhoods';
import { useLanguage } from '@/hooks/useLanguage';
import type { Tables } from '@/integrations/supabase/types';
import { NeighborhoodSelector } from './NeighborhoodSelector';

export function NeighborhoodHero({ neighborhood }: { neighborhood: Tables<'neighborhoods'> }) {
  const { t, language } = useLanguage();
  const description = neighborhoodDescription(neighborhood, language);
  return (
    <header className="mb-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/neighborhoods" className="flex items-center gap-2 py-2 text-sm font-semibold text-accent hover:underline">
          <ArrowLeft className="size-4" />{t.nav.neighborhoods}
        </Link>
        <NeighborhoodSelector currentSlug={neighborhood.slug} />
      </div>
      <h1 className="font-editorial text-4xl font-bold tracking-tight sm:text-6xl">{neighborhood.name}</h1>
      {description && <p className="mt-3 max-w-3xl text-base leading-relaxed sm:text-lg">{description}</p>}
      {!!neighborhood.zip_codes?.length && <div className="mt-3 text-sm font-medium tracking-wide text-muted-foreground">ZIP · {neighborhood.zip_codes.join(' · ')}</div>}
    </header>
  );
}

export function NeighborhoodHeroSkeleton() {
  return <div aria-hidden className="my-8 space-y-4">
    <Skeleton className="h-6 w-40" /><Skeleton className="h-12 w-2/3" /><Skeleton className="h-5 w-full" />
  </div>;
}
