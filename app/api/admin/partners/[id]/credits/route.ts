import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { assertSameOrigin, errorResponse, json } from '@/lib/partner-http';
import { assignCredits } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    assertSameOrigin(request);
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const partner = assignCredits(id, body?.count);
    return json({ partner });
  } catch (error) {
    return errorResponse(error);
  }
}
