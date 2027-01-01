import { NextRequest } from 'next/server';
import { PARTNER_SESSION_COOKIE, partnerCookieOptions } from '@/lib/partner-auth';
import { assertSameOrigin, checkRateLimit, clientIp, errorResponse, json } from '@/lib/partner-http';
import { consumeMagicLink } from '@/lib/partner-store';
import { notifyAdmin } from '@/lib/mailer';
import { PartnerRateLimitError } from '@/lib/partner-validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    if (!checkRateLimit(`partner-login:${clientIp(request)}`, 10, 60_000)) {
      throw new PartnerRateLimitError();
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    const result = consumeMagicLink(token);
    if (result.firstVerification) {
      notifyAdmin({
        eventType: 'PartnerActivated',
        userName: result.partner.contactName || result.partner.name,
        userEmail: result.partner.contactEmail || 'unknown',
        details: {
          Partner: result.partner.name,
          Type: result.partner.type,
          'Partner id': result.partner.id,
        },
        actionTaken: 'Magic link accepted, partner marked verified, and a portal session started.',
      });
    }
    const response = json({
      partner: {
        id: result.partner.id,
        type: result.partner.type,
        name: result.partner.name,
        digitalCredits: result.partner.digitalCredits,
      },
    });
    response.cookies.set(PARTNER_SESSION_COOKIE, result.sessionToken, partnerCookieOptions());
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
