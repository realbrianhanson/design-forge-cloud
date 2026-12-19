import { useState } from 'react';
import { Link, useSearchParams } from '@/lib/navigation';
import { ArrowRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CrimeMap } from '@/components/crime/CrimeMap';
import { CrimeFilters } from '@/components/crime/CrimeFilters';
import { CrimeStatsBar } from '@/components/crime/CrimeStatsBar';
import { CrimeList } from '@/components/crime/CrimeList';
import { OfficialCrimeMap, SafetyContacts } from '@/components/crime/SafetyResources';
import { useCrimeIncidents, displayedStats, useCrimeIncidentTypes, CrimeFilters as Filters } from '@/hooks/useCrimeData';
import { useLanguage } from '@/hooks/useLanguage';

const defaults: Filters = {
  dateRange: 'week', categories: ['violent', 'property', 'other'], incidentTypes: [],
};

export default function CrimeMapPage() {
  const es = useLanguage().language === 'es';
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => ({
    ...defaults, neighborhoodId: params.get('neighborhood') || undefined,
  }));
  const [selected, setSelected] = useState(params.get('incident'));
  const reports = useCrimeIncidents(filters);
  const types = useCrimeIncidentTypes();
  const incidents = reports.data ?? [];
  const available = !!types.data?.length || !!incidents.length;
  const isMapped = incidents.some(row => row.latitude && row.longitude);
  const title = es ? 'Mapas y reportes' : 'Crime maps and reports';

  return (
    <Layout>
      <SEO title={title} description="Find the Jacksonville Sheriff’s Office crime and crash maps, local contacts, and related safety news." url="/crime" />
      <div className="container-news py-8 md:py-12">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-primary pb-5 mb-6">
          <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight">{title}</h1>
          <Link to="/news/crime" className="inline-flex items-center gap-2 font-semibold text-accent text-sm hover:underline">
            {es ? 'Noticias de seguridad' : 'Crime and safety news'} <ArrowRight size={16} />
          </Link>
        </header>
        <div className="grid lg:grid-cols-[2fr_1fr] gap-8 lg:gap-12">
          <div>
            <OfficialCrimeMap />
            {reports.isLoading ? <Skeleton className="h-6 mt-5 w-3/4" /> : reports.isError ? (
              <div role="status" className="mt-4">
                <p>{es ? 'No se pudieron cargar los reportes.' : 'The local reports could not be loaded.'}</p>
                <Button variant="outline" className="mt-2" onClick={() => reports.refetch()}>{es ? 'Reintentar' : 'Try again'}</Button>
              </div>
            ) : !available && (
              <p role="status" className="text-sm mt-4 max-w-xl">
                {es
                  ? '904News no dispone de reportes recientes con fuente. Consulta el portal de JSO para ver los datos oficiales.'
                  : '904News has no recent sourced incident records to map. Use the JSO portal for official reports.'}
              </p>
            )}
          </div>
          <SafetyContacts />
        </div>
        {available && (
          <section className="grid md:grid-cols-[260px_minmax(0,1fr)] gap-6 pt-8 mt-8 border-t">
            <CrimeFilters filters={filters} onFiltersChange={setFilters} incidentTypes={types.data ?? []} />
            <div className="min-w-0">
              <CrimeStatsBar stats={incidents.length ? displayedStats(incidents) : undefined} isLoading={reports.isLoading} />
              {isMapped && (
                <div className="h-[420px] my-5 relative isolate">
                  <CrimeMap incidents={incidents} selectedIncident={incidents.find(row => row.id === selected)}
                    onIncidentClick={row => setSelected(row.id)} />
                </div>
              )}
              <CrimeList incidents={incidents} isLoading={reports.isLoading} selectedId={selected ?? undefined}
                onIncidentClick={row => setSelected(row.id)} className="max-h-[420px] overflow-y-auto mt-5" />
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
