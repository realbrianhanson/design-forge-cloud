import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkLink, hasPendingLink, issueLink, linkId, subscriptionKey } from './links.ts';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const reply = (status: string, code = 200) => Response.json({ status }, { headers, status: code });
const isEmail = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 254 && /^[a-z0-9_+.'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value);

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply('invalid', 405);
  if (Number(req.headers.get('content-length')) > 4096) return reply('invalid', 413);
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action !== 'verify' && action !== 'unsubscribe' && action !== 'request') return reply('invalid', 400);
  const secret = Deno.env.get('NEWSLETTER_TOKEN_SECRET');
  if (!secret || secret.length < 32) return reply('unavailable', 503);

  try {
    const key = await subscriptionKey(secret);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const table = () => db.from('newsletter_subscribers');
    const columns = 'id,email,status,verification_token,unsubscribed_at';

    if (action === 'verify' || action === 'unsubscribe') {
      const id = linkId(body.token);
      if (!id) return reply('invalid', 400);
      const { data: row, error } = await table().select(columns).eq('id', id).maybeSingle();
      if (error) throw error;
      if (!row || !await checkLink(key, action, row, body.token)) return reply('invalid', 400);
      const now = new Date().toISOString();
      const update = action === 'verify'
        ? table().update({ status: 'verified', verified_at: now, verification_token: null })
          .eq('status', 'pending').is('unsubscribed_at', null).eq('verification_token', row.verification_token)
        : table().update({ status: 'unsubscribed', unsubscribed_at: now, verification_token: null });
      const { data, error: updateError } = await update.eq('id', id).eq('email', row.email).select('id').maybeSingle();
      if (updateError) throw updateError;
      return data ? reply('complete') : reply('invalid', 400);
    }

    // Only request a link for an existing, pending signup. No client-supplied
    // tokens, sender, destination URL, subject or HTML are used in the email.
    if (!isEmail(body.address)) return reply('invalid', 400);
    const sender = Deno.env.get('NEWSLETTER_FROM');
    const apiKey = Deno.env.get('RESEND_API_KEY');
    const site = new URL(Deno.env.get('SITE_URL') || 'https://904news.com');
    if (!isEmail(sender) || /@resend\.dev$/i.test(sender) || !apiKey || site.protocol !== 'https:') {
      return reply('unavailable', 503);
    }
    const { data: row, error } = await table().select(columns).eq('email', body.address.toLowerCase())
      .eq('status', 'pending').is('unsubscribed_at', null).maybeSingle();
    if (error) throw error;
    if (!row) return reply('unchanged');
    if (hasPendingLink(row.verification_token)) return reply('recent');

    // Claim this send atomically. A second submission cannot invalidate an
    // unexpired link or cause another email within the 24-hour window.
    const nonce = 'v2:' + Date.now() + ':' + crypto.randomUUID();
    const claim = table().update({ verification_token: nonce })
      .eq('id', row.id).eq('email', row.email).eq('status', 'pending').is('unsubscribed_at', null);
    const previous = row.verification_token;
    const { data: subscriber, error: claimError } = await (previous === null
      ? claim.is('verification_token', null)
      : claim.eq('verification_token', previous)).select(columns).maybeSingle();
    if (claimError) throw claimError;
    if (!subscriber) return reply('unchanged');

    const verify = site.origin + '/newsletter/verify#token=' + await issueLink(key, 'verify', subscriber);
    const unsubscribe = site.origin + '/newsletter/unsubscribe#token=' + await issueLink(key, 'unsubscribe', subscriber);
    const es = body.language === 'es';
    const subject = es ? 'Confirma tu solicitud de 904News' : 'Confirm your 904News request';
    const intro = es
      ? 'Confirma tu correo en las próximas 24 horas para recibir los boletines que elegiste cuando estén disponibles.'
      : 'Confirm your email within 24 hours to receive the newsletters you chose when they launch.';
    const confirm = es ? 'Confirmar correo' : 'Confirm email';
    const optOut = es ? 'Cancelar la solicitud o darme de baja' : 'Cancel this request or unsubscribe';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json', 'Idempotency-Key': nonce },
      body: JSON.stringify({
        from: '904News <' + sender + '>', to: [subscriber.email], subject,
        text: [intro, confirm, verify, optOut, unsubscribe].join('\n\n'),
        html: `<div style="max-width:540px;margin:auto;color:#14202b;font:17px/1.5 Arial,sans-serif">
          <h1 style="font:700 40px Georgia,serif"><span style="color:#036e66">904</span>News</h1>
          <p>${intro}</p><p><a href="${verify}" style="color:#036e66">${confirm}</a></p>
          <p><a href="${unsubscribe}" style="color:#465259;font-size:14px">${optOut}</a></p></div>`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      // Release only our own reservation after a definite rejection.
      await table().update({ verification_token: null }).eq('id', row.id).eq('verification_token', nonce);
      return reply('unavailable', 502);
    }
    const receipt = await response.json();
    return receipt?.id ? reply('sent') : reply('unavailable', 502);
  } catch {
    // Do not expose subscriber addresses, request tokens or provider details.
    return reply('unavailable', 503);
  }
});
