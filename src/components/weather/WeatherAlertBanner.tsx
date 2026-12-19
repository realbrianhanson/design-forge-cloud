import { Link } from '@/lib/navigation';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import { useWeatherAlerts } from '@/hooks/useWeather';
import { useLanguage } from '@/hooks/useLanguage';
import { useState } from 'react';

export function WeatherAlertBanner() {
  const { data } = useWeatherAlerts();
  const es = useLanguage().language === 'es';
  const [dismissed, setDismissed] = useState<string[]>([]);
  const severe = data?.filter(alert =>
    (alert.severity === 'severe' || alert.severity === 'extreme') &&
    alert.expires_at && Date.parse(alert.expires_at) > Date.now() &&
    !dismissed.includes(alert.id)
  ) ?? [];
  const alert = severe[0];
  if (!alert) return null;

  return (
    <div role="alert" className="bg-red-900 text-white">
      <div className="container-news flex items-center gap-3 py-2">
        <AlertTriangle size={19} className="shrink-0" aria-hidden="true" />
        <Link to="/weather#alerts" className="flex-1 flex items-center justify-between gap-3 text-sm min-h-9 hover:underline">
          <strong>{alert.event}{severe.length > 1 && ' +' + (severe.length - 1)}</strong>
          <span className="inline-flex gap-1 items-center font-medium">{es ? 'Avisos' : 'Details'} <ArrowRight size={15} /></span>
        </Link>
        {alert.severity !== 'extreme' && (
          <button onClick={() => setDismissed(prev => [...prev, alert.id])}
            className="p-2 hover:bg-white/10" aria-label={es ? 'Cerrar aviso' : 'Dismiss alert'}><X size={18} /></button>
        )}
      </div>
    </div>
  );
}
