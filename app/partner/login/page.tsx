'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function PartnerLoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const tokenFromUrl = params.get('token') || '';
  const [token, setToken] = useState(tokenFromUrl);
  const [status, setStatus] = useState(tokenFromUrl ? 'Signing you in…' : '');
  const [error, setError] = useState('');

  async function login(value: string) {
    setError('');
    setStatus('Signing you in…');
    const response = await fetch('/api/partner/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: value }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus('');
      setError(data.error || 'Login failed');
      return;
    }
    router.push('/partner');
    router.refresh();
  }

  useEffect(() => {
    if (tokenFromUrl) void login(tokenFromUrl);
  }, [tokenFromUrl]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await login(token);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <p className="text-xs uppercase tracking-[.3em] text-[#B38846]">UNIKMO</p>
      <h1 data-editorial="headline" className="mt-4 font-serif text-4xl">Partner portal</h1>
      <p data-editorial="subhead" className="mt-3 text-sm text-[#22323A]/70">
        Open the magic link issued for this account.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block text-sm">
          Login token
          <input
            className="mt-1 block w-full rounded border border-[#E3DAD0] bg-white p-3"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
          />
        </label>
        <button type="submit" className="w-full rounded-full bg-[#22323A] px-6 py-3 text-white">
          Continue
        </button>
      </form>
      {status && <p className="mt-4 text-sm">{status}</p>}
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    </main>
  );
}

export default function PartnerLoginPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen place-items-center">Preparing partner login…</main>}>
      <PartnerLoginForm />
    </Suspense>
  );
}
