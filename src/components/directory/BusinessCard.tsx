import { Link, useLocation, useNavigate } from '@/lib/navigation';
import { ArrowUpRight, BadgeCheck, Bookmark, MapPin, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import { useSavedStories } from '@/hooks/useSavedStories';
import { businessAddress, categoryName, mapsUrl, type Business } from '@/lib/publicBusiness';
import { cn } from '@/lib/utils';

export function SaveBusiness({ business, showLabel = false, deviceOnly = false }: { business: Business; showLabel?: boolean; deviceOnly?: boolean }) {
  const { ids, account, loading, pending, error, retry, change } = useSavedStories(deviceOnly, 'business');
  const es = useLanguage().language === 'es';
  const navigate = useNavigate();
  const saved = ids.includes(business.id);
  const action = error ? (es ? 'Reintentar' : 'Retry')
    : saved ? (es ? 'Quitar de guardados' : 'Remove from saved') : (es ? 'Guardar' : 'Save');
  async function toggle() {
    if (error) return retry();
    try {
      await change({ id: business.id, saved: !saved });
      if (saved) toast.success(es ? 'Negocio eliminado de guardados' : 'Removed from saved places');
      else toast.success(account ? (es ? 'Guardado en tu cuenta' : 'Saved to your account')
        : (es ? 'Guardado en este dispositivo' : 'Saved on this device'), {
        action: { label: es ? 'Ver guardados' : 'View saved', onClick: () => navigate('/businesses?saved=1') },
      });
    } catch {
      toast.error(es ? 'No se pudo guardar el cambio.' : 'Could not update your saved places.');
    }
  }
  return (
    <button
      type="button"
      className={cn('inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-md hover:text-accent hover:bg-muted',
        showLabel && 'border px-4 text-sm font-medium', saved && 'text-accent')}
      aria-label={`${action} · ${business.name}`}
      title={action} aria-pressed={saved} disabled={pending || loading} onClick={toggle}
    >
      <Bookmark className="size-[18px]" fill={saved ? 'currentColor' : 'none'} />
      {showLabel && (saved && !error ? (es ? 'Guardado' : 'Saved') : action)}
    </button>
  );
}

export function BusinessRating({ business }: { business: Business }) {
  const es = useLanguage().language === 'es';
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">
      {business.rating != null && (
        <span className="inline-flex items-center gap-1 font-semibold text-primary">
          <Star className="size-4 fill-amber-400 text-amber-600" aria-hidden />
          {Number(business.rating).toFixed(1)}
          <span className="sr-only">{es ? 'de 5' : 'out of 5'}</span>
        </span>
      )}
      {!!business.review_count && (
        <span className="text-muted-foreground">
          {business.review_count.toLocaleString(es ? 'es-US' : 'en-US')} {es
            ? (business.review_count === 1 ? 'reseña' : 'reseñas')
            : (business.review_count === 1 ? 'review' : 'reviews')}
        </span>
      )}
      {!!business.price_level && <span className="font-medium">{'$'.repeat(Math.min(4, Math.max(0, business.price_level)))}</span>}
    </div>
  );
}

export function BusinessCard({ business, neighborhoodName, deviceOnly }: { business: Business; neighborhoodName?: string; deviceOnly?: boolean }) {
  const es = useLanguage().language === 'es';
  const location = useLocation();
  const place = [business.address, business.city, business.zip_code].filter(Boolean).join(', ') || neighborhoodName;
  return (
    <article className="border-t py-5 min-w-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-accent">
            {categoryName(business.category, es)}
            {business.verified && <BadgeCheck className="size-4" aria-label={es ? 'Verificado' : 'Verified'} />}
            {business.is_featured && <span className="text-muted-foreground">· {es ? 'Destacado' : 'Featured'}</span>}
          </p>
          <h3 className="font-editorial text-[1.45rem] font-bold leading-tight tracking-tight mt-1 mb-2 break-words">
            <Link state={location.pathname === "/businesses" ? { directory: location.pathname + location.search } : undefined} to={`/businesses/${encodeURIComponent(business.slug || business.id)}`} className="hover:text-accent hover:underline underline-offset-4">
              {business.name}
            </Link>
          </h3>
          <BusinessRating business={business} />
        </div>
        <SaveBusiness business={business} deviceOnly={deviceOnly} />
      </div>
      {place && (
        <a href={mapsUrl(business)} target="_blank" rel="noopener noreferrer" title={businessAddress(business)}
          className="mt-2 inline-flex gap-1.5 items-start text-sm text-muted-foreground hover:text-accent hover:underline">
          <MapPin className="size-4 shrink-0 mt-0.5" /><span>{place}<ArrowUpRight className="inline size-3.5 ml-1" /></span>
        </a>
      )}
    </article>
  );
}

export const BusinessCardSkeleton = () => (
  <div className="space-y-3 border-t py-5">
    <Skeleton className="h-3 w-24" /><Skeleton className="h-6 w-3/4" />
    <Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" />
  </div>
);
