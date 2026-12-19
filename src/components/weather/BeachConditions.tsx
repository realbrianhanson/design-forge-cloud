import { ArrowUpRight, Waves } from 'lucide-react';
import { useLanguage } from '@/hooks/useLanguage';

export function BeachConditions({ variant = 'full' }: { variant?: 'compact' | 'full' }) {
  const es = useLanguage().language === 'es';
  return (
    <section className="border-t-2 border-primary pt-4">
      <h2 className="font-editorial text-2xl flex gap-2 items-center">
        <Waves size={20} className="text-accent" /> Jacksonville Beach
      </h2>
      {variant === 'full' && (
        <p className="my-3 text-[15px]">
          {es ? 'Consulta el pronóstico del Servicio Meteorológico Nacional para conocer el oleaje y el riesgo de corrientes de resaca.'
            : 'Check surf height and rip current risk in the National Weather Service forecast for Jacksonville Beach.'}
        </p>
      )}
      <a href="https://forecast.weather.gov/product.php?issuedby=JAX&product=SRF&site=NWS" target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm text-accent font-semibold hover:underline py-2">
        {es ? 'Ver el pronóstico de playa' : 'Open the surf forecast'} <ArrowUpRight size={16} />
      </a>
    </section>
  );
}
