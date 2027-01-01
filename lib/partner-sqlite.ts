import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Standalone SQLite helper for the partner portal.
 * Distinct from the airline-enquiries database file.
 * Default directory is outside the web root and writable under ProtectSystem=strict.
 */
export const DEFAULT_PARTNER_DATA_DIR =
  '/home/unikmoadmin/.local/share/unikmo/privatemedia';
export const DEFAULT_PARTNER_SQLITE_PATH = join(DEFAULT_PARTNER_DATA_DIR, 'partner-portal.sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('hotel', 'airline')),
  name TEXT NOT NULL,
  contact_name TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  digital_credits INTEGER NOT NULL DEFAULT 0 CHECK (digital_credits >= 0),
  email_verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS partner_login_tokens (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES partners(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS partner_sessions (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES partners(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_batches (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES partners(id),
  prefix TEXT NOT NULL,
  start_number INTEGER NOT NULL,
  end_number INTEGER NOT NULL,
  card_count INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  partner_id TEXT NOT NULL REFERENCES partners(id),
  batch_id TEXT REFERENCES card_batches(id),
  kind TEXT NOT NULL CHECK (kind IN ('physical', 'digital')),
  printed_label TEXT UNIQUE,
  public_token TEXT NOT NULL UNIQUE,
  guest_first_name TEXT,
  context TEXT,
  video_url TEXT,
  message TEXT,
  activated_at TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cards_partner ON cards(partner_id);
CREATE INDEX IF NOT EXISTS idx_cards_token ON cards(public_token);
CREATE INDEX IF NOT EXISTS idx_login_partner ON partner_login_tokens(partner_id);
CREATE INDEX IF NOT EXISTS idx_sessions_partner ON partner_sessions(partner_id);
CREATE INDEX IF NOT EXISTS idx_batches_partner ON card_batches(partner_id);
`;

type SqliteCache = {
  db: DatabaseSync | null;
  path: string | null;
};

const globalCache = globalThis as typeof globalThis & { __unikmoPartnerSqlite?: SqliteCache };

function cache(): SqliteCache {
  if (!globalCache.__unikmoPartnerSqlite) {
    globalCache.__unikmoPartnerSqlite = { db: null, path: null };
  }
  return globalCache.__unikmoPartnerSqlite;
}

export function partnerDataDir(): string {
  const configured = process.env.UNIKMO_PARTNER_DATA_DIR?.trim();
  return configured || DEFAULT_PARTNER_DATA_DIR;
}

export function partnerSqlitePath(): string {
  const fileOverride = process.env.UNIKMO_SQLITE_PATH?.trim();
  if (fileOverride) return fileOverride;
  return join(partnerDataDir(), 'partner-portal.sqlite');
}

export function getPartnerDb(): DatabaseSync {
  const path = partnerSqlitePath();
  const state = cache();
  if (state.db && state.path === path) return state.db;
  if (state.db) {
    try {
      state.db.close();
    } catch {
      /* ignore */
    }
    state.db = null;
  }

  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  migratePartnerSchema(db);
  state.db = db;
  state.path = path;
  return db;
}

function migratePartnerSchema(db: DatabaseSync): void {
  const columns = db.prepare('PRAGMA table_info(partners)').all() as Array<{ name?: string }>;
  if (!columns.some((column) => column.name === 'email_verified_at')) {
    db.exec('ALTER TABLE partners ADD COLUMN email_verified_at TEXT');
  }
  // Partners who already used a magic link or still hold a session were verified before this gate.
  db.exec(`
    UPDATE partners
    SET email_verified_at = COALESCE(email_verified_at, updated_at)
    WHERE email_verified_at IS NULL
      AND (
        id IN (SELECT partner_id FROM partner_login_tokens WHERE used_at IS NOT NULL)
        OR id IN (SELECT partner_id FROM partner_sessions)
      )
  `);
}

export function closePartnerDb(): void {
  const state = cache();
  if (state.db) {
    try {
      state.db.close();
    } catch {
      /* ignore */
    }
  }
  state.db = null;
  state.path = null;
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getPartnerDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn(db);
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      /* ignore */
    }
    throw error;
  }
}
