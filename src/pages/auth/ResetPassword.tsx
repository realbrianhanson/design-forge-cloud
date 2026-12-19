import { useState, type FormEvent } from 'react';
import { Link } from '@/lib/navigation';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Wordmark } from '@/components/layout/Wordmark';

export default function ResetPassword() {
  const { isLoading, user } = useAuth();
  const [status, setStatus] = useState<'ready' | 'saving' | 'done'>('ready');
  const [error, setError] = useState('');
  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get('password'));
    if (password !== data.get('confirm')) return setError('The passwords don’t match.');
    setError('');
    setStatus('saving');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setStatus('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request a fresh password reset link and try again.');
      setStatus('ready');
    }
  }
  return <div className="grid min-h-screen place-items-center bg-surface p-5">
    <div className="w-full max-w-md space-y-6 rounded-md border bg-white p-8">
      <Link to="/"><Wordmark /></Link>
      <h1 className="font-editorial text-3xl">{status === 'done' ? 'Password updated' : 'Set a new password'}</h1>
      {isLoading ? <p>Checking your link…</p> : status === 'done' ?
        <Link className="block text-accent" to="/">Back to 904News</Link> :
        !user ? <p>This link is invalid or expired. <Link className="text-accent underline" to="/auth/forgot-password">Request a new link</Link></p> :
        <form className="space-y-5" onSubmit={update}>
          <label className="block">New password (8 or more characters)<Input name="password" type="password" required autoComplete="new-password" minLength={8}/></label>
          <label className="block">Confirm new password<Input name="confirm" type="password" required autoComplete="new-password" minLength={8}/></label>
          {error && <p className="text-red-700" role="alert">{error}</p>}
          <Button disabled={status === 'saving'}>Update password</Button>
        </form>}
    </div>
  </div>;
}
