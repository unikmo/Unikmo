import { NextRequest, NextResponse } from 'next/server';
import { insertContactMessage } from '@/lib/contact-messages-db';
import { notifyAdmin } from '@/lib/mailer';

export const runtime = 'nodejs';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!emailRegex.test(email) || email.length > 254 || /[\r\n]/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }
    if (!message || message.length > 10000) {
      return NextResponse.json({ error: 'Enter a message (up to 10,000 characters).' }, { status: 400 });
    }

    const id = insertContactMessage(email, message);
    notifyAdmin({
      eventType: 'Contact',
      userName: email,
      userEmail: email,
      details: { Message: message, 'Contact id': String(id) },
      actionTaken: 'Saved the contact message and queued an admin alert.',
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('UNIKMO contact save failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Could not save your message. Please try again.' }, { status: 500 });
  }
}
