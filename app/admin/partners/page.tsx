'use client';

import { useEffect, useState } from 'react';

type Partner = {
  id: string;
  type: 'hotel' | 'airline';
  name: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  digitalCredits: number;
};

type Batch = {
  id: string;
  startNumber: number;
  endNumber: number;
  cardCount: number;
  createdAt: string;
};

type Card = {
  id: string;
  kind: string;
  printedLabel: string | null;
  revealUrl: string;
  activatedAt: string | null;
  viewCount: number;
  guestFirstName: string | null;
};

export default function AdminPartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [selected, setSelected] = useState<Partner | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [status, setStatus] = useState('');
  const [magicLink, setMagicLink] = useState('');
  const [form, setForm] = useState({
    type: 'hotel',
    name: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
  });
  const [credits, setCredits] = useState('10');
  const [batchStart, setBatchStart] = useState('1001');
  const [batchEnd, setBatchEnd] = useState('1250');

  async function loadPartners() {
    const response = await fetch('/api/admin/partners', { credentials: 'include' });
    if (response.ok) setPartners((await response.json()).partners || []);
  }

  async function loadPartner(id: string) {
    const response = await fetch(`/api/admin/partners/${id}`, { credentials: 'include' });
    if (!response.ok) return;
    const data = await response.json();
    setSelected(data.partner);
    setBatches(data.batches || []);
    setCards(data.cards || []);
  }

  useEffect(() => {
    loadPartners();
  }, []);

  async function createPartner(event: React.FormEvent) {
    event.preventDefault();
    setStatus('Creating partner…');
    const response = await fetch('/api/admin/partners', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not create partner');
      return;
    }
    setForm({ type: 'hotel', name: '', contactName: '', contactEmail: '', contactPhone: '' });
    setStatus('Partner created');
    await loadPartners();
    await loadPartner(data.partner.id);
  }

  async function assignCredits() {
    if (!selected) return;
    setStatus('Assigning credits…');
    const response = await fetch(`/api/admin/partners/${selected.id}/credits`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: Number(credits) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not assign credits');
      return;
    }
    setStatus(`Credits updated: ${data.partner.digitalCredits}`);
    await loadPartners();
    await loadPartner(selected.id);
  }

  async function createBatch() {
    if (!selected) return;
    setStatus('Creating batch…');
    const response = await fetch(`/api/admin/partners/${selected.id}/batches`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start: Number(batchStart), end: Number(batchEnd) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not create batch');
      return;
    }
    setStatus(`Batch created: ${data.batch.cardCount} cards`);
    await loadPartner(selected.id);
  }

  async function issueLink() {
    if (!selected) return;
    setMagicLink('');
    setStatus('Generating login link…');
    const response = await fetch(`/api/admin/partners/${selected.id}/magic-link`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not generate login link');
      return;
    }
    setMagicLink(data.loginUrl);
    setStatus('Login link generated. Copy it now; it is shown once.');
  }

  async function revokeLink() {
    if (!selected) return;
    const response = await fetch(`/api/admin/partners/${selected.id}/magic-link`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revoke: true }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setStatus(data.error || 'Could not revoke login');
      return;
    }
    setMagicLink('');
    setStatus('Partner login links and sessions revoked');
  }

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="font-serif text-4xl text-[#2D2926]">Partner accounts</h1>
        <p className="mt-2 text-sm text-[#2D2926]/70">
          Create hotel or airline partners, issue magic-link access, and assign digital credits or pre-printed card batches.
        </p>
      </div>

      <form onSubmit={createPartner} className="grid gap-3 rounded-2xl border border-[#E3DAD0] bg-white p-6">
        <h2 className="font-serif text-2xl">Create partner</h2>
        <label className="text-sm">
          Type
          <select
            className="mt-1 block w-full rounded border p-3"
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value })}
          >
            <option value="hotel">Hotel</option>
            <option value="airline">Airline</option>
          </select>
        </label>
        <label className="text-sm">
          Name
          <input className="mt-1 block w-full rounded border p-3" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </label>
        <label className="text-sm">
          Contact name
          <input className="mt-1 block w-full rounded border p-3" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
        </label>
        <label className="text-sm">
          Contact email
          <input className="mt-1 block w-full rounded border p-3" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
        </label>
        <label className="text-sm">
          Contact phone
          <input className="mt-1 block w-full rounded border p-3" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        </label>
        <button type="submit" className="rounded bg-[#22323A] p-3 text-white">Create partner</button>
      </form>

      <section>
        <h2 className="font-serif text-2xl">Partners</h2>
        <div className="mt-4 grid gap-2">
          {partners.map((partner) => (
            <button
              key={partner.id}
              type="button"
              onClick={() => {
                setMagicLink('');
                loadPartner(partner.id);
              }}
              className="rounded border border-[#E3DAD0] bg-white p-4 text-left"
            >
              {partner.name} · {partner.type} · {partner.digitalCredits} credits
            </button>
          ))}
          {partners.length === 0 && <p className="text-sm text-[#2D2926]/60">No partners yet.</p>}
        </div>
      </section>

      {selected && (
        <section className="space-y-6 rounded-2xl border border-[#E3DAD0] bg-white p-6">
          <div>
            <h2 className="font-serif text-3xl">{selected.name}</h2>
            <p className="text-sm text-[#2D2926]/70">
              {selected.type} · {selected.contactName || 'No contact name'} · {selected.digitalCredits} digital credits
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" className="rounded bg-[#22323A] px-4 py-2 text-white" onClick={issueLink}>
              Generate magic link
            </button>
            <button type="button" className="rounded border px-4 py-2" onClick={revokeLink}>
              Revoke login
            </button>
          </div>
          {magicLink && (
            <p className="break-all rounded bg-[#F5ECE3] p-3 text-sm">
              {magicLink}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="text-sm">
              Digital code credits
              <input className="mt-1 block w-full rounded border p-3" value={credits} onChange={(e) => setCredits(e.target.value)} />
            </label>
            <button type="button" className="self-end rounded bg-[#22323A] px-4 py-3 text-white" onClick={assignCredits}>
              Assign credits
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">
              Batch start (UKM-)
              <input className="mt-1 block w-full rounded border p-3" value={batchStart} onChange={(e) => setBatchStart(e.target.value)} />
            </label>
            <label className="text-sm">
              Batch end (UKM-)
              <input className="mt-1 block w-full rounded border p-3" value={batchEnd} onChange={(e) => setBatchEnd(e.target.value)} />
            </label>
            <button type="button" className="self-end rounded bg-[#22323A] px-4 py-3 text-white" onClick={createBatch}>
              Create blank card batch
            </button>
          </div>

          <div>
            <h3 className="text-lg font-semibold">Batches</h3>
            {batches.map((batch) => (
              <div key={batch.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-sm">
                <span>
                  UKM-{batch.startNumber} to UKM-{batch.endNumber} · {batch.cardCount} cards
                </span>
                <a className="underline" href={`/api/admin/partners/${selected.id}/batches/${batch.id}/csv`}>
                  Download CSV
                </a>
              </div>
            ))}
            {batches.length === 0 && <p className="mt-2 text-sm text-[#2D2926]/60">No batches assigned.</p>}
          </div>

          <div>
            <h3 className="text-lg font-semibold">Issued codes</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th className="p-2">Label</th>
                    <th className="p-2">Kind</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {cards.map((card) => (
                    <tr key={card.id} className="border-t">
                      <td className="p-2">{card.printedLabel || 'Digital'}</td>
                      <td className="p-2">{card.kind}</td>
                      <td className="p-2">{card.activatedAt ? 'Activated' : 'Blank'}</td>
                      <td className="p-2">{card.viewCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <p role="status" className="text-sm">{status}</p>
    </div>
  );
}
