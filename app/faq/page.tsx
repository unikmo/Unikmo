import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Existing card support | UNIKMO',
  description: 'Help with existing cards, private memories, QR and access codes, privacy, and hotel pilot enquiries.',
  alternates: { canonical: 'https://www.unikmo.com/faq' },
};

const FAQ_ITEMS = [
  { q: 'How do I open an existing UNIKMO memory?', a: 'Scan the QR code on your card and follow the instructions, or use Open a memory and enter your private Moment Key. No recipient account or app is required.' },
  { q: 'Can I still use my existing card?', a: 'Yes. Existing UNIKMO cards and orders remain supported. For help with your order, card, or previous Curated UNIKMO purchase, contact our team.' },
  { q: 'Can I order an individual gift card?', a: 'Individual consumer gifting is paused while we focus on luxury hospitality. Existing orders and memories remain supported.' },
  { q: 'What can I upload to an existing eligible memory?', a: 'You can add a video, photo, voice note, or written message in accordance with the instructions for your card.' },
  { q: 'Is the memory private?', a: 'Memories are private by default. Access requires the UNIKMO link and card’s private code. Keep your private code within the people you intend to share it with.' },
  { q: 'Can I change a submitted memory?', a: 'Once a Moment is submitted, it cannot currently be edited or reassigned. Contact support if you need help.' },
  { q: 'What happens if the card or private code is lost?', a: 'Contact UNIKMO support with your order details. We will review the available recovery or replacement options; access cannot be guaranteed without verification.' },
  { q: 'How long will my memory remain available?', a: 'UNIKMO aims to provide long-term access, but does not promise permanent storage. Existing purchase terms continue to apply; contact support for the details of your order.' },
  { q: 'How can my hotel try UNIKMO?', a: 'Contact us about your property and the VIP or celebration stays you would like to include. We will agree on branding, scope, and terms for your pilot.' },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function FaqPage() {
  return (
    <div className="min-h-screen bg-[#FCF9F4] text-[#22323A]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <header className="sticky top-0 z-40 border-b border-[#22323A]/[0.07] bg-[#FCF9F4]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1240px] items-center px-5 sm:px-8">
          <Link href="/" aria-label="UNIKMO home"><Image src="/unikmo-logo-header.png" alt="UNIKMO — The Key to Your Memory" width={729} height={220} priority className="h-8 w-auto sm:h-9" /></Link>
          <nav className="ml-auto hidden items-center gap-7 text-[12px] text-[#22323A]/65 md:flex">
            <Link href="/#how" className="hover:text-[#B38846]">How it works</Link>
            <Link href="/faq" className="text-[#B38846]">FAQ</Link>
          </nav>
          <Link href="/unlock" className="ml-auto rounded-lg bg-[#B38846] px-5 py-3 text-[12px] font-medium text-white transition hover:bg-[#9F783D] md:ml-8">Open a memory</Link>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="px-5 pb-12 pt-12 text-center sm:px-8 sm:pb-16 sm:pt-16">
          <div className="mx-auto max-w-[820px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.3em] text-[#B38846]">Customer support</p>
            <h1 className="mt-4 font-serif text-[36px] leading-[1.04] tracking-[-0.025em] sm:text-[46px]">Your memories, still yours.</h1>
            <p className="mx-auto mt-5 max-w-[700px] text-[15px] leading-[1.7] text-[#22323A]/68 sm:text-[16px]">
              <strong className="font-semibold text-[#22323A]">A physical card that unlocks your private video, voice note, photo or message.</strong> Here is how to access and receive support for existing cards.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link href="/unlock" className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#B38846] px-7 text-[12px] font-medium text-white transition hover:bg-[#9F783D]">Open a memory</Link>
              <Link href="/#how" className="inline-flex min-h-[44px] items-center text-[12px] font-medium text-[#22323A]/68 underline decoration-[#B38846]/45 underline-offset-4">For hotels</Link>
            </div>
          </div>

          <div className="mx-auto mt-9 max-w-[660px] rounded-[24px] border border-[#22323A]/[0.07] bg-[radial-gradient(circle_at_50%_38%,#FFFDF9_0%,#F2E8DE_58%,#E4D6C8_100%)] p-6 shadow-[0_20px_55px_rgba(34,50,58,.08)]">
            <div className="relative aspect-[3/2] overflow-hidden rounded-[14px] border border-white/60 bg-[#F9F4EE] shadow-[0_20px_38px_rgba(40,30,20,.14)]">
              <Image src="/cardfrontunikmo.jpg" alt="UNIKMO Single Key card" fill className="object-contain p-3" sizes="(max-width:760px) 84vw, 620px" />
            </div>
          </div>
        </section>

        <section className="border-y border-[#22323A]/[0.06] bg-[#F7F0E8] px-5 py-12 sm:px-8 sm:py-16">
          <div className="mx-auto max-w-[900px] divide-y divide-[#22323A]/[0.08] border-y border-[#22323A]/[0.08]">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left font-serif text-[20px] leading-[1.25] sm:text-[22px]">
                  {item.q}
                  <span className="shrink-0 text-[#B38846] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[760px] pb-6 pr-10 text-[14px] leading-[1.75] text-[#22323A]/66 sm:text-[15px]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-5 py-14 text-center sm:px-8 sm:py-16">
          <div className="mx-auto max-w-[760px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.25em] text-[#B38846]">Customer support</p>
            <h2 className="mt-3 font-serif text-[32px] leading-[1.06] sm:text-[40px]">Need help with your existing card?</h2>
            <p className="mx-auto mt-4 max-w-[620px] text-[14px] leading-[1.7] text-[#22323A]/62">Access your existing private memory or contact us for help with your card.</p>
            <Link href="/unlock" className="mt-7 inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#B38846] px-8 text-[12px] font-medium text-white transition hover:bg-[#9F783D]">Open a memory</Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
