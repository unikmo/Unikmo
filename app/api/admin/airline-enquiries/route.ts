import { NextRequest, NextResponse } from 'next/server';
import {
  countNewAirlineEnquiries,
  listAirlineEnquiries,
  markAirlineEnquiriesSeen,
} from '@/lib/airline-enquiries-db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Admin auth is enforced by middleware for /api/admin/*.
export async function GET(request: NextRequest) {
  try {
    if (request.nextUrl.searchParams.get('count') === '1') {
      return NextResponse.json({ newCount: countNewAirlineEnquiries() });
    }
    const newCount = countNewAirlineEnquiries();
    const enquiries = listAirlineEnquiries();
    return NextResponse.json({ enquiries, newCount });
  } catch (error) {
    console.error('UNIKMO airline enquiries read failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Could not load airline pilot enquiries.' }, { status: 500 });
  }
}

export async function POST() {
  try {
    markAirlineEnquiriesSeen();
    return NextResponse.json({ success: true, newCount: 0 });
  } catch {
    return NextResponse.json({ error: 'Could not update airline pilot enquiries.' }, { status: 500 });
  }
}
