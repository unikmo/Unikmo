import { headers } from 'next/headers';
import { getRevealByToken, incrementRevealViews } from '@/lib/partner-store';
import { isObviousBot } from '@/lib/partner-validate';
import { isRevealToken } from '@/lib/partner-tokens';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export default async function RevealPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isRevealToken(token)) {
    return <RevealShell title="This link is not available." />;
  }

  const card = getRevealByToken(token);
  if (!card || !card.activatedAt) {
    return <RevealShell title="This card is not ready yet." copy="Please contact the hotel, airline, or UNIKMO concierge who gave you this card." />;
  }

  const headerStore = await headers();
  if (!isObviousBot(headerStore.get('user-agent'))) {
    incrementRevealViews(token);
  }

  return (
    <main className="min-h-screen bg-[#FCF9F4] px-6 py-20 text-center text-[#22323A]">
      <div className="mx-auto max-w-xl">
        <p className="text-xs uppercase tracking-[.3em] text-[#B38846]">A personal message</p>
        <h1 className="mt-6 font-serif text-5xl">
          {card.guestFirstName ? `For ${card.guestFirstName}` : 'For you'}
        </h1>
        {card.context && <p className="mt-4 text-sm uppercase tracking-[.2em] text-[#22323A]/60">{card.context}</p>}
        {card.videoUrl && (
          <video src={card.videoUrl} controls playsInline className="mt-10 w-full rounded-2xl" />
        )}
        {card.message && <p className="mt-8 text-lg leading-8">{card.message}</p>}
      </div>
    </main>
  );
}

function RevealShell({ title, copy }: { title: string; copy?: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#FCF9F4] p-8 text-center text-[#22323A]">
      <div>
        <h1 className="font-serif text-4xl">{title}</h1>
        {copy && <p className="mt-4 max-w-md text-sm leading-6">{copy}</p>}
      </div>
    </main>
  );
}
