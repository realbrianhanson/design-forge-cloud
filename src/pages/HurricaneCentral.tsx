import { useEffect, useState } from 'react';
import { Link } from '@/lib/navigation';
import { ArrowLeft, ArrowUpRight, Radio } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Layout } from '@/components/layout/Layout';
import { AlertNotice } from '@/components/weather/WeatherWidget';
import { useWeatherAlerts } from '@/hooks/useWeather';
import { useLanguage } from '@/hooks/useLanguage';
import { SafetyContacts } from '@/components/crime/SafetyResources';

const checklist = [
  ['water', 'Drinking water', 'Agua potable'],
  ['food', 'Shelf-stable food and a manual can opener', 'Alimentos no perecederos y abrelatas manual'],
  ['firstaid', 'First aid kit and medications', 'Botiquín y medicamentos'],
  ['light', 'Flashlights and spare batteries', 'Linternas y pilas de repuesto'],
  ['radio', 'Battery-powered weather radio', 'Radio meteorológica a pilas'],
  ['power', 'Phone chargers and power banks', 'Cargadores y baterías externas'],
  ['documents', 'Copies of ID and insurance documents', 'Copias de documentos de identidad y seguros'],
  ['contacts', 'Emergency contacts and a family meeting place', 'Contactos de emergencia y lugar de reunión familiar'],
  ['plan', 'Evacuation zone and route', 'Zona y ruta de evacuación'],
  ['personal', 'Supplies for children and pets, if needed', 'Artículos para niños y mascotas, si se necesitan'],
];
const storageKey = '904news.storm-kit.v1';

function StormKit({ es }: { es: boolean }) {
  const [checked, setChecked] = useState<string[]>([]);
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(stored)) setChecked(checklist.map(([id]) => id).filter(id => stored.includes(id)));
    } catch {
      setSaved(false);
    }
  }, []);
  function toggle(id: string) {
    const next = checked.includes(id) ? checked.filter(value => value !== id) : [...checked, id];
    setChecked(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  return (
    <section className="border-t-2 border-primary pt-5">
      <div className="flex justify-between gap-4 items-center">
        <h2 className="font-editorial tracking-tight text-3xl">{es ? 'Lista de preparación' : 'Storm checklist'}</h2>
        <span className="font-semibold tabular-nums text-accent" aria-live="polite">{checked.length}/{checklist.length}</span>
      </div>
      <p className="my-3 text-sm" role="status">
        {saved === false
          ? (es ? 'El progreso solo durará esta sesión.' : 'This browser couldn’t save your progress.')
          : saved
            ? (es ? 'Progreso guardado en este navegador.' : 'Progress saved in this browser.')
            : (es ? 'Marca los artículos que ya tienes.' : 'Check off what you’ve prepared. Your list stays on this device.')}
      </p>
      <div className="h-1 bg-muted overflow-hidden mb-3">
        <div className="h-full bg-accent" style={{ width: checked.length * 100 / checklist.length + '%' }} />
      </div>
      <div className="divide-y">
        {checklist.map(([id, enLabel, esLabel]) => (
          <label key={id} className="flex gap-3 py-3 items-center min-h-12 cursor-pointer hover:text-accent">
            <input type="checkbox" checked={checked.includes(id)} onChange={() => toggle(id)} className="size-5 shrink-0 accent-teal-700" />
            <span className={checked.includes(id) ? 'text-muted-foreground line-through' : ''}>{es ? esLabel : enLabel}</span>
          </label>
        ))}
      </div>
      <a href="https://www.jaxready.com/Preparedness/Family-Preparedness/Emergency-Supply-Kit" target="_blank" rel="noopener noreferrer"
        className="inline-flex gap-2 items-center text-sm font-semibold text-accent hover:underline mt-5">
        {es ? 'Lista completa de JaxReady' : 'See the full JaxReady supply list'} <ArrowUpRight size={16} />
      </a>
    </section>
  );
}

export default function HurricaneCentral() {
  const es = useLanguage().language === 'es';
  const { data: alerts } = useWeatherAlerts();
  const tropicalAlerts = alerts?.filter(alert => /hurricane|tropical|storm surge/i.test(alert.event)) || [];
  const title = es ? 'Guía para huracanes' : 'Hurricane guide';

  return (
    <Layout>
      <SEO title={title} url="/weather/hurricane" description="Find Jacksonville evacuation zones, shelters, Atlantic storm tracking and a storm supply checklist." />
      <div className="container-news py-8 md:py-12">
        <Link to="/weather" className="inline-flex gap-2 items-center text-accent font-medium text-sm hover:underline mb-4">
          <ArrowLeft size={16} /> {es ? 'Clima de Jacksonville' : 'Jacksonville weather'}
        </Link>
        <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight border-b-2 border-primary pb-5 mb-6">{title}</h1>
        {tropicalAlerts.length > 0 && <div className="mb-6 space-y-4">
          {tropicalAlerts.map(alert => <AlertNotice key={alert.id} alert={alert} />)}
        </div>}
        <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(310px,1fr)]">
          <div className="space-y-8">
            <section className="p-6 md:p-8 bg-primary text-white rounded-sm">
              <h2 className="font-editorial text-3xl text-white leading-tight">{es ? 'Zonas de evacuación de Duval' : 'Duval evacuation zones'}</h2>
              <p className="text-white/85 my-4 text-[15px]">
                {es ? 'Busca tu dirección en JaxReady. Consulta las órdenes locales y confirma que el refugio esté abierto antes de salir.'
                  : 'Look up your address on JaxReady, follow local evacuation orders and confirm a shelter is open before you go.'}
              </p>
              <div className="flex flex-wrap gap-3">
                {[
                  ['https://www.jaxready.com/alerts/evacuation-zones', es ? 'Buscar mi zona' : 'Find my zone'],
                  ['https://www.jaxready.com/alerts/shelters', es ? 'Consultar refugios' : 'Check shelters'],
                ].map(([href, label]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="flex gap-2 items-center rounded-sm px-4 py-3 bg-white text-primary hover:bg-teal-50 text-sm font-semibold">{label}<ArrowUpRight size={15} /></a>
                ))}
              </div>
            </section>
            <StormKit es={es} />
          </div>
          <aside className="space-y-8 lg:border-l lg:pl-8">
            <section>
              <h2 className="font-editorial text-2xl">{es ? 'Seguimiento de tormentas' : 'Storm tracking'}</h2>
              <div className="divide-y mt-2">
                {[
                  ['https://www.nhc.noaa.gov/', 'National Hurricane Center'],
                  ['https://www.nhc.noaa.gov/gtwo.php?basin=atl&fdays=7', es ? 'Pronóstico del Atlántico a 7 días' : 'Seven-day Atlantic outlook'],
                  ['https://www.weather.gov/jax/', es ? 'Avisos locales del NWS' : 'NWS Jacksonville warnings'],
                  ['https://www.jaxready.com/', es ? 'Avisos de JaxReady' : 'JaxReady updates'],
                  ['https://www.jea.com/outages/', es ? 'Cortes de luz de JEA' : 'JEA power outages'],
                ].map(([href, label]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                    className="flex justify-between items-center gap-2 py-3 text-sm hover:text-accent">{label}<ArrowUpRight size={16} /></a>
                ))}
              </div>
            </section>
            <SafetyContacts hideHurricaneLink />
            <section className="border-t-2 border-primary pt-5">
              <h2 className="font-editorial text-2xl inline-flex gap-2 items-center"><Radio size={20} className="text-accent" /> NOAA Weather Radio</h2>
              <a href="https://www.weather.gov/jax/nwr_transmitters" target="_blank" rel="noopener noreferrer" className="flex gap-2 items-center text-accent font-semibold mt-3 text-sm hover:underline">
                KHB-39 · 162.550 MHz <ArrowUpRight size={16} />
              </a>
            </section>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
