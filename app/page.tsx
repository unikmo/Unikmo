import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import HashAlias from '@/components/HashAlias';
import SiteFooter from '@/components/SiteFooter';
import { COMPANY } from '@/lib/company';

const TISONIK_HOTELS_URL = 'https://tisonik.com/hotels';
const PILOT_MAILTO = `mailto:${COMPANY.email}?subject=${encodeURIComponent('UNIKMO for Hotels: private demonstration')}`;

export const metadata: Metadata = {
  title: 'UNIKMO | A signature keepsake for luxury hospitality',
  description: 'Turn a personal hotel welcome into a lasting keepsake. A branded physical card connects guests to a private digital experience, from arrival to departure.',
  alternates: { canonical: 'https://www.unikmo.com/' },
  openGraph: {
    title: 'UNIKMO | Your guests check out. Your hotel stays with them.',
    description: 'A signature keepsake for luxury hotels and resorts.',
    url: 'https://www.unikmo.com/',
    images: [{ url: '/hotels/hotel-card.webp', alt: 'UNIKMO luxury hotel card concept' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UNIKMO | A signature keepsake for luxury hospitality',
    description: 'Turn a personal hotel welcome into a lasting keepsake.',
    images: ['/hotels/hotel-card.webp'],
  },
};

const moments = [
  { label: '01 / Arrival', title: 'Make the welcome personal.', copy: 'Place a beautifully branded card in the suite before arrival. A scan opens a message from the hotel, especially for the guests who are celebrating something meaningful.' },
  { label: '02 / During the stay', title: 'Make the experience effortless.', copy: 'Connect guests to the hotel’s experience through one card. Tisonik can support the services, requests and offers that make their stay more personal.' },
  { label: '03 / Departure', title: 'Give the stay a life beyond checkout.', copy: 'The pilot is designed around a lasting keepsake: a farewell and, where agreed with the guest, selected memories of their stay. The guest decides what to keep and share.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FCF9F4] text-[#22323A]">
      <HashAlias />
      <header className="sticky top-0 z-40 border-b border-[#22323A]/10 bg-[#FCF9F4]/95 backdrop-blur">
        <div className="mx-auto flex min-h-[72px] max-w-[1240px] flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 sm:px-8">
          <Link href="/" aria-label="UNIKMO home" className="mr-auto inline-flex shrink-0">
            <Image src="/unikmo-logo-header.png" alt="UNIKMO" width={729} height={220} priority className="h-8 w-auto sm:h-9" />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-[13px] font-medium md:flex">
            <a href="#how" className="hover:text-[#8A6528]">The experience</a>
            <a href={TISONIK_HOTELS_URL} className="hover:text-[#8A6528]">Tisonik for hotels</a>
          </nav>
          <Link href="/unlock" className="text-[12px] font-medium text-[#22323A]/80 underline underline-offset-4">Open a memory</Link>
          <a href="#pilot" className="inline-flex min-h-[42px] items-center rounded-md bg-[#22323A] px-4 text-[12px] font-semibold text-white transition hover:bg-[#34464F] sm:px-5">Request a demo</a>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-24">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.27em] text-[#8A6528]">Exclusively for luxury hotels &amp; resorts</p>
            <h1 className="mt-5 max-w-[680px] font-serif text-[49px] leading-[.98] tracking-[-0.035em] sm:text-[64px] lg:text-[74px]">
              Your guests check out.<br />
              <span className="text-[#8A6528]">Your hotel stays with them.</span>
            </h1>
            <p className="mt-7 max-w-[520px] text-[16px] leading-[1.8] text-[#22323A]/75 sm:text-[18px]">
              A signature card turns a personal welcome into a keepsake of the stay. Thoughtfully branded for your property, privately enjoyed by your guest.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a href="#pilot" className="inline-flex min-h-[50px] items-center justify-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Request a private demonstration</a>
              <a href="#how" className="inline-flex min-h-[44px] items-center text-[13px] font-medium underline decoration-[#8A6528]/60 underline-offset-4">Discover the guest journey</a>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[620px]">
            <div className="rounded-[24px] border border-[#22323A]/10 bg-[#F0E8DC] p-4 shadow-[0_24px_65px_rgba(34,50,58,.10)] sm:p-7">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] shadow-[0_18px_32px_rgba(34,50,58,.22)]">
                <Image src="/hotels/hotel-card.webp" alt="Illustrative luxury hotel keepsake card with gold artwork on deep teal" fill priority className="object-cover" sizes="(max-width:1023px) 90vw, 560px" />
              </div>
            </div>
            <figcaption className="mt-3 text-center text-[11px] tracking-wide text-[#22323A]/60">Illustrative card concept · Your property’s identity</figcaption>
          </figure>
        </section>

        <section className="border-y border-[#22323A]/10 bg-[#22323A] px-5 py-8 text-[#FCF9F4] sm:px-8">
          <div className="mx-auto grid max-w-[1180px] gap-6 sm:grid-cols-3 sm:gap-10">
            {[
              ['More than a welcome note', 'A personal gesture for VIPs, celebrations and exceptional stays.'],
              ['Designed to be kept', 'A tangible reminder of the property, rather than another disposable leaflet.'],
              ['Guest privacy comes first', 'No new guest app. Guests choose whether to share their memories.'],
            ].map(([title, copy]) => <div key={title}><p className="font-serif text-[25px] leading-tight">{title}</p><p className="mt-2 text-[13px] leading-relaxed text-[#FCF9F4]/75">{copy}</p></div>)}
          </div>
        </section>

        <section id="how" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[1180px]">
            <p className="text-[11px] font-semibold uppercase tracking-[.26em] text-[#8A6528]">The guest journey</p>
            <h2 className="mt-3 max-w-[700px] font-serif text-[42px] leading-tight tracking-tight sm:text-[54px]">One card. Three moments.</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {moments.map((moment) => (
                <article key={moment.label} className="border-t border-[#8A6528]/35 bg-white/40 px-6 py-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-[#8A6528]">{moment.label}</p>
                  <h3 className="mt-4 font-serif text-[28px] leading-[1.12]">{moment.title}</h3>
                  <p className="mt-4 text-[14px] leading-[1.8] text-[#22323A]/75">{moment.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-[#22323A]/10 bg-[#F4EDE3] px-5 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1180px] gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-[11px] font-semibold tracking-[.26em] text-[#8A6528] uppercase">Luxury is personal</p>
              <h2 className="mt-4 font-serif text-[38px] leading-tight sm:text-[48px]">Start with the guests who will remember it most.</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['VIP & returning guests', 'Recognise their loyalty with a welcome that feels genuinely personal.'],
                ['Honeymoons & anniversaries', 'Recognise the occasion in the room and create something to take home.'],
                ['Signature experiences', 'Private dining, spa retreats and once-in-a-lifetime excursions.'],
                ['Boutique & resort stays', 'Give your independent property its own distinctive arrival ritual.'],
              ].map(([title, copy]) => <article key={title} className="rounded-md bg-[#FCF9F4] p-5"><h3 className="font-serif text-[24px]">{title}</h3><p className="mt-2 text-[14px] leading-relaxed text-[#22323A]/70">{copy}</p></article>)}
            </div>
          </div>
        </section>

        <section id="pilot" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[960px] rounded-2xl border border-[#22323A]/10 bg-white/45 p-8 text-center sm:p-12">
            <p className="text-[11px] font-semibold uppercase tracking-[.27em] text-[#8A6528]">A one-property pilot</p>
            <h2 className="mx-auto mt-4 max-w-[750px] font-serif text-[39px] leading-[1.04] sm:text-[52px]">Experience it as your guests would.</h2>
            <p className="mx-auto mt-5 max-w-[640px] text-[16px] leading-[1.8] text-[#22323A]/75">Start with a selected group of VIP or celebration arrivals. Together we agree the branding, card quantity, guest workflow, hosting and success measures before any commitment.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href={PILOT_MAILTO} className="inline-flex min-h-[50px] items-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Request your private demo</a>
              <Link href="/contact" className="inline-flex min-h-[50px] items-center rounded-md border border-[#22323A]/25 px-7 text-[13px] font-semibold">Contact our team</Link>
            </div>
            <p className="mt-4 text-[12px] text-[#22323A]/60">{COMPANY.email}</p>
          </div>
        </section>

        <section className="border-t border-[#22323A]/10 bg-[#F4EDE3] px-5 py-12 sm:px-8">
          <div className="mx-auto flex max-w-[1180px] flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div><p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#8A6528]">The experience during the stay</p><h2 className="mt-2 font-serif text-[30px] leading-tight">UNIKMO + Tisonik</h2><p className="mt-2 max-w-[650px] text-[14px] leading-relaxed text-[#22323A]/75">Discover Tisonik for real-time service recovery, staff recognition and relevant offers during a guest’s stay.</p></div>
            <a href={TISONIK_HOTELS_URL} className="inline-flex min-h-[44px] shrink-0 items-center text-[13px] font-semibold underline decoration-[#8A6528]/70 underline-offset-4">Explore Tisonik for hotels →</a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
