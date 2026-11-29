'use client';

import { useState } from 'react';
import {
  CURATED_PRODUCTS,
  type CuratedDeliveryKey,
  type CuratedExperienceKey,
} from '@/lib/curated-products';

type PurchasableExperience = Exclude<CuratedExperienceKey, 'SHOW_IT'>;

const EXPERIENCES: Array<{ key: PurchasableExperience; title: string; note: string; price: number }> = [
  {
    key: 'KEEP_IT',
    title: 'Keep It — Curated',
    note: 'We assemble your moments into one finished UNIKMO memory.',
    price: CURATED_PRODUCTS.KEEP_IT.price,
  },
];

const EXTRA_PRICE = CURATED_PRODUCTS.EXTRA_KEEPSAKES.pricePerCard;
const MAX_EXTRAS = 25;
const SHIPPING_COUNTRIES = [
  ['US', 'United States — $6.89'], ['GB', 'United Kingdom — $9.89'], ['CA', 'Canada — $9.89'],
  ['AT', 'Austria — $5.89'], ['BE', 'Belgium — $5.89'], ['BG', 'Bulgaria — $5.89'], ['HR', 'Croatia — $5.89'],
  ['CY', 'Cyprus — $5.89'], ['CZ', 'Czechia — $5.89'], ['DK', 'Denmark — $5.89'], ['EE', 'Estonia — $5.89'],
  ['FI', 'Finland — $5.89'], ['FR', 'France — $5.89'], ['DE', 'Germany — $5.89'], ['GR', 'Greece — $5.89'],
  ['HU', 'Hungary — $5.89'], ['IE', 'Ireland — $5.89'], ['IT', 'Italy — $5.89'], ['LV', 'Latvia — $5.89'],
  ['LT', 'Lithuania — $5.89'], ['LU', 'Luxembourg — $5.89'], ['MT', 'Malta — $5.89'], ['NL', 'Netherlands — $5.89'],
  ['PL', 'Poland — $5.89'], ['PT', 'Portugal — $5.89'], ['RO', 'Romania — $5.89'], ['SK', 'Slovakia — $5.89'],
  ['SI', 'Slovenia — $5.89'], ['ES', 'Spain — $5.89'], ['SE', 'Sweden — $5.89'],
] as const;

export default function CuratedCheckout() {
  const [experience, setExperience] = useState<PurchasableExperience>('KEEP_IT');
  const [delivery, setDelivery] = useState<CuratedDeliveryKey>('physical');
  const [extras, setExtras] = useState(0);
  const [shippingCountry, setShippingCountry] = useState('US');
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState('');

  const basePrice = CURATED_PRODUCTS[experience].price;
  const total = basePrice + extras * EXTRA_PRICE;

  async function goToCheckout() {
    setRedirecting(true);
    setError('');
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productKey: 'curated-keep',
          deliveryType: delivery,
          quantity: 1,
          extraKeepsakes: extras,
          ...(delivery === 'physical' ? { shippingCountry } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.checkoutUrl) throw new Error(data.error || 'Checkout is unavailable');
      window.location.href = data.checkoutUrl;
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : 'Checkout is unavailable');
      setRedirecting(false);
    }
  }

  return (
    <div className="rounded-[20px] border border-[#22323A]/[0.08] bg-white/60 p-6 shadow-[0_16px_45px_rgba(34,50,58,.05)] sm:p-8">
      <fieldset>
        <legend className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B38846]">
          1. Choose your experience
        </legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {EXPERIENCES.map((option) => {
            const active = experience === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setExperience(option.key)}
                aria-pressed={active}
                className={`rounded-[14px] border p-4 text-left transition ${
                  active
                    ? 'border-[#B38846] bg-[#F8F2EB] shadow-[0_10px_30px_rgba(179,136,70,.12)]'
                    : 'border-[#22323A]/[0.12] bg-[#FCF9F4] hover:border-[#B38846]/60'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[17px]">{option.title}</span>
                  <span className="text-[13px] font-medium text-[#22323A]">${option.price}</span>
                </div>
                <p className="mt-2 text-[12px] leading-[1.55] text-[#22323A]/58">{option.note}</p>
              </button>
            );
          })}
          <div className="rounded-[14px] border border-dashed border-[#22323A]/[0.16] bg-[#FCF9F4]/60 p-4 text-left" role="group" aria-label="Times Square Edition, coming soon">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-serif text-[17px] text-[#22323A]/70">Times Square Edition</span>
              <span className="text-[13px] font-medium text-[#22323A]/70">Coming soon</span>
            </div>
            <p className="mt-2 text-[12px] leading-[1.55] text-[#22323A]/65">Not yet available to order.</p>
          </div>
        </div>
      </fieldset>

      <fieldset className="mt-7 border-t border-[#22323A]/[0.08] pt-6">
        <legend className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B38846]">
          2. Choose delivery
        </legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(['physical', 'digital'] as CuratedDeliveryKey[]).map((option) => {
            const active = delivery === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => { setDelivery(option); if (option === 'digital') setExtras(0); }}
                aria-pressed={active}
                className={`min-h-[46px] rounded-[12px] border px-4 text-[12px] font-medium transition ${
                  active
                    ? 'border-[#22323A] bg-[#22323A] text-white'
                    : 'border-[#22323A]/[0.12] bg-[#FCF9F4] text-[#22323A]/70 hover:border-[#B38846]/60'
                }`}
              >
                {option === 'physical' ? 'Physical UNIKMO card' : 'Digital delivery'}
              </button>
            );
          })}
        </div>
        {delivery === 'physical' ? <label className="mt-4 block text-[12px] text-[#22323A]/65">Ship to<select value={shippingCountry} onChange={(event) => setShippingCountry(event.target.value)} className="mt-1.5 block min-h-[44px] w-full rounded-[12px] border border-[#22323A]/[0.14] bg-[#FCF9F4] px-3 text-sm text-[#22323A]">{SHIPPING_COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label> : <p className="mt-4 text-[12px] text-[#22323A]/60">Digital delivery is free worldwide.</p>}
      </fieldset>

      <fieldset className="mt-7 border-t border-[#22323A]/[0.08] pt-6">
        <legend className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B38846]">
          3. Add extra keepsake cards
        </legend>
        <p className="mt-1 text-[12px] leading-[1.6] text-[#22323A]/52">
          Same finished curated memory. ${EXTRA_PRICE} per additional physical card.
        </p>
        <div className="mt-4 flex items-center gap-4">
          <div className="flex items-center rounded-[12px] border border-[#22323A]/[0.14] bg-[#FCF9F4]">
            <button
              type="button"
              onClick={() => setExtras((n) => Math.max(0, n - 1))}
              className="flex h-11 w-11 items-center justify-center text-[18px] text-[#22323A]/70 transition hover:text-[#B38846] disabled:opacity-40"
              disabled={extras === 0}
              aria-label="Remove one extra card"
            >
              −
            </button>
            <span className="min-w-[2.5rem] text-center text-[14px] font-medium tabular-nums">{extras}</span>
            <button
              type="button"
              onClick={() => setExtras((n) => Math.min(MAX_EXTRAS, n + 1))}
              className="flex h-11 w-11 items-center justify-center text-[18px] text-[#22323A]/70 transition hover:text-[#B38846] disabled:opacity-40"
              disabled={extras === MAX_EXTRAS || delivery === 'digital'}
              aria-label="Add one extra card"
            >
              +
            </button>
          </div>
          {extras > 0 ? (
            <span className="text-[12px] text-[#22323A]/55">
              +${extras * EXTRA_PRICE} for {extras} card{extras === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>
      </fieldset>

      <div className="mt-8 flex flex-col gap-4 border-t border-[#22323A]/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#B38846]">Total today</p>
          <p className="mt-1 font-serif text-[30px] leading-none">${total}</p>
          <p className="mt-1 text-[12px] text-[#22323A]/50">
            {CURATED_PRODUCTS[experience].label} · {delivery === 'physical' ? 'Physical' : 'Digital'}
            {extras > 0 ? ` · ${extras} extra card${extras === 1 ? '' : 's'}` : ''}
          </p>
          {delivery === 'physical' ? <p className="mt-1 text-[12px] text-[#22323A]/50">Shipping is added securely at checkout.</p> : null}
        </div>
        <button
          type="button"
          onClick={goToCheckout}
          disabled={redirecting}
          className="inline-flex min-h-[50px] items-center justify-center rounded-lg bg-[#B38846] px-8 text-[12px] font-medium text-white transition hover:bg-[#9D773D] disabled:cursor-wait disabled:opacity-70"
        >
          {redirecting ? 'Opening checkout…' : 'Continue to checkout'}
        </button>
      </div>

      <p className="mt-4 text-[12px] leading-[1.6] text-[#22323A]/45">
        Checkout is handled securely by Stripe. After payment we email you to collect your photos, videos and
        messages.
      </p>
      {error ? <p className="mt-2 text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
