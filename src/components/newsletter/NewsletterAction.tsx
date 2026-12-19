import { useState } from 'react';
import { Link, useLocation } from '@/lib/navigation';
import { AlertCircle, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';

type Status = 'ready' | 'sending' | 'invalid' | 'unavailable' | 'done';

export function NewsletterAction({ action }: { action: 'verify' | 'unsubscribe' }) {
  const { hash } = useLocation();
  // Keep the original link when a keyboard user follows the skip-to-content anchor.
  const [token] = useState(() => new URLSearchParams(hash.slice(1)).get('token'));
  const es = useLanguage().language === 'es';
  const verify = action === 'verify';
  const [status, setStatus] = useState<Status>(token ? 'ready' : 'invalid');

  // A mail preview, crawler or page load must never change a subscription.
  async function confirm() {
    setStatus('sending');
    try {
      const { data, error } = await supabase.functions.invoke('send-newsletter-email', {
        body: { action, token },
      });
      if (error?.context?.status === 400) return setStatus('invalid');
      if (error || data?.status !== 'complete') return setStatus('unavailable');
      setStatus('done');
    } catch {
      setStatus('unavailable');
    }
  }

  const prompt = verify
    ? (es ? 'Confirma tu correo' : 'Confirm your email')
    : (es ? 'Cancelar la suscripción' : 'Unsubscribe from 904News');
  const success = verify
    ? (es ? 'Correo confirmado' : 'Email confirmed')
    : (es ? 'Suscripción cancelada' : 'You’ve unsubscribed');
  const invalid = es ? 'Este enlace no es válido' : 'This link isn’t valid';
  const unavailable = es ? 'No pudimos confirmar el cambio' : 'We couldn’t confirm the change';
  const title = status === 'done' ? success : status === 'invalid' ? invalid : status === 'unavailable' ? unavailable : prompt;

  const detail = () => {
    if (status === 'invalid') return verify
      ? (es ? 'El enlace puede haber vencido o ya se usó. Comprueba que abriste el mensaje más reciente de 904News.' : 'This link may have expired or already been used. Check that you opened the latest email from 904News.')
      : (es ? 'Usa el enlace de baja de tu último correo de 904News.' : 'Use the unsubscribe link in your latest 904News email.');
    if (status === 'unavailable') return es ? 'Vuelve a intentarlo en unos minutos.' : 'Please try again in a few minutes.';
    if (status === 'done') return verify
      ? (es ? 'Tu correo ya está en la lista de lanzamiento.' : 'You’re on the launch list for your selected newsletters.')
      : (es ? 'Dejaremos de enviarte boletines de 904News.' : 'You won’t receive any more 904News newsletters.');
    return verify
      ? (es ? 'Confirma que quieres recibir los boletines elegidos cuando estén disponibles.' : 'Confirm that you want to receive your selected newsletters when they launch.')
      : (es ? 'Esto cancelará todos los boletines de 904News, incluidas las alertas.' : 'This will stop all 904News newsletters, including breaking news alerts.');
  };

  const Icon = status === 'done' ? CheckCircle2 : status === 'invalid' || status === 'unavailable' ? AlertCircle : Mail;
  return (
    <Layout>
      <SEO noindex title={prompt} url={'/newsletter/' + action} />
      <div className="container-news py-12 md:py-24">
        <div className="mx-auto max-w-lg border border-t-[3px] border-t-accent p-6 text-center sm:p-10">
          <div role="status">
            <Icon aria-hidden className="mx-auto mb-5 h-8 w-8 text-accent" />
            <h1 className="font-editorial text-3xl font-bold">{title}</h1>
            <p className="mb-6 mt-3">{detail()}</p>
          </div>
          <div className="flex flex-col gap-3">
            {status !== 'done' && status !== 'invalid' && (
              <Button onClick={confirm} disabled={status === 'sending'} className="h-12 bg-accent text-white hover:bg-teal-900">
                {status === 'sending' && <Loader2 aria-hidden className="animate-spin" />}
                {verify ? (es ? 'Confirmar correo' : 'Confirm email') : (es ? 'Darme de baja' : 'Unsubscribe')}
              </Button>
            )}
            {status === 'invalid' && verify && (
              <Button asChild><Link to="/newsletter">{es ? 'Ver boletines' : 'View newsletters'}</Link></Button>
            )}
            <Link className="py-2 text-sm font-semibold text-accent underline underline-offset-4" to="/">
              {es ? 'Volver al inicio' : 'Return to the front page'}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
