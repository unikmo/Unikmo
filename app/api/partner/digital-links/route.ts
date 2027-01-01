import { NextRequest } from 'next/server';
import { verifiedPartnerFromRequest } from '@/lib/partner-auth';
import { assertSameOrigin, errorResponse, json } from '@/lib/partner-http';
import { createDigitalReveal, getPartner } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const partner = verifiedPartnerFromRequest(request);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const card = createDigitalReveal(partner.id, {
      guestFirstName: body?.guestFirstName,
      context: body?.context,
      videoUrl: body?.videoUrl,
      message: body?.message,
    });
    const updated = getPartner(partner.id);
    return json({
      revealUrl: card.revealUrl,
      card: {
        id: card.id,
        guestFirstName: card.guestFirstName,
        context: card.context,
        viewCount: card.viewCount,
      },
      digitalCredits: updated?.digitalCredits ?? 0,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
