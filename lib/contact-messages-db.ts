import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface ContactMessage {
  id: number;
  email: string;
  message: string;
  created_at: string;
}

declare global {
  var unikmoContactDb: DatabaseSync | undefined;
}

export function contactDbPath(): string {
  const override = process.env.UNIKMO_CONTACT_DB_PATH?.trim();
  if (override) return override;
  const partnerDir = process.env.UNIKMO_PARTNER_DATA_DIR?.trim();
  if (partnerDir) return join(partnerDir, 'contact-messages.sqlite');
  const mediaDir = process.env.MOMENT_MEDIA_DIR?.trim();
  if (mediaDir) return join(mediaDir, 'contact-messages.sqlite');
  return join(process.cwd(), 'data', 'contact-messages.sqlite');
}

function db(): DatabaseSync {
  if (global.unikmoContactDb) return global.unikmoContactDb;
  const file = contactDbPath();
  mkdirSync(dirname(file), { recursive: true });
  const handle = new DatabaseSync(file);
  handle.exec(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  global.unikmoContactDb = handle;
  return handle;
}

export function insertContactMessage(email: string, message: string): number {
  const result = db()
    .prepare('INSERT INTO contact_messages (email, message, created_at) VALUES (?, ?, ?)')
    .run(email, message, new Date().toISOString());
  return Number(result.lastInsertRowid);
}

export function closeContactDb(): void {
  if (!global.unikmoContactDb) return;
  try {
    global.unikmoContactDb.close();
  } catch {
    /* ignore */
  }
  global.unikmoContactDb = undefined;
}
