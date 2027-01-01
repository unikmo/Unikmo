import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { mailFrom, sendMail } from '@/lib/mailer';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('admin-token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const payload = await verifyToken(token);
    if (!payload?.roles?.includes('admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { testEmail } = await request.json();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!testEmail || !emailRegex.test(testEmail)) {
      return NextResponse.json({ error: 'Enter a valid test email address.' }, { status: 400 });
    }

    await sendMail({
      to: testEmail,
      subject: 'UNIKMO mail test',
      html: '<p>UNIKMO mail delivery is working.</p>',
      text: 'UNIKMO mail delivery is working.',
    });

    return NextResponse.json({
      success: true,
      message: 'Test email sent.',
      from: mailFrom(),
    });
  } catch (error) {
    console.error('UNIKMO test email failed', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Test email failed. Check the server log.' }, { status: 502 });
  }
}
