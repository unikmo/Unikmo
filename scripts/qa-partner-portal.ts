import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import robots from '../app/robots';
import { closePartnerDb, partnerSqlitePath } from '../lib/partner-sqlite';
import {
  airlineDbPath,
  countNewAirlineEnquiries,
  insertAirlineEnquiry,
  listAirlineEnquiries,
} from '../lib/airline-enquiries-db';
import {
  activatePhysicalCard,
  assignCredits,
  batchCsv,
  consumeMagicLink,
  createBatch,
  createDigitalReveal,
  createPartner,
  expireLoginTokenForTests,
  getPartner,
  getPartnerBySession,
  getRevealByToken,
  incrementRevealViews,
  issueMagicLink,
  listPartnerCards,
  revokeMagicLinks,
} from '../lib/partner-store';
import { generateRevealToken, isRevealToken, REVEAL_TOKEN_PATTERN } from '../lib/partner-tokens';
import { isNoIndexPath, NOINDEX_ROBOTS } from '../lib/partner-http';
import { parseSafeHttpUrl, isObviousBot } from '../lib/partner-validate';

const dir = mkdtempSync(join(tmpdir(), 'unikmo-partner-'));
process.env.UNIKMO_PARTNER_DATA_DIR = dir;
delete process.env.UNIKMO_SQLITE_PATH;
process.env.UNIKMO_AIRLINES_DB_PATH = join(dir, 'airline-enquiries.sqlite');
process.env.UNIKMO_PUBLIC_ORIGIN = 'https://unikmo.com';

function sequentialLooking(token: string): boolean {
  return /^UKM-\d+$/i.test(token) || /^\d+$/.test(token);
}

async function verify() {
  const tokens = Array.from({ length: 40 }, () => generateRevealToken());
  for (const token of tokens) {
    assert.equal(token.length, 16);
    assert.match(token, REVEAL_TOKEN_PATTERN);
    assert.equal(isRevealToken(token), true);
    assert.equal(sequentialLooking(token), false);
  }
  assert.equal(new Set(tokens).size, tokens.length);
  assert.equal(isRevealToken('UKM-1250'), false);
  assert.equal(isRevealToken('UKM-1001'), false);

  const hotel = createPartner({
    type: 'hotel',
    name: 'Hotel Adlon',
    contactName: 'Concierge Desk',
    contactEmail: 'desk@example.com',
  });
  const airline = createPartner({
    type: 'airline',
    name: 'Example Air',
    contactEmail: 'ops@example.com',
  });

  assignCredits(hotel.id, 2);
  const first = createDigitalReveal(hotel.id, {
    guestFirstName: 'Ada',
    context: 'Anniversary',
    videoUrl: 'https://cdn.example.com/ada.mp4',
    message: 'Welcome',
  });
  assert.equal(getPartner(hotel.id)?.digitalCredits, 1);
  assert.match(first.revealUrl, /^https:\/\/unikmo\.com\/r\/[A-Za-z0-9_-]{16}$/);
  assert.equal(first.revealUrl.includes('UKM-'), false);
  assert.equal(isRevealToken(first.publicToken), true);

  createDigitalReveal(hotel.id, {
    guestFirstName: 'Lin',
    context: 'Welcome',
    message: 'Enjoy your stay',
  });
  assert.equal(getPartner(hotel.id)?.digitalCredits, 0);
  assert.throws(
    () =>
      createDigitalReveal(hotel.id, {
        guestFirstName: 'No',
        context: 'Credits',
        message: 'Blocked',
      }),
    /No digital code credits remaining/,
  );

  assert.throws(() => parseSafeHttpUrl('javascript:alert(1)'), /http/);
  assert.throws(
    () =>
      createDigitalReveal(airline.id, {
        guestFirstName: 'Sam',
        context: 'Delay',
        videoUrl: 'javascript:alert(1)',
      }),
    /http/,
  );

  const batch = createBatch(hotel.id, 1001, 1003);
  assert.equal(batch.cards.length, 3);
  const labels = batch.cards.map((card) => card.printedLabel);
  assert.deepEqual(labels, ['UKM-1001', 'UKM-1002', 'UKM-1003']);
  const publicTokens = batch.cards.map((card) => card.publicToken);
  assert.equal(new Set(publicTokens).size, 3);
  for (const card of batch.cards) {
    assert.equal(isRevealToken(card.publicToken), true);
    assert.equal(card.revealUrl, `https://unikmo.com/r/${card.publicToken}`);
    assert.equal(card.revealUrl.includes(card.printedLabel || 'UKM-'), false);
    assert.equal(card.activatedAt, null);
  }
  const csv = batchCsv(hotel.id, batch.batch.id);
  assert.match(csv, /^label,qr_url\n/);
  assert.match(csv, /UKM-1001,https:\/\/unikmo\.com\/r\/[A-Za-z0-9_-]{16}/);
  assert.equal(csv.includes('/UKM-1001'), false);

  assert.throws(
    () =>
      activatePhysicalCard(airline.id, {
        printedLabel: 'UKM-1001',
        guestFirstName: 'Eve',
        context: 'Stolen',
        message: 'Nope',
      }),
    /not found in your assigned batches/,
  );

  const activated = activatePhysicalCard(hotel.id, {
    printedLabel: 'ukm-1001',
    guestFirstName: 'Mira',
    context: 'VIP arrival',
    message: 'The suite is ready',
  });
  assert.equal(activated.printedLabel, 'UKM-1001');
  assert.ok(activated.activatedAt);
  assert.throws(
    () =>
      activatePhysicalCard(hotel.id, {
        printedLabel: 'UKM-1001',
        guestFirstName: 'Mira',
        context: 'Again',
        message: 'Duplicate',
      }),
    /already activated/,
  );

  const hotelCards = listPartnerCards(hotel.id);
  const airlineCards = listPartnerCards(airline.id);
  assert.ok(hotelCards.length >= 5);
  assert.equal(airlineCards.length, 0);
  assert.equal(
    hotelCards.every((card) => card.partnerId === hotel.id),
    true,
  );

  const blank = getRevealByToken(batch.cards[1].publicToken);
  assert.equal(blank?.activatedAt, null);
  incrementRevealViews(batch.cards[1].publicToken);
  assert.equal(getRevealByToken(batch.cards[1].publicToken)?.viewCount, 0);

  incrementRevealViews(activated.publicToken);
  incrementRevealViews(activated.publicToken);
  assert.equal(getRevealByToken(activated.publicToken)?.viewCount, 2);
  assert.equal(isObviousBot('Mozilla/5.0'), false);
  assert.equal(isObviousBot('Googlebot/2.1'), true);

  const issued = issueMagicLink(hotel.id);
  const session = consumeMagicLink(issued.token);
  assert.equal(session.partner.id, hotel.id);
  assert.equal(getPartnerBySession(session.sessionToken)?.id, hotel.id);
  assert.throws(() => consumeMagicLink(issued.token), /Invalid or expired/);

  const expired = issueMagicLink(airline.id);
  expireLoginTokenForTests(expired.token);
  assert.throws(() => consumeMagicLink(expired.token), /Invalid or expired/);
  assert.equal(getPartnerBySession('not-a-session'), null);

  const live = issueMagicLink(hotel.id);
  revokeMagicLinks(hotel.id);
  assert.throws(() => consumeMagicLink(live.token), /Invalid or expired/);
  assert.equal(getPartnerBySession(session.sessionToken), null);

  const robotsDoc = robots();
  const rules = Array.isArray(robotsDoc.rules) ? robotsDoc.rules : [robotsDoc.rules];
  for (const rule of rules) {
    const disallow = rule.disallow || [];
    const list = Array.isArray(disallow) ? disallow : [disallow];
    for (const path of ['/admin', '/partner', '/r/', '/api', '/unlock', '/upload']) {
      assert.equal(list.includes(path), true, `robots.txt missing ${path}`);
    }
  }

  const require = createRequire(import.meta.url);
  const config = require('../next.config.js');
  const headers = await config.headers();
  const sources = headers.map((entry: { source: string }) => entry.source);
  for (const source of ['/admin', '/admin/:path*', '/partner', '/partner/:path*', '/r/:path*']) {
    assert.equal(sources.includes(source), true, `missing header source ${source}`);
  }
  for (const entry of headers) {
    const robotsHeader = entry.headers.find((header: { key: string }) => header.key === 'X-Robots-Tag');
    assert.equal(robotsHeader?.value, NOINDEX_ROBOTS);
  }

  for (const path of ['/admin', '/admin/partners', '/partner', '/partner/login', '/r/abcdefghijklmnop', '/api/partner/me']) {
    assert.equal(isNoIndexPath(path), true, path);
  }
  assert.equal(isNoIndexPath('/'), false);
  assert.equal(isNoIndexPath('/hotels'), false);

  assert.equal(partnerSqlitePath(), join(dir, 'partner-portal.sqlite'));
  assert.equal(airlineDbPath(), join(dir, 'airline-enquiries.sqlite'));
  const enquiryId = insertAirlineEnquiry({
    name: 'Alex',
    airline: 'Example Air',
    role: 'Ops',
    email: 'alex@example.com',
    hub: 'FRA',
    message: 'Pilot enquiry',
  });
  assert.equal(enquiryId > 0, true);
  assert.equal(countNewAirlineEnquiries() >= 1, true);
  assert.equal(listAirlineEnquiries()[0]?.airline, 'Example Air');
  assert.equal(getPartner(hotel.id)?.name, 'Hotel Adlon');

  console.log('PASS partner portal tokens, credits, batches, isolation, magic links, robots, and noindex headers.');
}

verify()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    closePartnerDb();
    rmSync(dir, { recursive: true, force: true });
  });
