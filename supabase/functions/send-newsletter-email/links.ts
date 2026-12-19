// Tokens never contain email addresses. The server binds each link to its action,
// the subscriber and (for confirmation) a single expiring request.
type Action = 'verify' | 'unsubscribe';
type Subscriber = { id: string; email: string; verification_token: string | null };
const encoder = new TextEncoder();
const validity = 24 * 60 * 60 * 1000;

export function hasPendingLink(nonce: string | null, now = Date.now()) {
  const match = nonce?.match(/^v2:(\d{13}):[0-9a-f-]{36}$/);
  if (!match) return false;
  const age = now - Number(match[1]);
  return age >= 0 && age < validity;
}

export function subscriptionKey(secret: string) {
  return crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
  );
}

function message(action: Action, subscriber: Subscriber) {
  const { id, email, verification_token } = subscriber;
  return encoder.encode(JSON.stringify([action, id, email, action === 'verify' ? verification_token : null]));
}

export async function issueLink(key: CryptoKey, action: Action, subscriber: Subscriber) {
  const mac = await crypto.subtle.sign('HMAC', key, message(action, subscriber));
  const signature = btoa(String.fromCharCode(...new Uint8Array(mac)))
    .replaceAll('/', '_').replaceAll('+', '-').replace(/=+$/, '');
  return subscriber.id + '.' + signature;
}

export function linkId(token: unknown) {
  if (typeof token !== 'string') return null;
  return token.match(/^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.[a-zA-Z0-9_-]{43}$/)?.[1] ?? null;
}

export async function checkLink(key: CryptoKey, action: Action, subscriber: Subscriber, token: string) {
  if (linkId(token) !== subscriber.id) return false;
  if (action === 'verify' && !hasPendingLink(subscriber.verification_token)) return false;
  const raw = atob(token.split('.')[1].replaceAll('_', '/').replaceAll('-', '+') + '=');
  const mac = Uint8Array.from(raw, c => c.charCodeAt(0));
  return crypto.subtle.verify('HMAC', key, mac, message(action, subscriber));
}
