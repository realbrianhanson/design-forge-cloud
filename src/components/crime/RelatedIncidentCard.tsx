import { ArrowUpRight, MapPin } from 'lucide-react';
import { useRelatedCrimeIncident } from '@/hooks/useCrimeIntegration';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

export function RelatedIncidentCard({ incidentId, className }: { incidentId: string; className?: string }) {
  const { data: incident } = useRelatedCrimeIncident(incidentId);
  const es = useLanguage().language === 'es';
  if (!incident?.source_url) return null;
  return (
    <aside className={cn('border-y py-4', className)}>
      <h3 className="flex items-center gap-2 font-medium"><MapPin size={16} />{incident.incident_type}</h3>
      {incident.occurred_at && <p className="my-2 text-sm">{new Date(incident.occurred_at).toLocaleString(es ? 'es-US' : 'en-US', {
        timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short',
      })} ET</p>}
      <a href={incident.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
        {es ? 'Ver el informe original' : 'View original report'} <ArrowUpRight size={15} />
      </a>
    </aside>
  );
}
