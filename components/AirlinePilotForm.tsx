'use client';

import { FormEvent, useState } from 'react';

type Status = 'idle' | 'sending' | 'success' | 'error';

const inputClass =
  'mt-2 min-h-[48px] w-full rounded-[10px] border border-[#22323A]/[0.12] bg-[#FCF9F4] px-4 text-[13px] outline-none transition placeholder:text-[#22323A]/35 focus:border-[#B38846]';

export default function AirlinePilotForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      airline: String(data.get('airline') || '').trim(),
      role: String(data.get('role') || '').trim(),
      email: String(data.get('email') || '').trim(),
      hub: String(data.get('hub') || '').trim(),
      message: String(data.get('message') || '').trim(),
      website: String(data.get('website') || ''),
    };
    setError('');
    setStatus('sending');
    try {
      const res = await fetch('/api/airlines/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Something went wrong. Please try again.');
        setStatus('error');
        return;
      }
      form.reset();
      setStatus('success');
    } catch {
      setError('Your enquiry could not be sent. Please try again later.');
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-[18px] border border-[#22323A]/[0.08] bg-white/60 p-7 text-center" aria-live="polite">
        <p className="text-[12px] font-semibold uppercase tracking-[0.24em] text-[#B38846]">Enquiry received</p>
        <h3 className="mt-3 font-serif text-[24px]">Thank you.</h3>
        <p className="mx-auto mt-2 max-w-[420px] text-[13px] leading-[1.7] text-[#22323A]/60">
          Our team will follow up about your 30-day single-hub pilot.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[18px] border border-[#22323A]/[0.08] bg-white/60 p-6 text-left shadow-[0_16px_45px_rgba(34,50,58,.05)] sm:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-[12px] font-medium text-[#22323A]">
          Name
          <input name="name" type="text" required maxLength={120} autoComplete="name" className={inputClass} />
        </label>
        <label className="block text-[12px] font-medium text-[#22323A]">
          Airline
          <input name="airline" type="text" required maxLength={160} autoComplete="organization" className={inputClass} />
        </label>
        <label className="block text-[12px] font-medium text-[#22323A]">
          Role
          <input name="role" type="text" maxLength={120} autoComplete="organization-title" className={inputClass} />
        </label>
        <label className="block text-[12px] font-medium text-[#22323A]">
          Work email
          <input name="email" type="email" required maxLength={254} autoComplete="email" className={inputClass} />
        </label>
        <label className="block text-[12px] font-medium text-[#22323A] sm:col-span-2">
          Hub / airport
          <input name="hub" type="text" required maxLength={120} placeholder="e.g. FRA" className={inputClass} />
        </label>
      </div>

      <label className="mt-5 block text-[12px] font-medium text-[#22323A]">
        Message
        <textarea
          name="message"
          rows={4}
          maxLength={4000}
          placeholder="Tell us about your delayed-baggage recovery process."
          className="mt-2 w-full resize-none rounded-[10px] border border-[#22323A]/[0.12] bg-[#FCF9F4] px-4 py-3 text-[13px] outline-none transition placeholder:text-[#22323A]/35 focus:border-[#B38846]"
        />
      </label>

      {/* Honeypot field, hidden from people */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === 'error' ? (
        <p className="mt-4 text-[12px] text-red-700" aria-live="polite">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="mt-6 inline-flex min-h-[48px] min-w-[160px] items-center justify-center rounded-lg bg-[#B38846] px-7 text-[12px] font-medium text-white transition hover:bg-[#9D773D] disabled:cursor-wait disabled:opacity-65"
      >
        {status === 'sending' ? 'Sending…' : 'Request the pilot'}
      </button>
      <p className="mt-3 text-[11px] text-[#22323A]/55">No payment required to enquire.</p>
    </form>
  );
}
