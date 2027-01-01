import { NextRequest, NextResponse } from 'next/server';
import { insertAirlineEnquiry } from '@/lib/airline-enquiries-db';
import { notifyAdmin } from '@/lib/mailer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (str(body?.website)) {
    return NextResponse.json({ success: true });
  }

  const name = str(body?.name);
  const airline = str(body?.airline);
  const role = str(body?.role);
  const email = str(body?.email).toLowerCase();
  const hub = str(body?.hub);
  const message = str(body?.message);

  if (!name || name.length > 120) {
    return NextResponse.json({ error: 'Enter your name.' }, { status: 400 });
  }
  if (!airline || airline.length > 160) {
    return NextResponse.json({ error: 'Enter your airline.' }, { status: 400 });
  }
  if (role.length > 120) {
    return NextResponse.json({ error: 'Role is too long.' }, { status: 400 });
  }
  if (!emailRegex.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'Enter a valid work email address.' }, { status: 400 });
  }
  if (!hub || hub.length > 120) {
    return NextResponse.json({ error: 'Enter your hub or airport.' }, { status: 400 });
  }
  if (message.length > 4000) {
    return NextResponse.json({ error: 'Message is too long (up to 4,000 characters).' }, { status: 400 });
  }

  try {
    const id = insertAirlineEnquiry({ name, airline, role, email, hub, message });
    notifyAdmin({
      eventType: 'AirlineEnquiry',
      userName: name,
      userEmail: email,
      details: {
        Airline: airline,
        Role: role || 'Not given',
        Hub: hub,
        Message: message || 'None',
        'Enquiry id': String(id),
      },
      actionTaken: 'Saved the airline pilot enquiry and queued an admin alert.',
    });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('UNIKMO airline enquiry store failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Your enquiry could not be saved. Please try again later.' }, { status: 500 });
  }
}
