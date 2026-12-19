import { useNavigate, useSearchParams } from '@/lib/navigation';
import { useNeighborhoods } from '@/hooks/useNeighborhoods';
import { useLanguage } from '@/hooks/useLanguage';

export function NeighborhoodSelector({ currentSlug }: { currentSlug?: string }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { language } = useLanguage();
  const { data: neighborhoods } = useNeighborhoods();
  if (!neighborhoods?.length) return null;
  return (
    <select
      aria-label={language === 'es' ? 'Cambiar de barrio' : 'Switch neighborhood'}
      value={currentSlug}
      onChange={e => navigate({ pathname: '/neighborhoods/' + encodeURIComponent(e.target.value), search: params.toString() })}
      className="max-w-full rounded-sm border bg-background px-2 py-2 text-sm font-medium hover:border-accent"
    >
      {[...neighborhoods].sort((a, b) => a.name.localeCompare(b.name)).map(item => (
        <option key={item.id} value={item.slug}>{item.name}</option>
      ))}
    </select>
  );
}
