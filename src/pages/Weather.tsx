import { useEffect, useState } from 'react';
import { Link } from '@/lib/navigation';
import { ArrowRight, ArrowUpRight, Radio } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Layout } from '@/components/layout/Layout';
import { WeatherWidget } from '@/components/weather/WeatherWidget';
import { BeachConditions } from '@/components/weather/BeachConditions';
import { useLanguage } from '@/hooks/useLanguage';

function Radar({ es }: { es: boolean }) {
  const [stamp, setStamp] = useState('');
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      setFailure(false);
      setStamp('?t=' + Math.floor(Date.now() / 300000));
    }, 300000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <section>
      <h2 className="font-editorial text-2xl flex gap-2 items-center">
        <Radio size={20} className="text-accent" />{es ? 'Radar local' : 'Local radar'}
      </h2>
      {!failure && (
        <img loading="lazy" alt="KJAX radar" className="mt-4 w-full rounded-sm bg-muted"
          src={`https://radar.weather.gov/ridge/standard/KJAX_loop.gif${stamp}`} onError={() => setFailure(true)} />
      )}
      <a href="https://radar.weather.gov/station/kjax/standard" target="_blank" rel="noopener noreferrer"
        className="inline-flex gap-2 items-center text-accent font-semibold text-sm hover:underline mt-4">
        {es ? 'Abrir radar interactivo' : 'Open interactive radar'} <ArrowUpRight size={16} />
      </a>
    </section>
  );
}

export default function Weather() {
  const es = useLanguage().language === 'es';
  const title = es ? 'Clima de Jacksonville' : 'Jacksonville weather';
  return (
    <Layout>
      <SEO title={title} url="/weather" description="Jacksonville conditions, daily forecasts, local radar and surf reports from the National Weather Service." />
      <div className="container-news py-8 md:py-12">
        <header className="flex items-end justify-between flex-wrap gap-4 border-b-2 border-primary pb-5 mb-6">
          <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight">{title}</h1>
          <Link to="/weather/hurricane" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline">
            {es ? 'Guía para huracanes' : 'Hurricane guide'} <ArrowRight size={16} />
          </Link>
        </header>
        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] gap-10">
          <WeatherWidget variant="hero" />
          <aside className="space-y-8 lg:border-l lg:pl-8">
            <Radar es={es} />
            <BeachConditions />
            <section className="border-t-2 border-primary pt-4">
              <h2 className="font-editorial text-2xl">{es ? 'Recursos locales' : 'Local resources'}</h2>
              <div className="divide-y mt-2">
                {[
                  ['https://www.jaxready.com/alerts/alertjax', es ? 'Avisos de AlertJax' : 'Get AlertJax notifications'],
                  ['https://www.jaxready.com/alerts/evacuation-zones', es ? 'Buscar mi zona de evacuación' : 'Find my evacuation zone'],
                  ['https://www.jea.com/outages/', es ? 'Cortes de luz de JEA' : 'JEA power outages'],
                ].map(([href, text]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer"
                    className="flex justify-between gap-2 items-center py-3 text-sm hover:text-accent">{text}<ArrowUpRight size={16} /></a>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
