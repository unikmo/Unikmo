import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { errorResponse, json, assertSameOrigin } from '@/lib/partner-http';
import { createPartner, listPartners } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    return json({ partners: listPartners() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    assertSameOrigin(request);
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const partner = createPartner({
      type: body?.type,
      name: body?.name,
      contactName: body?.contactName,
      contactEmail: body?.contactEmail,
      contactPhone: body?.contactPhone,
    });
    return json({ partner }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
