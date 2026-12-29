import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Local SQLite store for /airlines pilot enquiries.
 * Default location is the service's writable private-media directory
 * (systemd ProtectSystem=strict); override with UNIKMO_AIRLINES_DB_PATH.
 */
export interface AirlineEnquiry {
  id: number;
  name: string;
  airline: string;
  role: string;
  email: string;
  hub: string;
  message: string;
  status: string;
  created_at: string;
}

declare global {
  // eslint-disable-next-line no-var
  var unikmoAirlineDb: DatabaseSync | undefined;
}

export function airlineDbPath(): string {
  const override = process.env.UNIKMO_AIRLINES_DB_PATH?.trim();
  if (override) return override;
  const mediaDir = process.env.MOMENT_MEDIA_DIR?.trim();
  if (mediaDir) return join(mediaDir, 'airline-enquiries.sqlite');
  return join(process.cwd(), 'data', 'airline-enquiries.sqlite');
}

function db(): DatabaseSync {
  if (global.unikmoAirlineDb) return global.unikmoAirlineDb;
  const file = airlineDbPath();
  mkdirSync(dirname(file), { recursive: true });
  const handle = new DatabaseSync(file);
  handle.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS airline_pilot_enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      airline TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      hub TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
  global.unikmoAirlineDb = handle;
  return handle;
}

export function insertAirlineEnquiry(input: Omit<AirlineEnquiry, 'id' | 'status' | 'created_at'>): number {
  const result = db()
    .prepare(
      'INSERT INTO airline_pilot_enquiries (name, airline, role, email, hub, message) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(input.name, input.airline, input.role, input.email, input.hub, input.message);
  return Number(result.lastInsertRowid);
}

export function listAirlineEnquiries(limit = 500): AirlineEnquiry[] {
  return db()
    .prepare('SELECT id, name, airline, role, email, hub, message, status, created_at FROM airline_pilot_enquiries ORDER BY id DESC LIMIT ?')
    .all(limit) as unknown as AirlineEnquiry[];
}

export function countNewAirlineEnquiries(): number {
  const row = db()
    .prepare("SELECT COUNT(*) AS n FROM airline_pilot_enquiries WHERE status = 'new'")
    .get() as { n?: number | bigint } | undefined;
  return Number(row?.n ?? 0);
}

export function markAirlineEnquiriesSeen(): void {
  db().prepare("UPDATE airline_pilot_enquiries SET status = 'seen' WHERE status = 'new'").run();
}
