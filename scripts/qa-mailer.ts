import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import {
  adminAlertSubject,
  notifyAdmin,
  sendMail,
  setMailTransportForTests,
  type MailMessage,
} from '../lib/mailer';
import { closeContactDb } from '../lib/contact-messages-db';
import { closePartnerDb } from '../lib/partner-sqlite';
import {
  assertPartnerVerified,
  consumeMagicLink,
  createPartner,
  issueMagicLink,
} from '../lib/partner-store';
import { POST as contactPost } from '../app/api/contact/route';
import { POST as airlinePost } from '../app/api/airlines/enquiry/route';

const dir = mkdtempSync(join(tmpdir(), 'unikmo-mail-'));
process.env.UNIKMO_PARTNER_DATA_DIR = dir;
process.env.UNIKMO_CONTACT_DB_PATH = join(dir, 'contact-messages.sqlite');
process.env.UNIKMO_AIRLINES_DB_PATH = join(dir, 'airline-enquiries.sqlite');
delete process.env.UNIKMO_SQLITE_PATH;

const sent: Array<MailMessage & { from: string }> = [];

function jsonRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function verify() {
  setMailTransportForTests({
    async send(message) {
      sent.push(message);
    },
  });

  await sendMail({
    to: 'guest@example.com',
    subject: 'Test',
    html: '<p>Hello</p>',
    text: 'Hello',
  });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'guest@example.com');

  assert.equal(
    adminAlertSubject('Contact', 'Ada Lovelace', 'ada@example.com'),
    '[UNIKMO] New Contact: Ada Lovelace (ada@example.com)',
  );

  let release: (() => void) | undefined;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  setMailTransportForTests({
    async send() {
      await blocked;
      throw new Error('SMTP down');
    },
  });

  const started = Date.now();
  const contactResponse = await contactPost(
    jsonRequest('http://localhost/api/contact', {
      email: 'lead@example.com',
      message: 'Please send a sample card.',
    }),
  );
  const airlineResponse = await airlinePost(
    jsonRequest('http://localhost/api/airlines/enquiry', {
      name: 'Mina Chen',
      airline: 'Example Air',
      email: 'mina@example.com',
      hub: 'FRA',
      message: 'Pilot request',
    }),
  );
  assert.equal(contactResponse.status, 200);
  assert.equal(airlineResponse.status, 200);
  assert.ok(Date.now() - started < 1000, 'Lead routes waited on SMTP');
  release?.();
  await new Promise((resolve) => setTimeout(resolve, 30));

  const partner = createPartner({
    type: 'hotel',
    name: 'Harbour Hotel',
    contactName: 'Front Desk',
    contactEmail: 'desk@example.com',
  });
  assert.equal(partner.emailVerifiedAt, null);
  assert.throws(() => assertPartnerVerified(partner), /magic link/);
  const issued = issueMagicLink(partner.id);
  const consumed = consumeMagicLink(issued.token);
  assert.equal(consumed.firstVerification, true);
  assert.ok(consumed.partner.emailVerifiedAt);
  assert.doesNotThrow(() => assertPartnerVerified(consumed.partner));

  const fallbackNeedles = [
    'email unavailable',
    'Email unavailable',
    'temporarily unavailable',
    'Message could not be delivered',
    'Message delivery is temporarily unavailable',
  ];
  for (const file of [
    'app/api/contact/route.ts',
    'components/ContactForm.tsx',
    'lib/email.ts',
    'lib/mailer.ts',
    'app/api/airlines/enquiry/route.ts',
  ]) {
    const source = readFileSync(file, 'utf8');
    for (const needle of fallbackNeedles) {
      assert.equal(source.includes(needle), false, `${file} still contains ${needle}`);
    }
  }
  assert.equal(readFileSync('lib/email.ts', 'utf8').includes('vercel.app'), false);

  console.log('PASS mailer mock transport, alert subject, non-blocking lead routes, verification gate, and no fallback strings.');
}

verify()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    setMailTransportForTests(null);
    closeContactDb();
    closePartnerDb();
    rmSync(dir, { recursive: true, force: true });
  });
