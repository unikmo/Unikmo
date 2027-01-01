import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import AirlinePilotForm from '@/components/AirlinePilotForm';

const title = 'UNIKMO for Airlines | Personal human recovery for delayed baggage';
const description =
  'Turn 24-hour delayed baggage into a personal human recovery: a 15-second personalized recovery video delivered by SMS/email when a bag is located, paired with a physical UNIKMO QR card included with the delivered baggage or mailed directly to the passenger\'s home address.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://www.unikmo.com/airlines' },
  openGraph: {
    title: 'UNIKMO for Airlines | Turn 24-hour delayed baggage into a personal human recovery.',
    description,
    url: 'https://www.unikmo.com/airlines',
    images: [{ url: '/airlines/airline-card.webp', alt: 'UNIKMO A6 airline recovery card' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/airlines/airline-card.webp'],
  },
};

const steps = [
  {
    label: '01 / Trigger',
    copy: 'Start on delay or courier dispatch by webhook, CSV, or the partner portal.',
  },
  {
    label: '02 / Recover',
    copy: 'Send a video that greets the passenger and confirms bag status.',
  },
  {
    label: '03 / Deliver',
    copy: 'The card is included with the delivered baggage or mailed directly to the passenger, alongside the instant digital video link.',
  },
];

export default function AirlinesPage() {
  return (
    <div className="min-h-screen bg-[#FCF9F4] text-[#22323A]">
      <header className="sticky top-0 z-40 border-b border-[#22323A]/10 bg-[#FCF9F4]/95 backdrop-blur">
        <div className="mx-auto flex min-h-[72px] max-w-[1240px] flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 sm:px-8">
          <Link href="/" aria-label="UNIKMO home" className="mr-auto inline-flex shrink-0">
            <Image src="/unikmo-logo-header.png" alt="UNIKMO" width={729} height={220} priority className="h-8 w-auto sm:h-9" />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-[13px] font-medium md:flex">
            <Link href="/#how" className="hover:text-[#8A6528]">How it works</Link>
            <Link href="/#guest-experience" className="hover:text-[#8A6528]">Guest experience</Link>
            <Link href="/#pilot" className="hover:text-[#8A6528]">Pilot pricing</Link>
            <Link href="/airlines" aria-current="page" className="text-[#8A6528]">Airlines</Link>
          </nav>
          <Link href="/unlock" className="text-[12px] font-medium text-[#22323A]/80 underline underline-offset-4">Open a memory</Link>
          <a href="#enquiry" className="inline-flex min-h-[42px] items-center rounded-md bg-[#22323A] px-4 text-[12px] font-semibold text-white transition hover:bg-[#34464F] sm:px-5">Request pilot</a>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-24">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.27em] text-[#8A6528]">Personal baggage recovery for airlines</p>
            <h1 data-editorial="headline" className="mt-5 max-w-[680px] font-serif text-[43px] leading-[1.02] tracking-[-0.035em] sm:text-[58px] lg:text-[65px]">
              Turn 24-hour delayed baggage into a personal human recovery.
            </h1>
            <p data-editorial="subhead" className="mt-7 max-w-[520px] text-[16px] leading-[1.8] text-[#22323A]/75 sm:text-[18px]">
              Send a 15-second video by SMS or email when the bag is found. The card travels with the baggage or by mail.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a href="#enquiry" className="inline-flex min-h-[50px] items-center justify-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Request the 30-day single-hub pilot</a>
              <a href="#how" className="inline-flex min-h-[44px] items-center text-[13px] font-medium underline decoration-[#8A6528]/60 underline-offset-4">See how it works</a>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[620px]">
            <div className="rounded-[24px] border border-[#22323A]/10 bg-[#F0E8DC] p-4 shadow-[0_24px_65px_rgba(34,50,58,.10)] sm:p-7">
              <div className="grid gap-4">
                <Image src="/airlines/airline-card.webp" alt="Front of the UNIKMO A6 airline card with gold-foil airplane and luggage-tag emblem on midnight navy" width={1480} height={1050} priority className="h-auto w-full rounded-[12px] shadow-[0_18px_32px_rgba(34,50,58,.22)]" sizes="(max-width:1023px) 90vw, 560px" />
                <Image src="/airlines/airline-card-back.webp" alt="Back of the UNIKMO A6 airline card with gold QR code and personal message panel" width={1480} height={1050} className="h-auto w-full rounded-[12px] shadow-[0_18px_32px_rgba(34,50,58,.22)]" sizes="(max-width:1023px) 90vw, 560px" />
              </div>
            </div>
          </figure>
        </section>

        <section className="border-y border-[#22323A]/10 bg-[#22323A] px-5 py-8 text-[#FCF9F4] sm:px-8">
          <div className="mx-auto grid max-w-[1180px] gap-6 sm:grid-cols-3 sm:gap-10">
            {[
              ['15-second recovery video', 'Greets the passenger by first name.'],
              ['SMS or email', 'Sent when the bag is located, with the delivery window.'],
              ['Physical QR card', 'Travels with the bag or goes to the home address.'],
            ].map(([t, copy]) => <div key={t}><p className="font-serif text-[25px] leading-tight">{t}</p><p className="mt-2 text-[13px] leading-relaxed text-[#FCF9F4]/75">{copy}</p></div>)}
          </div>
        </section>

        <section id="how" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[1180px]">
            <p className="text-[11px] font-semibold uppercase tracking-[.26em] text-[#8A6528]">Built for baggage service and recovery teams</p>
            <h2 className="mt-3 max-w-[700px] font-serif text-[42px] leading-tight tracking-tight sm:text-[54px]">From delay alert to returned bag.</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <article key={step.label} className="border-t border-[#8A6528]/35 bg-white/40 px-6 py-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-[#8A6528]">{step.label}</p>
                  <p className="mt-4 font-serif text-[26px] leading-[1.2]">{step.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="pilot" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:py-24">
          <div className="mx-auto max-w-[960px] rounded-2xl border border-[#22323A]/10 bg-white/45 p-8 text-center sm:p-12">
            <p className="text-[11px] font-semibold uppercase tracking-[.27em] text-[#8A6528]">Pilot offer</p>
            <h2 className="mx-auto mt-4 max-w-[800px] font-serif text-[34px] leading-[1.08] sm:text-[46px]">Test one arrival hub for 30 days.</h2>
            <p className="mx-auto mt-5 max-w-[680px] text-[15px] leading-[1.8] text-[#22323A]/75">The 100-card pilot uses the standardized luxury navy-and-gold foil layout, with the partner name or domain. Custom art or card stock adds a setup fee and needs a 500-card minimum order.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a href="#enquiry" className="inline-flex min-h-[50px] items-center rounded-md bg-[#22323A] px-7 text-[13px] font-semibold text-white hover:bg-[#34464F]">Enquire about the pilot</a>
            </div>
          </div>
        </section>

        <section id="enquiry" className="scroll-mt-24 border-t border-[#22323A]/10 bg-[#F4EDE3] px-5 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1080px] gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[.26em] text-[#8A6528]">Direct pilot enquiry</p>
              <h2 className="mt-4 font-serif text-[38px] leading-tight sm:text-[48px]">Start your single-hub pilot.</h2>
              <p className="mt-4 max-w-[420px] text-[14px] leading-relaxed text-[#22323A]/75">Send the airline and hub. We follow up with setup.</p>
            </div>
            <AirlinePilotForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
