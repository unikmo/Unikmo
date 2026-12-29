import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/partner-auth';
import { applyNoIndex, errorResponse } from '@/lib/partner-http';
import { batchCsv, getBatch } from '@/lib/partner-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; batchId: string }> },
) {
  try {
    await requireAdmin(request);
    const { id, batchId } = await params;
    const batch = getBatch(id, batchId);
    if (!batch) {
      return applyNoIndex(NextResponse.json({ error: 'Batch not found' }, { status: 404 }));
    }
    const csv = batchCsv(id, batchId);
    const filename = `unikmo-${batch.prefix}-${batch.startNumber}-${batch.endNumber}.csv`;
    return applyNoIndex(
      new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
        },
      }),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
