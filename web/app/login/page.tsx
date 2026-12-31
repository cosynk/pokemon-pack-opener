'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser, supabaseConfigured } from '@/lib/supabase';
import { SectionTitle, btn, input, label } from '@/components/ui';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (!supabaseConfigured) {
    return (
      <div className="py-10 max-w-md">
        <SectionTitle>Sign in</SectionTitle>
        <p className="text-sm text-mute leading-relaxed">
          Accounts need the Supabase backend, which isn&apos;t configured on this deployment yet
          (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY). Until then you&apos;re in
          guest mode and your collection is saved in this browser. See the README deploy checklist.
        </p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const sb = supabaseBrowser(); if (!sb) return;
    setBusy(true); setMsg('');
    const res = mode === 'in'
      ? await sb.auth.signInWithPassword({ email, password })
      : await sb.auth.signUp({ email, password });
    setBusy(false);
    if (res.error) { setMsg(res.error.message); return; }
    if (mode === 'up' && !res.data.session) {
      setMsg('Account created — check your email to confirm, then sign in.');
      setMode('in');
      return;
    }
    router.push('/');
  }

  return (
    <div className="py-10 max-w-md">
      <SectionTitle sub="Your collection and statistics sync to your account.">
        {mode === 'in' ? 'Sign in' : 'Create account'}
      </SectionTitle>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label} htmlFor="email">Email</label>
          <input id="email" type="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="pw">Password</label>
          <input id="pw" type="password" required minLength={8} className={input} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {msg && <p className="text-sm text-gold">{msg}</p>}
        <button className={`${btn} w-full`} disabled={busy}>{busy ? 'Working…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <button className="text-sm text-mute hover:text-white mt-5"
        onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(''); }}>
        {mode === 'in' ? 'No account? Create one' : 'Already have an account? Sign in'}
      </button>
    </div>
  );
}
