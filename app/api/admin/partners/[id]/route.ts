import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { errorResponse, json } from '@/lib/partner-http';
import { getPartner, listBatches, listPartnerCards } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    const partner = getPartner(id);
    if (!partner) return json({ error: 'Partner not found' }, 404);
    return json({
      partner,
      batches: listBatches(id),
      cards: listPartnerCards(id).map((card) => ({
        id: card.id,
        kind: card.kind,
        printedLabel: card.printedLabel,
        revealUrl: card.revealUrl,
        activatedAt: card.activatedAt,
        viewCount: card.viewCount,
        guestFirstName: card.guestFirstName,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
