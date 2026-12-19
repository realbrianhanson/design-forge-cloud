import { Link } from '@/lib/navigation';
import { ArrowRight, ArrowUpRight, MapPinned } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export function OfficialCrimeMap() {
  const es = useLanguage().language === 'es';
  return (
    <section className="rounded-sm bg-primary p-6 sm:p-8 text-white">
      <MapPinned className="text-teal-300 mb-5" size={30} aria-hidden="true" />
      <h2 className="font-editorial text-3xl tracking-tight leading-tight text-white">
        {es ? 'Mapa de incidentes de Jacksonville' : 'Jacksonville crime map'}
      </h2>
      <p className="text-white/85 text-[15px] mt-3 mb-5 max-w-lg">
        {es
          ? 'La Oficina del Sheriff publica sus mapas de delitos y accidentes en su portal de transparencia. Selecciona el mapa para consultar un área.'
          : 'The Jacksonville Sheriff’s Office publishes crime and crash maps on its transparency portal. Select the map there to explore your area.'}
      </p>
      <a href="https://transparency.jaxsheriff.org/" target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-sm bg-white px-4 py-3 text-primary font-semibold text-sm hover:bg-teal-50">
        {es ? 'Abrir el portal de JSO' : 'Open the JSO portal'} <ArrowUpRight size={16} />
      </a>
    </section>
  );
}

export function SafetyContacts({ hideHurricaneLink = false }: { hideHurricaneLink?: boolean }) {
  const es = useLanguage().language === 'es';
  return (
    <section className="border-t-2 border-primary pt-5">
      <h2 className="font-editorial text-2xl">{es ? 'Contactos locales' : 'Local contacts'}</h2>
      <div className="divide-y mt-3">
        {[
          ['tel:911', es ? 'Emergencias' : 'Emergency', '911'],
          ['tel:+19046300500', es ? 'JSO, sin emergencia' : 'JSO non-emergency', '904-630-0500'],
          ['https://www.jaxsheriff.org/', 'Jacksonville Sheriff’s Office'],
          ['https://www.jaxready.com/alerts/alertjax', es ? 'Avisos de AlertJax' : 'AlertJax notifications'],
        ].map(([href, name, number]) => (
          <a key={href} href={href} target={number ? undefined : '_blank'} rel="noopener noreferrer"
            className="flex justify-between items-center gap-2 py-3 text-sm hover:text-accent">
            {name}
            {number ? <strong className="text-accent whitespace-nowrap">{number}</strong> : <ArrowUpRight size={16} />}
          </a>
        ))}
        {!hideHurricaneLink && <Link to="/weather/hurricane" className="flex items-center justify-between gap-2 py-3 text-sm hover:text-accent">
          {es ? 'Guía para huracanes' : 'Hurricane guide'} <ArrowRight size={16} />
        </Link>}
      </div>
    </section>
  );
}
