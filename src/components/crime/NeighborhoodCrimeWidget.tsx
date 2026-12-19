import { Link } from '@/lib/navigation';
import { useNeighborhoodCrimeStats } from '@/hooks/useCrimeIntegration';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

interface NeighborhoodCrimeWidgetProps {
  neighborhoodId: string;
  neighborhoodName: string;
  className?: string;
}

export function NeighborhoodCrimeWidget({ neighborhoodId, neighborhoodName, className }: NeighborhoodCrimeWidgetProps) {
  const { data } = useNeighborhoodCrimeStats(neighborhoodId);
  const es = useLanguage().language === 'es';
  if (!data?.stats.total) return null;
  return (
    <section className={cn('border-t-2 border-primary py-4', className)}>
      <h3 className="font-editorial text-2xl">{neighborhoodName}</h3>
      <p className="my-2 text-sm">
        {es ? 'Reportes disponibles en los últimos 7 días' : 'Available reports in the last 7 days'} · {data.stats.total}
      </p>
      <Link to={`/crime?neighborhood=${neighborhoodId}`} className="text-accent font-semibold text-sm hover:underline">
        {es ? 'Ver en el mapa' : 'View on map'} →
      </Link>
    </section>
  );
}
