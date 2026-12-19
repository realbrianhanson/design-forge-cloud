import { useId, useState, type FormEvent } from 'react';
import { Link } from '@/lib/navigation';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/hooks/useLanguage';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface NewsletterSignupFormProps {
  variant?: 'inline' | 'card' | 'full';
  source?: string;
}

const addressSchema = z.string().trim().toLowerCase().email().max(254);
const confirmationEnabled = import.meta.env.VITE_NEWSLETTER_CONFIRMATION === 'true';
type Result = 'saved' | 'existing' | 'sent' | 'recent' | 'unavailable';
type Problem = 'email' | 'empty' | 'network';

export function NewsletterSignupForm({ variant = 'card', source = 'unknown' }: NewsletterSignupFormProps) {
  const { language } = useLanguage();
  const es = language === 'es';
  const id = useId();
  const full = variant === 'full';
  const inline = variant === 'inline';
  const [email, setEmail] = useState('');
  const [choices, setChoices] = useState({ daily_digest: true, weekly_newsletter: true, breaking_news: false });
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const options = [
    { key: 'daily_digest', title: es ? 'Resumen diario' : 'Daily briefing', detail: es ? 'Las noticias locales más importantes.' : 'The day’s biggest Jacksonville stories.' },
    { key: 'weekly_newsletter', title: es ? 'Planes para el fin de semana' : 'Weekend guide', detail: es ? 'Conciertos, festivales y planes en familia.' : 'Concerts, festivals and family outings.' },
    { key: 'breaking_news', title: es ? 'Última hora' : 'Breaking news', detail: es ? 'Alertas sobre noticias locales urgentes.' : 'Alerts for major local developments.' },
  ] as const;

  const errors = {
    email: es ? 'Ingresa un correo válido.' : 'Enter a valid email address.',
    empty: es ? 'Elige al menos un boletín.' : 'Choose at least one newsletter.',
    network: es ? 'No pudimos guardar tu solicitud. Inténtalo de nuevo.' : 'We couldn’t save your request. Please try again.',
  };
  const messages = {
    saved: es ? 'Guardamos tus preferencias para el lanzamiento. Aún no enviamos boletines.' : 'We saved your choices for launch. Newsletters haven’t started going out yet.',
    existing: es ? 'Este correo ya está registrado. Conservamos tus preferencias y cualquier solicitud de baja.' : 'This address is already on file. We kept your existing choices, including any opt-out.',
    sent: es ? 'Abre el enlace que enviamos a tu correo para confirmar tu solicitud en las próximas 24 horas.' : 'Open the link we sent to your inbox within 24 hours to confirm your request.',
    recent: es ? 'Ya solicitaste un enlace. Revisa tu correo o vuelve a solicitarlo después de 24 horas.' : 'A link was requested recently. Check your inbox or try again after 24 hours.',
    unavailable: es ? 'Tu solicitud está registrada. No pudimos confirmar el envío del enlace. Inténtalo más tarde.' : 'Your request is on file. We couldn’t confirm that the email went out. Please try again later.',
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const address = addressSchema.safeParse(email);
    if (!address.success) return setProblem('email');
    if (!Object.values(choices).some(Boolean)) return setProblem('empty');
    setProblem(null);
    setPending(true);
    try {
      // A duplicate must never overwrite preferences, revive an opt-out or mint a client token.
      const { error } = await supabase.from('newsletter_subscribers').insert({
        email: address.data, status: 'pending', source, ...choices,
      });
      if (error && error.code !== '23505') throw error;
      const recorded = error ? 'existing' : 'saved';
      if (!confirmationEnabled) return setResult(recorded);
      // Deploy and configure the signed-link function before enabling confirmations.
      try {
        const { data, error: deliveryError } = await supabase.functions.invoke('send-newsletter-email', {
          body: { action: 'request', address: address.data, language },
        });
        if (!deliveryError && data?.status === 'sent') return setResult('sent');
        if (!deliveryError && data?.status === 'recent') return setResult('recent');
        if (!deliveryError && data?.status === 'unchanged') return setResult('existing');
      } catch {
        // The preference insert succeeded. Do not report that an email was sent.
      }
      setResult('unavailable');
    } catch {
      setProblem('network');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={cn(
      inline ? 'text-center text-white' : 'border border-border border-t-[3px] border-t-accent bg-white p-5 text-primary',
      full && 'sm:p-8',
    )}>
      {!full && (
        <>
          <h2 className={cn('font-editorial font-bold leading-tight tracking-tight', inline ? 'text-3xl text-white sm:text-4xl' : 'text-2xl')}>
            {es ? 'El 904 en tu correo' : 'The 904 in your inbox'}
          </h2>
          {!result && (
            <p className={cn('mt-2 mb-5 text-sm', inline && 'text-white/85 sm:text-base')}>
              {es ? 'Apúntate al resumen diario de Jacksonville y la guía del fin de semana.' : 'Join the launch list for Jacksonville’s daily briefing and weekend guide.'}
            </p>
          )}
        </>
      )}
      {result ? (
        <div className={cn('space-y-3', inline && 'mx-auto mt-5 max-w-lg')}>
          <div role="status" className={cn('flex gap-3 text-left', inline && 'justify-center')}>
            <CheckCircle2 aria-hidden className={cn('mt-0.5 h-5 w-5 shrink-0', !inline && 'text-accent')} />
            <span className="text-sm leading-relaxed">{messages[result]}</span>
          </div>
          <button type="button" className="text-sm font-medium underline underline-offset-4" onClick={() => {
            setResult(null);
            if (result !== 'unavailable') setEmail('');
          }}>
            {result === 'unavailable' ? (es ? 'Reintentar' : 'Try again') : (es ? 'Usar otro correo' : 'Use another address')}
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} aria-busy={pending}>
          <div className={cn('flex flex-col gap-3', inline && 'mx-auto max-w-lg sm:flex-row')}>
            <div className="min-w-0 flex-1">
              <label htmlFor={id} className={full ? 'mb-2 block text-sm font-bold' : 'sr-only'}>
                {es ? 'Correo electrónico' : 'Email address'}
              </label>
              <Input
                id={id} type="email" autoComplete="email" autoCapitalize="none" required maxLength={254}
                placeholder={es ? 'tu@ejemplo.com' : 'you@example.com'}
                value={email} onChange={e => { setEmail(e.target.value); setProblem(null); }} disabled={pending}
                aria-invalid={problem === 'email'} aria-describedby={problem ? id + '-error' : undefined}
                className="h-12 rounded-sm bg-white text-primary md:text-base"
              />
            </div>
            {full && (
              <fieldset disabled={pending} className="my-3 divide-y divide-border border-b border-border">
                <legend className="pb-2 text-sm font-bold">{es ? 'Tus boletines' : 'Your newsletters'}</legend>
                {options.map(option => (
                  <label key={option.key} className="flex cursor-pointer items-start gap-3 py-4">
                    <input
                      type="checkbox" checked={choices[option.key]}
                      onChange={e => { setChoices({ ...choices, [option.key]: e.target.checked }); setProblem(null); }}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-teal-800"
                    />
                    <span>
                      <strong className="block text-base">{option.title}</strong>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{option.detail}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            <Button type="submit" disabled={pending} className={cn(
              'h-12 rounded-sm px-5 font-semibold',
              inline ? 'bg-white text-teal-950 hover:bg-teal-50' : 'bg-accent text-white hover:bg-teal-900',
            )}>
              {es ? 'Apuntarme' : 'Join the list'}
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : <ArrowRight aria-hidden />}
            </Button>
          </div>
          {problem && <div role="alert" id={id + '-error'} className={cn('mt-3 text-sm font-semibold', !inline && 'text-red-700')}>{errors[problem]}</div>}
          {full ? (
            <p className="mt-4 text-xs leading-relaxed">
              {es ? 'Al apuntarte, aceptas recibir los boletines que elegiste cuando estén disponibles. Podrás darte de baja desde cualquier correo.' : 'By joining, you agree to receive the editions you selected when they launch. Unsubscribe from any email.'}
            </p>
          ) : (
            <Link className={cn('mt-4 inline-block text-sm font-medium underline underline-offset-4', !inline && 'text-accent')} to="/newsletter">
              {es ? 'Elegir boletines' : 'Choose your newsletters'}
            </Link>
          )}
        </form>
      )}
    </div>
  );
}
