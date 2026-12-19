import { useDailyCrimeDigest } from '@/hooks/useCrimeIntegration';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

export function DailyCrimeDigest({ date, className }: { date?: Date; className?: string }) {
  const { data } = useDailyCrimeDigest(date);
  const es = useLanguage().language === 'es';
  if (!data?.total) return null;

  return (
    <section className={cn('border-t-2 border-primary pt-4', className)}>
      <h2 className="font-editorial text-2xl">{es ? 'Reportes disponibles' : 'Available reports'}</h2>
      <p className="mt-1 text-sm">{data.date.toLocaleDateString(es ? 'es-US' : 'en-US', {
        timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric',
      })}</p>
      <dl className="mt-4 divide-y text-sm">
        {[
          [es ? 'Violencia' : 'Violent', data.violent],
          [es ? 'Propiedad' : 'Property', data.property],
          [es ? 'Otros' : 'Other', data.other],
        ].map(([label, count]) => (
          <div key={label} className="flex justify-between py-2"><dt>{label}</dt><dd className="font-semibold">{count}</dd></div>
        ))}
      </dl>
    </section>
  );
}
