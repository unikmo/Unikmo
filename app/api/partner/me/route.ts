import { NextRequest } from 'next/server';
import { verifiedPartnerFromRequest } from '@/lib/partner-auth';
import { errorResponse, json } from '@/lib/partner-http';
import { listPartnerCards } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const partner = verifiedPartnerFromRequest(request);
    const cards = listPartnerCards(partner.id);
    return json({
      partner: {
        id: partner.id,
        type: partner.type,
        name: partner.name,
        digitalCredits: partner.digitalCredits,
      },
      cards: cards.map((card) => ({
        id: card.id,
        kind: card.kind,
        printedLabel: card.printedLabel,
        revealUrl: card.activatedAt ? card.revealUrl : null,
        guestFirstName: card.guestFirstName,
        context: card.context,
        activatedAt: card.activatedAt,
        viewCount: card.viewCount,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
