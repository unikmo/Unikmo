import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import HashAlias from '@/components/HashAlias';
import SiteFooter from '@/components/SiteFooter';

const TISONIK_HOTELS_URL = 'https://tisonik.com/hotels';

export const metadata: Metadata = {
  title: 'UNIKMO | A signature keepsake for luxury hospitality',
  description: 'Turn a personal hotel welcome into a lasting keepsake. A branded physical card connects guests to a private digital experience, from arrival to departure.',
  alternates: { canonical: 'https://www.unikmo.com/' },
  openGraph: {
    title: 'UNIKMO | Turn every VIP check-in into a memory they replay at home.',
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
  { label: '01 / Grab any card', title: 'No room-by-room preparation.', copy: 'Take a hotel-branded card from your property’s stock. Cards are designed to be assigned only when your team prepares the welcome.' },
  { label: '02 / Scan & speak', title: 'A personal greeting, not a production.', copy: 'Our planned concierge workflow pairs a short personal introduction with a reusable property welcome, or allows a standalone recording.' },
  { label: '03 / Place on the pillow', title: 'A warm welcome that travels home.', copy: 'The guest scans the card in their browser. The pilot will validate the private playback and save-to-device experience, including returning to the card after checkout.' },
];

const privacy = [
  { title: 'Three-year private archive', copy: 'Our proposed hotel pilot includes three years of private hosting from check-in, subject to validated storage, backup and retrieval terms.' },
  { title: 'Save to your device', copy: 'The plan includes guest-controlled downloads of their media. We will test iOS and Android playback and saving before offering it to guests.' },
  { title: 'Guest-controlled privacy', copy: 'Standard property welcomes and private guest memories will have separate access rules. Private content will be protected, with expiry, export and deletion controls.' },
  { title: 'No mandatory PMS integration', copy: 'The pilot is designed for a browser-based concierge workflow with a secure property session. Tisonik remains available for the in-stay experience.' },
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
            <a href="#how" className="hover:text-[#8A6528]">How it works</a>
            <a href="#guest-experience" className="hover:text-[#8A6528]">Guest experience</a>
            <a href="#pilot" className="hover:text-[#8A6528]">Pilot pricing</a>
            <a href={TISONIK_HOTELS_URL} className="hover:text-[#8A6528]">Tisonik for hotels</a>
            <Link href="/airlines" className="hover:text-[#8A6528]">Airlines</Link>
          </nav>
          <Link href="/unlock" className="text-[12px] font-medium text-[#22323A]/80 underline underline-offset-4">Open a memory</Link>
          <Link href="/contact" className="inline-flex min-h-[42px] items-center rounded-md bg-[#22323A] px-4 text-[12px] font-semibold text-white transition hover:bg-[#34464F] sm:px-5">Request sample</Link>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-24">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.27em] text-[#8A6528]">Bespoke VIP welcome cards for luxury hospitality</p>
            <h1 className="mt-5 max-w-[680px] font-serif text-[43px] leading-[1.02] tracking-[-0.035em] sm:text-[58px] lg:text-[65px]">
              Turn every VIP check-in into<br />
              <span className="text-[#8A6528]">a memory they replay at home.</span>
            </h1>
            <p className="mt-7 max-w-[520px] text-[16px] leading-[1.8] text-[#22323A]/75 sm:text-[18px]">
              Replace the printed welcome note with a hotel-branded keepsake card and a short, personal video or voice greeting from your team. No guest app. No mandatory PMS integration.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a href="#pilot" className="inline-flex min-h-[50px] items-center justify-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Explore the $850 / 100-card pilot</a>
              <Link href="/contact" className="inline-flex min-h-[44px] items-center text-[13px] font-medium underline decoration-[#8A6528]/60 underline-offset-4">Request a physical sample</Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[620px]">
            <div className="rounded-[24px] border border-[#22323A]/10 bg-[#F0E8DC] p-4 shadow-[0_24px_65px_rgba(34,50,58,.10)] sm:p-7">
              <div className="grid gap-4">
                <Image src="/hotels/hotel-card.webp" alt="Front of the UNIKMO A6 hotel card with gold-foil archway crest on midnight navy" width={1480} height={1050} priority className="h-auto w-full rounded-[12px] shadow-[0_18px_32px_rgba(34,50,58,.22)]" sizes="(max-width:1023px) 90vw, 560px" />
                <Image src="/hotels/hotel-card-back.webp" alt="Back of the UNIKMO A6 hotel card with gold QR code and personal message panel" width={1480} height={1050} className="h-auto w-full rounded-[12px] shadow-[0_18px_32px_rgba(34,50,58,.22)]" sizes="(max-width:1023px) 90vw, 560px" />
              </div>
            </div>
          </figure>
        </section>

        <section className="border-y border-[#22323A]/10 bg-[#22323A] px-5 py-8 text-[#FCF9F4] sm:px-8">
          <div className="mx-auto grid max-w-[1180px] gap-6 sm:grid-cols-3 sm:gap-10">
            {[
              ['15-second personal greeting', 'A short message can make a VIP arrival feel exceptional.'],
              ['No guest app', 'A card and the phone’s browser are all the guest needs for the welcome.'],
              ['Three-year archive', 'Planned for the VIP pilot, with private playback and guest-controlled downloads.'],
            ].map(([title, copy]) => <div key={title}><p className="font-serif text-[25px] leading-tight">{title}</p><p className="mt-2 text-[13px] leading-relaxed text-[#FCF9F4]/75">{copy}</p></div>)}
          </div>
        </section>

        <section id="how" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[1180px]">
            <p className="text-[11px] font-semibold uppercase tracking-[.26em] text-[#8A6528]">Built for busy concierge and housekeeping teams</p>
            <h2 className="mt-3 max-w-[700px] font-serif text-[42px] leading-tight tracking-tight sm:text-[54px]">From blank card to pillow drop.</h2>
            <p className="mt-3 max-w-[660px] text-[14px] leading-relaxed text-[#22323A]/70">The pilot targets a simple scan, record and place workflow, with a reusable general manager welcome to minimize staff time.</p>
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

        <section id="guest-experience" className="scroll-mt-24 border-y border-[#22323A]/10 bg-[#F4EDE3] px-5 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1180px] gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-[11px] font-semibold tracking-[.26em] text-[#8A6528] uppercase">Luxury is personal</p>
              <h2 className="mt-4 font-serif text-[38px] leading-tight sm:text-[48px]">Start with the guests who will remember it most.</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['VIP & returning guests', 'Recognise their loyalty with a welcome that feels genuinely personal.'],
                ['Honeymoons & anniversaries', 'Recognise the occasion in the room and create something to take home.'],
                ['Departure memory keys', 'Pilot a farewell keepsake with guest-approved photos or clips from a private dinner, spa visit or excursion.'],
                ['Boutique & resort stays', 'Give your independent property its own distinctive arrival ritual.'],
              ].map(([title, copy]) => <article key={title} className="rounded-md bg-[#FCF9F4] p-5"><h3 className="font-serif text-[24px]">{title}</h3><p className="mt-2 text-[14px] leading-relaxed text-[#22323A]/70">{copy}</p></article>)}
            </div>
          </div>
        </section>

        <section className="px-5 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto max-w-[1180px]">
            <p className="text-[11px] font-semibold uppercase tracking-[.26em] text-[#8A6528]">Guest experience &amp; privacy</p>
            <h2 className="mt-3 font-serif text-[40px] leading-tight tracking-tight sm:text-[52px]">A keepsake built to last.</h2>
            <p className="mt-3 max-w-[710px] text-[15px] leading-relaxed text-[#22323A]/75">The following capabilities are the scope of the proposed hospitality pilot. We demonstrate and confirm each before accepting a pilot order.</p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {privacy.map(item => <article key={item.title} className="border-t border-[#8A6528]/35 py-5"><h3 className="font-serif text-[25px] leading-tight">{item.title}</h3><p className="mt-3 text-[14px] leading-relaxed text-[#22323A]/72">{item.copy}</p></article>)}
            </div>
          </div>
        </section>

        <section id="pilot" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[960px] rounded-2xl border border-[#22323A]/10 bg-white/45 p-8 text-center sm:p-12">
            <p className="text-[11px] font-semibold uppercase tracking-[.27em] text-[#8A6528]">The VIP hospitality pilot box</p>
            <h2 className="mx-auto mt-4 max-w-[750px] font-serif text-[39px] leading-[1.04] sm:text-[52px]">100 branded cards. $850.</h2>
            <p className="mx-auto mt-5 max-w-[640px] text-[16px] leading-[1.8] text-[#22323A]/75">One-time proposed pilot price: $8.50 per VIP arrival. The package is designed to include custom-branded cards, concierge setup, a reusable property welcome and three-year private media hosting. Artwork, card stock, shipping, capabilities and hosting terms are confirmed in the pilot agreement before any payment.</p>
            <p className="mx-auto mt-4 max-w-[640px] text-[15px] leading-[1.8] text-[#22323A]/75">The 100-card A6 pilot ships with UNIKMO’s standardized luxury navy-and-gold foil layout, personalized with the partner’s name or domain. Custom property or fleet illustrations, bespoke crests, or custom card stocks carry an additional design and print setup fee and require a 500-card minimum order.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/contact" className="inline-flex min-h-[50px] items-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Enquire about the 100-card pilot</Link>
              <Link href="/contact" className="inline-flex min-h-[50px] items-center rounded-md border border-[#22323A]/25 px-7 text-[13px] font-semibold">Request a sample card</Link>
            </div>
            <p className="mt-4 text-[12px] text-[#22323A]/60">No payment required to enquire.</p>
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
