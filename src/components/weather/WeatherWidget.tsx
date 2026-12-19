import { Link } from '@/lib/navigation';
import { AlertTriangle, ArrowRight, ArrowUpRight, ChevronDown, Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Droplet, Moon, Sun, Wind } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/hooks/useLanguage';
import { useCurrentWeather, useWeatherForecast, useWeatherAlerts, type WeatherAlert, type WeatherForecast } from '@/hooks/useWeather';
import { cn } from '@/lib/utils';

const timeZone = 'America/New_York';
const localTime = (iso: string, es: boolean) => new Date(iso).toLocaleString(es ? 'es-US' : 'en-US', {
  timeZone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
});

function skyIcon(text: string | null, night: boolean) {
  if (/storm|thunder/i.test(text ?? '')) return CloudLightning;
  if (/snow|sleet|flurr/i.test(text ?? '')) return CloudSnow;
  if (/rain|shower|drizzle/i.test(text ?? '')) return CloudRain;
  if (/fog|mist|haze/i.test(text ?? '')) return CloudFog;
  if (/partly|few cloud/i.test(text ?? '')) return night ? CloudMoon : CloudSun;
  if (/sunny|clear|fair/i.test(text ?? '')) return night ? Moon : Sun;
  if (/wind/i.test(text ?? '')) return Wind;
  return Cloud;
}

export function AlertNotice({ alert }: { alert: WeatherAlert }) {
  const es = useLanguage().language === 'es';
  if (!alert.expires_at || Date.parse(alert.expires_at) <= Date.now()) return null;
  const severe = alert.severity === 'extreme' || alert.severity === 'severe';
  return (
    <section className={cn('border-l-4 px-5 py-4', severe ? 'border-red-800 bg-red-50' : 'border-amber-600 bg-amber-50')}>
      <h2 className="font-bold flex items-center gap-2 text-lg">
        <AlertTriangle size={20} className="shrink-0" />{alert.event}
      </h2>
      <p className="text-sm text-foreground mt-2">{alert.headline || alert.areas?.join(', ')}</p>
      {alert.instruction && <p className="text-sm text-foreground mt-2">{alert.instruction}</p>}
      <div className="text-sm mt-3 font-semibold">{es ? 'Vence' : 'Expires'} {localTime(alert.expires_at, es)}</div>
      {alert.description && (
        <details className="mt-3">
          <summary className="text-sm cursor-pointer font-semibold hover:underline">{es ? 'Texto del aviso' : 'Read the bulletin'}</summary>
          <p className="text-sm text-foreground mt-2 whitespace-pre-line">{alert.description}</p>
        </details>
      )}
    </section>
  );
}

function ForecastRows({ forecast, es }: { forecast: WeatherForecast[]; es: boolean }) {
  const days = [...new Set(forecast.map(f => f.forecast_date))];
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date());
  return (
    <div className="divide-y border-b">
      {days.map(day => {
        const periods = forecast.filter(f => f.forecast_date === day);
        const first = periods[0];
        const Sky = skyIcon(first.conditions, !first.is_daytime);
        const label = day === today ? (es ? 'Hoy' : 'Today')
          : new Date(day + 'T12:00:00Z').toLocaleDateString(es ? 'es-US' : 'en-US', { timeZone, weekday: 'short', day: 'numeric' });
        return (
          <details key={day} className="group">
            <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden flex items-center gap-2 sm:gap-4 py-4 hover:text-accent">
              <span className="font-semibold text-sm sm:text-base w-[58px] sm:w-20 shrink-0 capitalize">{label}</span>
              <Sky className="size-6 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span className="flex-1 min-w-0 text-sm sm:text-base leading-snug">
                {first.conditions ?? first.period_name}
                {!!first.precipitation_chance && (
                  <span className="flex gap-1 items-center text-xs text-accent mt-1"><Droplet size={12} />{first.precipitation_chance}%</span>
                )}
              </span>
              <span className="font-semibold whitespace-nowrap tabular-nums text-sm sm:text-base">
                {periods.map((period, i) => (
                  <span key={period.id} className={period.is_daytime ? '' : 'text-muted-foreground font-normal'}>
                    {i > 0 && ' / '}{period.temperature == null ? '—' : period.temperature + '°'}
                    {periods.length === 1 && !period.is_daytime && <Moon className="inline ml-1" size={12} aria-label={es ? 'Noche' : 'Night'} />}
                  </span>
                ))}
              </span>
              <ChevronDown size={17} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-3 pb-5">
              {periods.map(period => (
                <div key={period.id}>
                  <p className="text-sm font-semibold text-foreground">{period.period_name} · {period.temperature == null ? '—' : period.temperature + '°' + (period.temperature_unit || 'F')}</p>
                  <p className="text-[15px]">{period.detailed_forecast ?? period.conditions}</p>
                </div>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}

interface WeatherWidgetProps {
  variant?: 'compact' | 'full' | 'hero';
  showForecast?: boolean;
  showAlerts?: boolean;
}

export function WeatherWidget({ variant = 'full', showForecast = variant !== 'compact', showAlerts = true }: WeatherWidgetProps) {
  const es = useLanguage().language === 'es';
  const weather = useCurrentWeather();
  const forecast = useWeatherForecast('jacksonville', variant === 'hero' ? 14 : 10);
  const alerts = useWeatherAlerts();
  const current = weather.data;
  const fresh = current?.updated_at && Math.abs(Date.now() - Date.parse(current.updated_at)) < 3 * 3600000;
  const title = es ? 'Clima de Jacksonville' : 'Jacksonville weather';
  const Sky = skyIcon(current?.conditions ?? null, !!current?.conditions_icon?.includes('/night/'));
  const showTemp = fresh && current?.temperature_f != null;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date());
  const periods = forecast.data?.filter(f =>
    f.forecast_date >= today && f.created_at && Date.now() - Date.parse(f.created_at) < 18 * 3600000) ?? [];
  const active = alerts.data?.filter(alert => alert.expires_at && Date.parse(alert.expires_at) > Date.now()) ?? [];

  if (variant !== 'hero') {
    return (
      <section className={variant === 'full' ? 'border-t-2 border-primary pt-4' : ''}>
        <Link to="/weather" className="flex gap-2 items-center hover:text-accent">
          {showTemp && <Sky className="text-accent shrink-0" size={20} />}
          <strong className="text-sm">{showTemp ? current.temperature_f + '°F · ' + (current.conditions || title) : title}</strong>
          {showAlerts && active.length > 0 && <AlertTriangle size={16} className="text-red-800" />}
          <ArrowRight size={16} className="ml-auto shrink-0" />
        </Link>
        {showForecast && periods.length > 0 && <ForecastRows forecast={periods} es={es} />}
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {showAlerts && <div id="alerts" className="space-y-3 scroll-mt-36">
        {active.map(alert => <AlertNotice key={alert.id} alert={alert} />)}
        {alerts.isError && <p role="status">{es ? 'No se pudieron cargar los avisos.' : 'We couldn’t load the local alerts.'}</p>}
        <a href="https://www.weather.gov/jax/" target="_blank" rel="noopener noreferrer" className="text-accent font-semibold text-sm inline-flex items-center gap-1 hover:underline">
          {es ? 'Consultar avisos oficiales del NWS' : 'Check official warnings at NWS Jacksonville'} <ArrowUpRight size={16} />
        </a>
      </div>}

      {weather.isLoading ? <Skeleton className="h-64" /> : showTemp ? (
        <section className="bg-primary rounded-sm text-white p-5 sm:p-8">
          <div className="flex gap-3 items-center justify-between mb-6">
            <div>
              <div className="text-6xl sm:text-8xl font-semibold tracking-tighter">
                {current.temperature_f}°<span className="align-top text-3xl sm:text-4xl font-normal">F</span>
              </div>
              {current.conditions && <div className="font-editorial text-[26px] sm:text-4xl leading-tight mt-2">{current.conditions}</div>}
            </div>
            <Sky aria-hidden="true" strokeWidth={1.2} className="size-20 sm:size-28 text-teal-200 shrink-0" />
          </div>
          <dl className="grid grid-cols-[1fr_1fr_1.35fr] sm:grid-cols-3 gap-3 border-y border-white/25 py-4">
            {[
              [es ? 'Sensación' : 'Feels like', current.feels_like_f != null ? current.feels_like_f + '°' : '—'],
              [es ? 'Humedad' : 'Humidity', current.humidity != null ? current.humidity + '%' : '—'],
              [es ? 'Viento' : 'Wind', current.wind_speed ? [current.wind_direction, current.wind_speed].filter(Boolean).join(' ') : '—'],
            ].map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs sm:text-sm text-white/80">{name}</dt>
                <dd className="font-semibold mt-1 text-[15px] sm:text-xl">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 text-xs sm:text-sm text-white/80">
            KJAX · {es ? 'Actualizado' : 'Updated'} {localTime(current.updated_at!, es)}
          </div>
        </section>
      ) : (
        <div className="bg-muted py-6 px-5" role="status">
          <p>{es ? 'No hay observaciones recientes.' : 'A recent station reading is unavailable.'}</p>
          <button className="mt-3 font-semibold text-accent text-sm hover:underline" disabled={weather.isFetching} onClick={() => weather.refetch()}>
            {es ? 'Reintentar' : 'Try again'}
          </button>
        </div>
      )}

      {showForecast && (
        <section>
          <h2 className="font-editorial text-3xl tracking-tight border-b-2 border-primary pb-3">
            {es ? 'Pronóstico diario' : 'Daily forecast'}
          </h2>
          {forecast.isLoading ? <Skeleton className="h-48 mt-4" />
            : periods.length > 0 ? <ForecastRows forecast={periods} es={es} />
              : <p role="status" className="mt-4">{es ? 'Pronóstico no disponible.' : 'A recent forecast is unavailable.'}</p>}
          <a href="https://forecast.weather.gov/MapClick.php?lat=30.3322&lon=-81.6557" target="_blank" rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-1 text-accent text-sm font-semibold hover:underline">
            {es ? 'Pronóstico completo del NWS' : 'Full National Weather Service forecast'} <ArrowUpRight size={16} />
          </a>
        </section>
      )}
    </div>
  );
}
