import type { DeliveryType } from './code-generator';
import { sendMail } from './mailer';
import { buildMomentCodesEmailHtml, MOMENT_CODES_EMAIL_SUBJECT } from './moment-code-email-html';

export async function sendEmail(to: string, subject: string, html: string, text?: string): Promise<boolean> {
  try {
    await sendMail({ to, subject, html, text });
    return true;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'unknown';
    console.error('UNIKMO mail send failed', { message });
    return false;
  }
}

export async function sendMomentCodesEmail(
  to: string,
  codes: string[],
  orderId: string,
  deliveryType?: DeliveryType,
): Promise<void> {
  const baseUrl = (process.env.BASE_URL || 'https://unikmo.com').replace(/\/$/, '');
  const { html, text } = buildMomentCodesEmailHtml({ codes, orderId, baseUrl, deliveryType });
  const success = await sendEmail(to, MOMENT_CODES_EMAIL_SUBJECT, html, text);
  if (!success) {
    throw new Error('Failed to send email');
  }
}

export async function sendUnlockNotificationEmail(params: {
  to: string;
  code: string;
  unlockedAt?: Date;
}): Promise<void> {
  const baseUrl = (process.env.BASE_URL || 'https://unikmo.com').replace(/\/$/, '');
  const unlockedAtText = (params.unlockedAt || new Date()).toLocaleString('en-GB', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const subject = 'Your UNIKMO moment was unlocked';
  const html = `
  <!DOCTYPE html>
  <html>
    <body style="font-family:Arial,sans-serif;color:#22323A;background:#FCF9F4;padding:32px 16px">
      <div style="max-width:560px;margin:0 auto;background:#fff;padding:28px">
        <p style="letter-spacing:.16em;font-size:12px">UNIKMO</p>
        <h1 style="font-size:24px;font-weight:normal">Your moment was unlocked</h1>
        <p>Moment Key: <strong>${params.code}</strong></p>
        <p>Unlocked at ${unlockedAtText} Europe/Berlin.</p>
        <p><a href="${baseUrl}/unlock">Open the unlock page</a></p>
      </div>
    </body>
  </html>
  `;
  const text = `Your UNIKMO moment was unlocked.\nMoment Key: ${params.code}\nUnlocked at ${unlockedAtText} Europe/Berlin.\n${baseUrl}/unlock`;

  const success = await sendEmail(params.to, subject, html, text);
  if (!success) {
    throw new Error('Failed to send unlock notification email');
  }
}
