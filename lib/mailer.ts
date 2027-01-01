import nodemailer from 'nodemailer';

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  bcc?: string;
};

export type AdminAlert = {
  eventType: string;
  userName: string;
  userEmail: string;
  details: Record<string, string>;
  actionTaken: string;
};

type MailTransport = {
  send(message: MailMessage & { from: string }): Promise<void>;
};

const DEFAULT_FROM = 'UNIKMO <noreply@unikmo.com>';
const DEFAULT_ADMIN = 'mbanwie@gmail.com';

let testTransport: MailTransport | null = null;

export function setMailTransportForTests(transport: MailTransport | null): void {
  testTransport = transport;
}

export function mailFrom(): string {
  return process.env.MAIL_FROM?.trim() || DEFAULT_FROM;
}

export function adminNotifyEmail(): string {
  return process.env.ADMIN_NOTIFY_EMAIL?.trim() || DEFAULT_ADMIN;
}

export function berlinTimestamp(date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function adminAlertSubject(eventType: string, userName: string, userEmail: string): string {
  const name = userName.trim() || 'Unknown';
  const email = userEmail.trim() || 'unknown';
  return `[UNIKMO] New ${eventType}: ${name} (${email})`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char] || char));
}

export function adminAlertBody(alert: AdminAlert, at = new Date()): { html: string; text: string } {
  const rows = [
    ['Timestamp', `${berlinTimestamp(at)} Europe/Berlin`],
    ['Name', alert.userName.trim() || 'Unknown'],
    ['Email', alert.userEmail.trim() || 'unknown'],
    ...Object.entries(alert.details),
    ['Action taken', alert.actionTaken],
  ];
  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  const html = rows
    .map(([label, value]) => `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`)
    .join('');
  return { html, text };
}

function smtpSecure(): boolean {
  const raw = process.env.SMTP_SECURE?.trim().toLowerCase();
  if (raw === 'false' || raw === '0') return false;
  if (raw === 'true' || raw === '1') return true;
  return true;
}

function createSmtpTransport(): MailTransport {
  const host = process.env.SMTP_HOST?.trim() || 'mail.unikmo.com';
  const port = Number(process.env.SMTP_PORT?.trim() || '465');
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) {
    throw new Error('SMTP_USER and SMTP_PASS are required for SMTP delivery');
  }
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: smtpSecure(),
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 15000,
    auth: { user, pass },
  });
  return {
    async send(message) {
      await transporter.sendMail({
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
        ...(message.text ? { text: message.text } : {}),
        ...(message.replyTo ? { replyTo: message.replyTo } : {}),
        ...(message.bcc ? { bcc: message.bcc } : {}),
      });
    },
  };
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<void> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Mail API returned ${response.status}`);
  }
}

function createResendTransport(): MailTransport {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new Error('RESEND_API_KEY is required when MAIL_TRANSPORT=resend');
  return {
    async send(message) {
      await postJson(
        'https://api.resend.com/emails',
        { Authorization: `Bearer ${key}` },
        {
          from: message.from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          ...(message.text ? { text: message.text } : {}),
          ...(message.replyTo ? { reply_to: message.replyTo } : {}),
          ...(message.bcc ? { bcc: [message.bcc] } : {}),
        },
      );
    },
  };
}

function createMailgunTransport(): MailTransport {
  const key = process.env.MAILGUN_API_KEY?.trim();
  const domain = process.env.MAILGUN_DOMAIN?.trim();
  if (!key || !domain) {
    throw new Error('MAILGUN_API_KEY and MAILGUN_DOMAIN are required when MAIL_TRANSPORT=mailgun');
  }
  return {
    async send(message) {
      const body = new URLSearchParams({
        from: message.from,
        to: message.to,
        subject: message.subject,
        html: message.html,
      });
      if (message.text) body.set('text', message.text);
      if (message.replyTo) body.set('h:Reply-To', message.replyTo);
      if (message.bcc) body.set('bcc', message.bcc);
      const response = await fetch(`https://api.mailgun.net/v3/${domain}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`api:${key}`).toString('base64')}`,
        },
        body,
      });
      if (!response.ok) throw new Error(`Mailgun returned ${response.status}`);
    },
  };
}

function activeTransport(): MailTransport {
  if (testTransport) return testTransport;
  const mode = (process.env.MAIL_TRANSPORT || 'smtp').trim().toLowerCase();
  if (mode === 'resend') return createResendTransport();
  if (mode === 'mailgun') return createMailgunTransport();
  return createSmtpTransport();
}

export async function sendMail(message: MailMessage): Promise<void> {
  await activeTransport().send({ ...message, from: mailFrom() });
}

export async function sendAdminAlert(alert: AdminAlert): Promise<void> {
  const body = adminAlertBody(alert);
  await sendMail({
    to: adminNotifyEmail(),
    subject: adminAlertSubject(alert.eventType, alert.userName, alert.userEmail),
    html: body.html,
    text: body.text,
  });
}

/** Fire-and-forget admin alert. Never throws to the caller. */
export function notifyAdmin(alert: AdminAlert): void {
  void sendAdminAlert(alert).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'unknown';
    console.error('UNIKMO admin alert failed', { eventType: alert.eventType, message });
  });
}
