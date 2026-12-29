import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { assertSameOrigin, errorResponse, json } from '@/lib/partner-http';
import { createBatch, listBatches } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    const { id } = await params;
    return json({ batches: listBatches(id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    assertSameOrigin(request);
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const result = createBatch(id, body?.start, body?.end);
    return json(
      {
        batch: result.batch,
        cards: result.cards.map((card) => ({
          printedLabel: card.printedLabel,
          revealUrl: card.revealUrl,
        })),
      },
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
