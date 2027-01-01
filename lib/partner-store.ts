import { getPartnerDb, withTransaction } from './partner-sqlite';
import {
  generateAuthToken,
  generateRevealToken,
  hashSecret,
  isRevealToken,
  newId,
  safeEqual,
} from './partner-tokens';
import {
  PartnerAuthError,
  PartnerConflictError,
  PartnerInputError,
  clip,
  parseBatchRange,
  parseCreditCount,
  parseOptionalEmail,
  parsePartnerType,
  parsePrintedLabel,
  parseSafeHttpUrl,
  requireText,
  revealUrl,
} from './partner-validate';

export type PartnerType = 'hotel' | 'airline';

export type PartnerRecord = {
  id: string;
  type: PartnerType;
  name: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  digitalCredits: number;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CardRecord = {
  id: string;
  partnerId: string;
  batchId: string | null;
  kind: 'physical' | 'digital';
  printedLabel: string | null;
  publicToken: string;
  guestFirstName: string | null;
  context: string | null;
  videoUrl: string | null;
  message: string | null;
  activatedAt: string | null;
  viewCount: number;
  createdAt: string;
  revealUrl: string;
};

export type BatchRecord = {
  id: string;
  partnerId: string;
  prefix: string;
  startNumber: number;
  endNumber: number;
  cardCount: number;
  createdAt: string;
};

const MAGIC_LINK_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function nowIso(): string {
  return new Date().toISOString();
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asNumber(value: unknown): number {
  return typeof value === 'number' ? value : Number(value || 0);
}

function mapPartner(row: Record<string, unknown>): PartnerRecord {
  return {
    id: asString(row.id),
    type: asString(row.type) as PartnerType,
    name: asString(row.name),
    contactName: asString(row.contact_name),
    contactEmail: asString(row.contact_email),
    contactPhone: asString(row.contact_phone),
    digitalCredits: asNumber(row.digital_credits),
    emailVerifiedAt: row.email_verified_at == null || row.email_verified_at === '' ? null : asString(row.email_verified_at),
    createdAt: asString(row.created_at),
    updatedAt: asString(row.updated_at),
  };
}

function mapCard(row: Record<string, unknown>): CardRecord {
  const publicToken = asString(row.public_token);
  return {
    id: asString(row.id),
    partnerId: asString(row.partner_id),
    batchId: row.batch_id == null ? null : asString(row.batch_id),
    kind: asString(row.kind) as 'physical' | 'digital',
    printedLabel: row.printed_label == null ? null : asString(row.printed_label),
    publicToken,
    guestFirstName: row.guest_first_name == null ? null : asString(row.guest_first_name),
    context: row.context == null ? null : asString(row.context),
    videoUrl: row.video_url == null ? null : asString(row.video_url),
    message: row.message == null ? null : asString(row.message),
    activatedAt: row.activated_at == null ? null : asString(row.activated_at),
    viewCount: asNumber(row.view_count),
    createdAt: asString(row.created_at),
    revealUrl: revealUrl(publicToken),
  };
}

function mapBatch(row: Record<string, unknown>): BatchRecord {
  return {
    id: asString(row.id),
    partnerId: asString(row.partner_id),
    prefix: asString(row.prefix),
    startNumber: asNumber(row.start_number),
    endNumber: asNumber(row.end_number),
    cardCount: asNumber(row.card_count),
    createdAt: asString(row.created_at),
  };
}

export function createPartner(input: {
  type: unknown;
  name: unknown;
  contactName?: unknown;
  contactEmail?: unknown;
  contactPhone?: unknown;
}): PartnerRecord {
  const type = parsePartnerType(input.type);
  const name = requireText(input.name, 'Partner name', 160);
  const contactName = clip(input.contactName, 160);
  const contactEmail = parseOptionalEmail(input.contactEmail);
  const contactPhone = clip(input.contactPhone, 40);
  const id = newId();
  const ts = nowIso();
  getPartnerDb()
    .prepare(
      `INSERT INTO partners (id, type, name, contact_name, contact_email, contact_phone, digital_credits, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .run(id, type, name, contactName, contactEmail, contactPhone, ts, ts);
  return getPartner(id)!;
}

export function getPartner(id: string): PartnerRecord | null {
  const row = getPartnerDb().prepare('SELECT * FROM partners WHERE id = ?').get(id);
  return row ? mapPartner(row) : null;
}

export function listPartners(): PartnerRecord[] {
  return getPartnerDb()
    .prepare('SELECT * FROM partners ORDER BY created_at DESC')
    .all()
    .map(mapPartner);
}

export function assignCredits(partnerId: string, count: unknown): PartnerRecord {
  const credits = parseCreditCount(count);
  const partner = getPartner(partnerId);
  if (!partner) throw new PartnerInputError('Partner not found');
  const ts = nowIso();
  getPartnerDb()
    .prepare('UPDATE partners SET digital_credits = digital_credits + ?, updated_at = ? WHERE id = ?')
    .run(credits, ts, partnerId);
  return getPartner(partnerId)!;
}

export function createBatch(partnerId: string, start: unknown, end: unknown): { batch: BatchRecord; cards: CardRecord[] } {
  const partner = getPartner(partnerId);
  if (!partner) throw new PartnerInputError('Partner not found');
  const range = parseBatchRange(start, end);
  const prefix = 'UKM';

  return withTransaction((db) => {
    for (let n = range.start; n <= range.end; n += 1) {
      const label = `${prefix}-${n}`;
      const existing = db.prepare('SELECT id FROM cards WHERE printed_label = ?').get(label);
      if (existing) throw new PartnerConflictError(`Printed label ${label} is already assigned`);
    }

    const batchId = newId();
    const ts = nowIso();
    const cardCount = range.end - range.start + 1;
    db.prepare(
      `INSERT INTO card_batches (id, partner_id, prefix, start_number, end_number, card_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(batchId, partnerId, prefix, range.start, range.end, cardCount, ts);

    const insert = db.prepare(
      `INSERT INTO cards (id, partner_id, batch_id, kind, printed_label, public_token, view_count, created_at)
       VALUES (?, ?, ?, 'physical', ?, ?, 0, ?)`,
    );

    const cards: CardRecord[] = [];
    for (let n = range.start; n <= range.end; n += 1) {
      let token = generateRevealToken();
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const clash = db.prepare('SELECT id FROM cards WHERE public_token = ?').get(token);
        if (!clash) break;
        token = generateRevealToken();
      }
      const cardId = newId();
      insert.run(cardId, partnerId, batchId, `${prefix}-${n}`, token, ts);
      cards.push(mapCard(db.prepare('SELECT * FROM cards WHERE id = ?').get(cardId)!));
    }

    const batch = mapBatch(db.prepare('SELECT * FROM card_batches WHERE id = ?').get(batchId)!);
    return { batch, cards };
  });
}

export function listBatches(partnerId: string): BatchRecord[] {
  return getPartnerDb()
    .prepare('SELECT * FROM card_batches WHERE partner_id = ? ORDER BY created_at DESC')
    .all(partnerId)
    .map(mapBatch);
}

export function getBatch(partnerId: string, batchId: string): BatchRecord | null {
  const row = getPartnerDb()
    .prepare('SELECT * FROM card_batches WHERE id = ? AND partner_id = ?')
    .get(batchId, partnerId);
  return row ? mapBatch(row) : null;
}

export function listBatchCards(partnerId: string, batchId: string): CardRecord[] {
  return getPartnerDb()
    .prepare('SELECT * FROM cards WHERE partner_id = ? AND batch_id = ? ORDER BY printed_label ASC')
    .all(partnerId, batchId)
    .map(mapCard);
}

export function batchCsv(partnerId: string, batchId: string): string {
  const batch = getBatch(partnerId, batchId);
  if (!batch) throw new PartnerInputError('Batch not found');
  const cards = listBatchCards(partnerId, batchId);
  const lines = ['label,qr_url'];
  for (const card of cards) {
    lines.push(`${card.printedLabel},${card.revealUrl}`);
  }
  return lines.join('\n') + '\n';
}

export function issueMagicLink(partnerId: string): { token: string; expiresAt: string; loginPath: string } {
  const partner = getPartner(partnerId);
  if (!partner) throw new PartnerInputError('Partner not found');
  const token = generateAuthToken();
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS).toISOString();
  const db = getPartnerDb();
  db.prepare(
    `UPDATE partner_login_tokens SET revoked_at = ? WHERE partner_id = ? AND revoked_at IS NULL AND used_at IS NULL`,
  ).run(ts, partnerId);
  db.prepare(
    `INSERT INTO partner_login_tokens (id, partner_id, token_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(newId(), partnerId, hashSecret(token), expiresAt, ts);
  return { token, expiresAt, loginPath: `/partner/login?token=${encodeURIComponent(token)}` };
}

export function revokeMagicLinks(partnerId: string): void {
  const partner = getPartner(partnerId);
  if (!partner) throw new PartnerInputError('Partner not found');
  const ts = nowIso();
  const db = getPartnerDb();
  db.prepare(
    `UPDATE partner_login_tokens SET revoked_at = ? WHERE partner_id = ? AND revoked_at IS NULL`,
  ).run(ts, partnerId);
  db.prepare('DELETE FROM partner_sessions WHERE partner_id = ?').run(partnerId);
}

export function consumeMagicLink(token: string): { partner: PartnerRecord; sessionToken: string; expiresAt: string; firstVerification: boolean } {
  if (!token || token.length < 16) throw new PartnerAuthError('Invalid or expired login link');
  const tokenHash = hashSecret(token);
  const db = getPartnerDb();
  const row = db.prepare('SELECT * FROM partner_login_tokens WHERE token_hash = ?').get(tokenHash);
  if (!row) throw new PartnerAuthError('Invalid or expired login link');
  if (!safeEqual(asString(row.token_hash), tokenHash)) {
    throw new PartnerAuthError('Invalid or expired login link');
  }
  if (row.revoked_at || row.used_at) throw new PartnerAuthError('Invalid or expired login link');
  if (new Date(asString(row.expires_at)).getTime() <= Date.now()) {
    throw new PartnerAuthError('Invalid or expired login link');
  }

  const partner = getPartner(asString(row.partner_id));
  if (!partner) throw new PartnerAuthError('Invalid or expired login link');
  const firstVerification = !partner.emailVerifiedAt;

  const sessionToken = generateAuthToken();
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  withTransaction((tx) => {
    tx.prepare('UPDATE partner_login_tokens SET used_at = ? WHERE id = ?').run(ts, asString(row.id));
    tx.prepare(
      `UPDATE partners SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?`,
    ).run(ts, ts, partner.id);
    tx.prepare(
      `INSERT INTO partner_sessions (id, partner_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(newId(), partner.id, hashSecret(sessionToken), expiresAt, ts);
  });

  return { partner: getPartner(partner.id)!, sessionToken, expiresAt, firstVerification };
}

export function assertPartnerVerified(partner: PartnerRecord): void {
  if (!partner.emailVerifiedAt) {
    throw new PartnerAuthError('Open your magic link to verify this account');
  }
}

export function getPartnerBySession(sessionToken: string | undefined | null): PartnerRecord | null {
  if (!sessionToken) return null;
  const tokenHash = hashSecret(sessionToken);
  const row = getPartnerDb().prepare('SELECT * FROM partner_sessions WHERE token_hash = ?').get(tokenHash);
  if (!row) return null;
  if (!safeEqual(asString(row.token_hash), tokenHash)) return null;
  if (new Date(asString(row.expires_at)).getTime() <= Date.now()) {
    getPartnerDb().prepare('DELETE FROM partner_sessions WHERE id = ?').run(asString(row.id));
    return null;
  }
  return getPartner(asString(row.partner_id));
}

export function destroySession(sessionToken: string | undefined | null): void {
  if (!sessionToken) return;
  getPartnerDb().prepare('DELETE FROM partner_sessions WHERE token_hash = ?').run(hashSecret(sessionToken));
}

function requireMedia(videoUrl: unknown, message: unknown): { videoUrl: string; message: string } {
  const safeVideo = parseSafeHttpUrl(videoUrl);
  const safeMessage = clip(message, 2000);
  if (!safeVideo && !safeMessage) {
    throw new PartnerInputError('Provide a video URL or a message');
  }
  return { videoUrl: safeVideo, message: safeMessage };
}

export function createDigitalReveal(
  partnerId: string,
  input: { guestFirstName: unknown; context: unknown; videoUrl?: unknown; message?: unknown },
): CardRecord {
  const guestFirstName = requireText(input.guestFirstName, 'Guest first name', 80);
  const context = requireText(input.context, 'Context or occasion', 200);
  const media = requireMedia(input.videoUrl, input.message);

  return withTransaction((db) => {
    const updated = db
      .prepare(
        `UPDATE partners SET digital_credits = digital_credits - 1, updated_at = ?
         WHERE id = ? AND digital_credits > 0`,
      )
      .run(nowIso(), partnerId);
    if (updated.changes !== 1) {
      throw new PartnerConflictError('No digital code credits remaining');
    }

    let token = generateRevealToken();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const clash = db.prepare('SELECT id FROM cards WHERE public_token = ?').get(token);
      if (!clash) break;
      token = generateRevealToken();
    }

    const id = newId();
    const ts = nowIso();
    db.prepare(
      `INSERT INTO cards (
         id, partner_id, batch_id, kind, printed_label, public_token,
         guest_first_name, context, video_url, message, activated_at, view_count, created_at
       ) VALUES (?, ?, NULL, 'digital', NULL, ?, ?, ?, ?, ?, ?, 0, ?)`,
    ).run(id, partnerId, token, guestFirstName, context, media.videoUrl || null, media.message || null, ts, ts);

    return mapCard(db.prepare('SELECT * FROM cards WHERE id = ?').get(id)!);
  });
}

export function activatePhysicalCard(
  partnerId: string,
  input: { printedLabel: unknown; guestFirstName: unknown; context: unknown; videoUrl?: unknown; message?: unknown },
): CardRecord {
  const printedLabel = parsePrintedLabel(input.printedLabel);
  const guestFirstName = requireText(input.guestFirstName, 'Guest first name', 80);
  const context = requireText(input.context, 'Context or occasion', 200);
  const media = requireMedia(input.videoUrl, input.message);

  return withTransaction((db) => {
    const row = db
      .prepare('SELECT * FROM cards WHERE printed_label = ? AND partner_id = ? AND kind = ?')
      .get(printedLabel, partnerId, 'physical');
    if (!row) throw new PartnerInputError('Card not found in your assigned batches');
    if (row.activated_at) throw new PartnerConflictError('This card is already activated');

    const ts = nowIso();
    db.prepare(
      `UPDATE cards SET guest_first_name = ?, context = ?, video_url = ?, message = ?, activated_at = ?
       WHERE id = ? AND activated_at IS NULL`,
    ).run(guestFirstName, context, media.videoUrl || null, media.message || null, ts, asString(row.id));

    const updated = db.prepare('SELECT * FROM cards WHERE id = ?').get(asString(row.id));
    if (!updated?.activated_at) throw new PartnerConflictError('This card is already activated');
    return mapCard(updated);
  });
}

export function listPartnerCards(partnerId: string): CardRecord[] {
  return getPartnerDb()
    .prepare('SELECT * FROM cards WHERE partner_id = ? ORDER BY created_at DESC')
    .all(partnerId)
    .map(mapCard);
}

export function getRevealByToken(token: string): CardRecord | null {
  if (!isRevealToken(token)) return null;
  const row = getPartnerDb().prepare('SELECT * FROM cards WHERE public_token = ?').get(token);
  return row ? mapCard(row) : null;
}

export function incrementRevealViews(token: string): void {
  if (!isRevealToken(token)) return;
  getPartnerDb()
    .prepare('UPDATE cards SET view_count = view_count + 1 WHERE public_token = ? AND activated_at IS NOT NULL')
    .run(token);
}

/** Test helper: expire a login token immediately. */
export function expireLoginTokenForTests(token: string): void {
  getPartnerDb()
    .prepare('UPDATE partner_login_tokens SET expires_at = ? WHERE token_hash = ?')
    .run(new Date(Date.now() - 1000).toISOString(), hashSecret(token));
}
