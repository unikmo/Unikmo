import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { assertSameOrigin, errorResponse, json } from '@/lib/partner-http';
import { issueMagicLink, revokeMagicLinks } from '@/lib/partner-store';
import { publicOrigin } from '@/lib/partner-validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    assertSameOrigin(request);
    const { id } = await params;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    if (body?.revoke === true) {
      revokeMagicLinks(id);
      return json({ revoked: true });
    }
    const issued = issueMagicLink(id);
    return json({
      expiresAt: issued.expiresAt,
      loginUrl: `${publicOrigin()}${issued.loginPath}`,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
