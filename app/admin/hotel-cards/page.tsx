'use client';

import { useEffect, useState } from 'react';

const fields = ['hotelId', 'hotelName', 'logoUrl', 'welcomeVideoUrl', 'welcomeMessage', 'guestReference', 'stayStartsAt', 'stayEndsAt'];
const dateFields = new Set(['stayStartsAt', 'stayEndsAt']);

type TisonikSync = {
  synced?: boolean;
  skipped?: boolean;
  reason?: string;
  status?: number;
  error?: string;
};

type HotelCardSummary = {
  code: string;
  hotelName?: string;
  active?: boolean;
  missing?: string[];
  guestUrl?: string | null;
} & Record<string, unknown>;

export default function HotelAdmin() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [cards, setCards] = useState<HotelCardSummary[]>([]);
  const [active, setActive] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [guestUrl, setGuestUrl] = useState('');
  const [sync, setSync] = useState<TisonikSync | null>(null);
  const [savedActive, setSavedActive] = useState(false);
  const [saveOk, setSaveOk] = useState(false);

  async function load() {
    const response = await fetch('/api/admin/hotel-cards');
    if (response.ok) setCards((await response.json()).cards);
  }

  useEffect(() => {
    load();
  }, []);

  async function save() {
    setStatus('Saving…');
    setSync(null);
    setSaveOk(false);
    const response = await fetch('/api/admin/hotel-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, active }),
    });
    const data = await response.json().catch(() => ({}));
    const tisonikSync = (data.tisonikSync || null) as TisonikSync | null;
    setSync(tisonikSync);
    if (!response.ok) {
      setStatus(data.error || 'Save failed');
      return;
    }
    setSaveOk(true);
    setMissing(data.missing || []);
    setGuestUrl(data.guestUrl || '');
    setSavedActive(Boolean(data.active));
    if (tisonikSync?.error) setStatus('Saved, but Tisonik rejected the code');
    else if (tisonikSync?.synced) setStatus(data.active ? 'Active' : 'Saved');
    else if (tisonikSync?.reason === 'not_configured') setStatus(data.active ? 'Active' : 'Saved but incomplete');
    else setStatus(data.active ? 'Active' : 'Saved but incomplete');
    load();
  }

  function openCard(card: HotelCardSummary) {
    const next: Record<string, string> = { code: card.code };
    for (const key of fields) {
      const value = card[key];
      next[key] = value ? (dateFields.has(key) ? String(value).slice(0, 16) : String(value)) : '';
    }
    setForm(next);
    setActive(Boolean(card.active));
    setMissing(card.missing || []);
    setGuestUrl(card.guestUrl || '');
    setSync(null);
    setSaveOk(false);
    setStatus('');
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-4xl">Hotel card administration</h1>
      {(!active || missing.length > 0) && (
        <div role="alert" className="my-8 rounded-xl bg-red-700 p-8 text-center text-3xl font-black uppercase text-white">
          CUSTOMIZATION NOT COMPLETE
          {missing.length > 0 && <p className="mt-4 text-sm normal-case">{missing.join(', ')}</p>}
        </div>
      )}
      {sync?.error && (
        <div role="alert" className="my-8 rounded-xl bg-[#7A1F1F] p-8 text-center text-white">
          <p className="text-3xl font-black uppercase">
            Tisonik rejected this code{typeof sync.status === 'number' ? ` (HTTP ${sync.status})` : ''}
          </p>
          <p className="mt-4 text-lg normal-case">{sync.error}</p>
        </div>
      )}
      {saveOk && sync?.synced && (
        <p role="status" className="my-6 text-center text-lg font-semibold text-[#1F6B3A]">
          {savedActive ? 'Synced to Tisonik' : 'Revoked on Tisonik'}
        </p>
      )}
      {saveOk && sync?.skipped && sync.reason === 'not_configured' && (
        <p role="status" className="my-4 text-sm text-[#22323A]/70">
          Saved locally. Tisonik code sync is not configured.
        </p>
      )}
      {saveOk && sync?.skipped && sync.reason === 'incomplete' && (
        <p role="status" className="my-4 text-sm text-[#7A1F1F]">
          Saved locally. Tisonik was not updated because the card is missing a hotel ID, guest reference, or stay end.
        </p>
      )}
      <div className="grid gap-4">
        <label>
          Card code
          <input
            className="block w-full rounded border p-3"
            placeholder="ABCD-2345"
            value={form.code || ''}
            onChange={(event) => setForm({ ...form, code: event.target.value })}
          />
        </label>
        {fields.map((field) => (
          <label key={field}>
            {field}
            <input
              className="block w-full rounded border p-3"
              type={dateFields.has(field) ? 'datetime-local' : 'text'}
              value={form[field] || ''}
              onChange={(event) => setForm({ ...form, [field]: event.target.value })}
            />
          </label>
        ))}
        <label>
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Activate when complete
        </label>
        <button type="button" className="rounded bg-[#22323A] p-4 text-white" onClick={save}>
          Save
        </button>
        <p role="status">{status}</p>
        {guestUrl && (
          <p className="break-all">
            Automatically generated guest QR destination: {typeof window !== 'undefined' ? window.location.origin : ''}
            {guestUrl}
          </p>
        )}
      </div>
      <h2 className="mt-12 text-2xl">Cards</h2>
      {cards.map((card) => (
        <button
          type="button"
          key={card.code}
          className="mt-3 block w-full rounded border p-3 text-left"
          onClick={() => openCard(card)}
        >
          {card.code} — {card.hotelName} — {card.active ? 'Active' : 'Incomplete'}
        </button>
      ))}
    </div>
  );
}
