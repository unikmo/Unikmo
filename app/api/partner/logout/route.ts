import { NextRequest } from 'next/server';
import { PARTNER_SESSION_COOKIE, logoutPartner } from '@/lib/partner-auth';
import { assertSameOrigin, errorResponse, json } from '@/lib/partner-http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    logoutPartner(request);
    const response = json({ success: true });
    response.cookies.set(PARTNER_SESSION_COOKIE, '', { ...{ httpOnly: true, path: '/' }, maxAge: 0 });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
