/**
 * Warm transactional Moment Keys email.
 * Rendered with email-safe tables and inline styles for Outlook and mobile clients.
 */
import type { DeliveryType } from './code-generator';

type BuildArgs = {
  codes: string[];
  orderId: string;
  baseUrl?: string;
  deliveryType?: DeliveryType;
};

export const MOMENT_CODES_EMAIL_SUBJECT = 'Your UNIKMO keepsake is ready to fill with memories';

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function openingCopy(count: number): string {
  if (count === 1) {
    return 'Thank you for choosing UNIKMO. Your Moment Key is ready — now comes the best part: filling it with the photos, videos, and words you never want someone to forget. Whenever they open it, they\'ll feel that moment all over again.';
  }
  return 'Thank you for choosing UNIKMO. Your Moment Keys are ready — now comes the best part: filling them with the photos, videos, and words you never want someone to forget. Whenever they open one, they\'ll feel that moment all over again.';
}

function stepCopy(count: number): { lead: string; body: string }[] {
  const beside = count === 1 ? 'your key' : 'each key';
  const write = count === 1 ? 'the key' : 'each key';
  return [
    {
      lead: '1. Make it theirs.',
      body: `Open the Personalize link next to ${beside} and add the photos, videos, or note that capture your story.`,
    },
    {
      lead: '2. Hand it over.',
      body: `Write ${write} on your keepsake card (or share it privately) so they can unlock it at unikmo.com/unlock.`,
    },
    {
      lead: '3. Keep the magic safe.',
      body: 'Hold onto any unused keys until you\'re ready to gift them.',
    },
  ];
}

function fulfillmentCopy(count: number, deliveryType?: DeliveryType): string {
  const physical = deliveryType === 'physical' || deliveryType === 'split';
  if (physical) {
    if (count === 1) {
      return 'Your Moment Key is ready to personalize right now, and your physical keepsake card is on its way separately.';
    }
    return 'Your Moment Keys are ready to personalize right now, and your physical keepsake cards are on their way separately.';
  }
  if (count === 1) {
    return 'Your Moment Key is ready to personalize right now — share it digitally whenever you\'re ready to give it.';
  }
  return 'Your Moment Keys are ready to personalize right now — share them digitally whenever you\'re ready to give them.';
}

export function buildMomentCodesEmailHtml({ codes, orderId, baseUrl, deliveryType }: BuildArgs): { html: string; text: string } {
  const origin = (baseUrl || 'https://unikmo.com').replace(/\/$/, '');
  const uploadUrl = `${origin}/upload`;
  const unlockUrl = `${origin}/unlock`;
  const safeOrder = escapeHtml(orderId);
  const count = codes.length;
  const opening = openingCopy(count);
  const steps = stepCopy(count);
  const fulfillment = fulfillmentCopy(count, deliveryType);
  const keyLabel = count === 1 ? 'Your Moment Key' : 'Your Moment Keys';
  const buttonLabel = count === 1 ? 'Personalize your moment' : 'Personalize your moments';

  const rows = codes.map((code, index) => {
    const safeCode = escapeHtml(code);
    const personalizedUrl = `${uploadUrl}?code=${encodeURIComponent(code)}`;
    return `<tr>
      <td style="padding:14px 16px;border-bottom:1px solid #e8e1d7;font:12px Arial,sans-serif;color:#857969;vertical-align:middle">${String(index + 1).padStart(2, '0')}</td>
      <td style="padding:14px 8px;border-bottom:1px solid #e8e1d7;font:600 15px 'Courier New',Courier,monospace;letter-spacing:.6px;color:#23313a;word-break:break-word">${safeCode}</td>
      <td style="padding:14px 14px;border-bottom:1px solid #e8e1d7;text-align:right"><a href="${escapeHtml(personalizedUrl)}" style="font:13px Arial,sans-serif;color:#23313a;text-decoration:underline">Personalize</a></td>
    </tr>`;
  }).join('');

  const stepsHtml = steps.map((step) => {
    const body = step.lead.startsWith('2.')
      ? escapeHtml(step.body).replace(
          'unikmo.com/unlock',
          `<a href="${escapeHtml(unlockUrl)}" style="color:#23313a">unikmo.com/unlock</a>`,
        )
      : escapeHtml(step.body);
    return `<p style="font:15px/1.7 Arial,sans-serif;color:#3d4548;margin:0 0 12px"><strong style="color:#23313a">${escapeHtml(step.lead)}</strong> ${body}</p>`;
  }).join('');

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px 12px;background:#f3eee7;color:#23313a;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:580px;margin:0 auto;background:#fffdf9;border:1px solid #e7dfd5;border-radius:12px">
  <tr><td style="padding:32px 28px 22px;text-align:center;border-bottom:1px solid #e8e1d7">
    <div style="font:normal 30px Georgia,'Times New Roman',serif;letter-spacing:2px;color:#23313a">UNIKMO</div>
    <div style="font:10px Arial,sans-serif;letter-spacing:2.4px;color:#927b60;margin-top:9px">A MOMENT WORTH KEEPING</div>
  </td></tr>
  <tr><td style="padding:28px 28px 8px">
    <h1 style="font:normal 28px Georgia,'Times New Roman',serif;line-height:1.3;margin:0 0 14px;color:#23313a">Something meaningful starts here.</h1>
    <p style="font:15px/1.75 Arial,sans-serif;color:#3d4548;margin:0 0 16px">${escapeHtml(opening)}</p>
    <p style="font:11px Arial,sans-serif;letter-spacing:.4px;color:#897e70;margin:0 0 18px">ORDER #${safeOrder}</p>
    <img src="${origin}/card-back.png" alt="UNIKMO keepsake card with a space to write your Moment Key" width="520" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:8px">
    <p style="font:11px Arial,sans-serif;letter-spacing:1.7px;color:#927b60;margin:26px 0 8px">${escapeHtml(keyLabel.toUpperCase())}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;border-top:1px solid #e8e1d7">${rows}</table>
    <div style="margin:22px 0 6px">${stepsHtml}</div>
    <p style="font:14px/1.7 Arial,sans-serif;color:#5c564f;margin:8px 0 22px">${escapeHtml(fulfillment)}</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" style="padding:4px 0 8px">
      <a href="${escapeHtml(uploadUrl)}" style="display:inline-block;background:#23313a;color:#ffffff;text-decoration:none;padding:15px 26px;border-radius:6px;font:600 13px Arial,sans-serif;letter-spacing:.4px">${escapeHtml(buttonLabel)}</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:22px 28px 28px;text-align:center;border-top:1px solid #e8e1d7;font:12px/1.7 Arial,sans-serif;color:#81766a">
    Made for meaningful moments.<br>UNIKMO · <a href="${origin}" style="color:#23313a;text-decoration:none">unikmo.com</a>
  </td></tr>
</table>
</body>
</html>`;

  const keyLines = codes.map((code, index) => {
    const personalizedUrl = `${uploadUrl}?code=${encodeURIComponent(code)}`;
    return `${String(index + 1).padStart(2, '0')}  ${code}\n    Personalize: ${personalizedUrl}`;
  }).join('\n');

  const text = [
    'Something meaningful starts here.',
    '',
    opening,
    '',
    `Order #${orderId}`,
    '',
    keyLabel.toUpperCase(),
    keyLines,
    '',
    ...steps.map((step) => `${step.lead} ${step.body}`),
    '',
    fulfillment,
    '',
    `${buttonLabel}: ${uploadUrl}`,
    '',
    'Made for meaningful moments.',
    'UNIKMO · unikmo.com',
  ].join('\n');

  return { html, text };
}
