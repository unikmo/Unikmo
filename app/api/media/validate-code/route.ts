import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import MomentCode from '@/models/MomentCode';
import { isRetailKeyEligible } from '@/lib/retail-key-eligibility';
import { normalizeMomentKey } from '@/lib/code-generator';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = normalizeMomentKey(searchParams.get('code') || '');

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    await connectDB();

    const momentCode = await MomentCode.findOne({ code }).select('status retailPack');

    if (!momentCode) {
      return NextResponse.json(
        {
          valid: false,
          reason: 'invalid',
          error: 'We could not find this Moment Key. Please check it and try again.',
          message: 'We could not find this Moment Key. Keys look like XXXX-XXXX.',
        },
        { status: 200 }
      );
    }

    if (!await isRetailKeyEligible(momentCode)) return NextResponse.json({ valid: false, reason: 'not_sold', message: 'This Moment Key has not been activated at checkout.' });

    if (momentCode.status === 'revoked') {
      return NextResponse.json(
        {
          valid: false,
          reason: 'revoked',
          error: 'This code is unavailable.',
          message:
            'This code is not available from UNIKMO. Please contact the UNIKMO team — we will be happy to help.',
        },
        { status: 200 }
      );
    }

    if (momentCode.status !== 'new') {
      return NextResponse.json(
        {
          valid: false,
          reason: 'claimed',
          error: 'This moment has already been unlocked.',
          message:
            'This code has already been used. If you need help, please contact the UNIKMO team.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error: any) {
    console.error('Code validation error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
