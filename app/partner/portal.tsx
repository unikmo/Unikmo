'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Card = {
  id: string;
  kind: string;
  printedLabel: string | null;
  revealUrl: string | null;
  guestFirstName: string | null;
  context: string | null;
  activatedAt: string | null;
  viewCount: number;
};

export default function PartnerPortal({
  initialName,
  initialCredits,
  initialType,
}: {
  initialName: string;
  initialCredits: number;
  initialType: string;
}) {
  const router = useRouter();
  const [credits, setCredits] = useState(initialCredits);
  const [cards, setCards] = useState<Card[]>([]);
  const [status, setStatus] = useState('');
  const [revealUrl, setRevealUrl] = useState('');
  const [digital, setDigital] = useState({ guestFirstName: '', context: '', videoUrl: '', message: '' });
  const [physical, setPhysical] = useState({
    printedLabel: '',
    guestFirstName: '',
    context: '',
    videoUrl: '',
    message: '',
  });

  async function refresh() {
    const response = await fetch('/api/partner/me', { credentials: 'include', cache: 'no-store' });
    if (response.status === 401) {
      router.push('/partner/login');
      return;
    }
    if (!response.ok) return;
    const data = await response.json();
    setCredits(data.partner.digitalCredits);
    setCards(data.cards || []);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function createDigital(event: FormEvent) {
    event.preventDefault();
    setStatus('Creating reveal link…');
    setRevealUrl('');
    const response = await fetch('/api/partner/digital-links', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(digital),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not create link');
      return;
    }
    setRevealUrl(data.revealUrl);
    setCredits(data.digitalCredits);
    setDigital({ guestFirstName: '', context: '', videoUrl: '', message: '' });
    setStatus('Ready to send');
    refresh();
  }

  async function activateCard(event: FormEvent) {
    event.preventDefault();
    setStatus('Activating card…');
    setRevealUrl('');
    const response = await fetch('/api/partner/activate', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(physical),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not activate card');
      return;
    }
    setRevealUrl(data.revealUrl);
    setPhysical({ printedLabel: '', guestFirstName: '', context: '', videoUrl: '', message: '' });
    setStatus(`Activated ${data.printedLabel}`);
    refresh();
  }

  async function copyLink() {
    if (!revealUrl) return;
    await navigator.clipboard.writeText(revealUrl);
    setStatus('Link copied');
  }

  async function logout() {
    await fetch('/api/partner/logout', { method: 'POST', credentials: 'include' });
    router.push('/partner/login');
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[.3em] text-[#B38846]">Partner portal</p>
          <h1 className="mt-3 font-serif text-4xl">{initialName}</h1>
          <p className="mt-2 text-sm text-[#22323A]/70">
            {initialType} · {credits} digital credits remaining
          </p>
        </div>
        <button type="button" onClick={logout} className="rounded-full border px-4 py-2 text-sm">
          Sign out
        </button>
      </div>

      <section className="mt-10 rounded-2xl border border-[#E3DAD0] bg-white p-6">
        <h2 className="font-serif text-2xl">Generate a digital reveal link</h2>
        <form onSubmit={createDigital} className="mt-4 grid gap-3">
          <input className="rounded border p-3" placeholder="Guest or passenger first name" value={digital.guestFirstName} onChange={(e) => setDigital({ ...digital, guestFirstName: e.target.value })} required />
          <input className="rounded border p-3" placeholder="Occasion or delayed-bag status" value={digital.context} onChange={(e) => setDigital({ ...digital, context: e.target.value })} required />
          <input className="rounded border p-3" placeholder="Video URL (https://…)" value={digital.videoUrl} onChange={(e) => setDigital({ ...digital, videoUrl: e.target.value })} />
          <textarea className="rounded border p-3" placeholder="Message" value={digital.message} onChange={(e) => setDigital({ ...digital, message: e.target.value })} />
          <button type="submit" disabled={credits < 1} className="rounded-full bg-[#22323A] px-6 py-3 text-white disabled:opacity-50">
            {credits < 1 ? 'No credits remaining' : 'Create link'}
          </button>
        </form>
      </section>

      <section className="mt-8 rounded-2xl border border-[#E3DAD0] bg-white p-6">
        <h2 className="font-serif text-2xl">Activate a blank QR card</h2>
        <form onSubmit={activateCard} className="mt-4 grid gap-3">
          <input className="rounded border p-3" placeholder="Printed card code, e.g. UKM-1001" value={physical.printedLabel} onChange={(e) => setPhysical({ ...physical, printedLabel: e.target.value })} required />
          <input className="rounded border p-3" placeholder="Guest or passenger first name" value={physical.guestFirstName} onChange={(e) => setPhysical({ ...physical, guestFirstName: e.target.value })} required />
          <input className="rounded border p-3" placeholder="Occasion or delayed-bag status" value={physical.context} onChange={(e) => setPhysical({ ...physical, context: e.target.value })} required />
          <input className="rounded border p-3" placeholder="Video URL (https://…)" value={physical.videoUrl} onChange={(e) => setPhysical({ ...physical, videoUrl: e.target.value })} />
          <textarea className="rounded border p-3" placeholder="Message" value={physical.message} onChange={(e) => setPhysical({ ...physical, message: e.target.value })} />
          <button type="submit" className="rounded-full bg-[#22323A] px-6 py-3 text-white">Activate card</button>
        </form>
      </section>

      {revealUrl && (
        <div className="mt-8 rounded-2xl bg-[#22323A] p-6 text-white">
          <p className="text-sm uppercase tracking-[.2em] text-[#B38846]">Ready to send</p>
          <p className="mt-3 break-all">{revealUrl}</p>
          <button type="button" onClick={copyLink} className="mt-4 rounded-full bg-white px-5 py-2 text-[#22323A]">
            Copy link
          </button>
        </div>
      )}

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Issued codes</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E3DAD0] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="p-3">Code</th>
                <th className="p-3">Guest</th>
                <th className="p-3">Views</th>
              </tr>
            </thead>
            <tbody>
              {cards.map((card) => (
                <tr key={card.id} className="border-t">
                  <td className="p-3">{card.printedLabel || 'Digital link'}</td>
                  <td className="p-3">{card.guestFirstName || (card.activatedAt ? '—' : 'Blank')}</td>
                  <td className="p-3">{card.viewCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p role="status" className="mt-6 text-sm">{status}</p>
    </main>
  );
}
