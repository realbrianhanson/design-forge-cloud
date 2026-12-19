import { CrimeStats } from '@/hooks/useCrimeData';
import { Skeleton } from '@/components/ui/skeleton';

export function CrimeStatsBar({ stats, isLoading }: { stats?: CrimeStats; isLoading?: boolean }) {
  if (isLoading) return <Skeleton className="h-12 w-full" />;
  if (!stats) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
      <strong>{stats.total.toLocaleString()} reports shown</strong>
      {(['violent', 'property', 'other'] as const).map(key => (
        <span key={key} className="capitalize">{key} · {stats[key]}</span>
      ))}
      {stats.total >= 1000 && <p className="w-full text-sm">Showing the latest 1,000 matching reports.</p>}
    </div>
  );
}
