import { NextRequest } from 'next/server';
import { verifiedPartnerFromRequest } from '@/lib/partner-auth';
import { assertSameOrigin, checkRateLimit, clientIp, errorResponse, json } from '@/lib/partner-http';
import { activatePhysicalCard } from '@/lib/partner-store';
import { PartnerRateLimitError } from '@/lib/partner-validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const partner = verifiedPartnerFromRequest(request);
    if (!checkRateLimit(`partner-activate:${partner.id}:${clientIp(request)}`, 20, 60_000)) {
      throw new PartnerRateLimitError();
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const card = activatePhysicalCard(partner.id, {
      printedLabel: body?.printedLabel,
      guestFirstName: body?.guestFirstName,
      context: body?.context,
      videoUrl: body?.videoUrl,
      message: body?.message,
    });
    return json({
      revealUrl: card.revealUrl,
      printedLabel: card.printedLabel,
      card: {
        id: card.id,
        guestFirstName: card.guestFirstName,
        context: card.context,
        viewCount: card.viewCount,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
