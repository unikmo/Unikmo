import { httpsUrl } from '@/lib/hotel-card';

/** Tisonik `unikmoCodeSchema`: 2–64 letters, digits, underscores, or hyphens. */
export const hotelIdPattern = /^[A-Za-z0-9_-]{2,64}$/;
/** Tisonik refuses a stay end whose UTC day is more than this many days ahead. */
export const MAX_STAY_DAYS_AHEAD = 400;
export const GUEST_REFERENCE_MAX = 80;

export type TisonikCodeStatus = 'active' | 'revoked';
export type TisonikSyncReason = 'not_configured' | 'incomplete' | 'not_applicable';

export interface TisonikSyncResult {
  synced: boolean;
  skipped?: boolean;
  reason?: TisonikSyncReason;
  status?: number;
  error?: string;
}

export interface TisonikCodeSyncInput {
  hotelId: string;
  cardCode: string;
  guestReference: string;
  stayEndsAt: string | Date | number;
  status: TisonikCodeStatus;
  stayStartsAt?: string | Date | number | null;
}

export type StayCodeRecord = {
  hotelId?: unknown;
  code?: unknown;
  cardCode?: unknown;
  guestReference?: unknown;
  stayEndsAt?: unknown;
  stayStartsAt?: unknown;
};

export function validateHotelId(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  const hotelId = String(value).trim();
  if (!hotelId) return null;
  if (!hotelIdPattern.test(hotelId)) {
    return 'Hotel ID must be 2–64 letters, numbers, underscores, or hyphens';
  }
  return null;
}

export function validateGuestReference(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  const guestReference = String(value).trim();
  if (!guestReference) return null;
  if (guestReference.length > GUEST_REFERENCE_MAX) {
    return 'Guest reference must be 1–80 characters';
  }
  return null;
}

export function parseStayInstant(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const dayMs = 86_400_000;

export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addUtcDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00.000Z`) + days * dayMs).toISOString().slice(0, 10);
}

export function validateStayEndsAt(value: unknown, options: { active?: boolean; now?: Date } = {}): string | null {
  const active = options.active === true;
  const missing = value === undefined || value === null || value === '';
  if (missing) return active ? 'Stay end date is required' : null;
  const date = parseStayInstant(value);
  if (!date) return 'Invalid date';
  if (!active) return null;
  const now = options.now ?? new Date();
  if (date.getTime() <= now.getTime()) return 'Stay end must be in the future';
  if (utcDay(date) > addUtcDays(utcDay(now), MAX_STAY_DAYS_AHEAD)) return 'Stay end must be within 400 days';
  return null;
}

export function validateStayStartsAt(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (!parseStayInstant(value)) return 'Invalid start date';
  return null;
}

export function tisonikCodeFieldsReady(record: StayCodeRecord | null | undefined): boolean {
  if (!record) return false;
  const hotelId = String(record.hotelId ?? '').trim();
  const cardCode = String(record.cardCode ?? record.code ?? '').trim();
  const guestReference = String(record.guestReference ?? '').trim();
  if (!hotelIdPattern.test(hotelId)) return false;
  if (cardCode.length < 1 || cardCode.length > 64) return false;
  if (guestReference.length < 1 || guestReference.length > GUEST_REFERENCE_MAX) return false;
  return parseStayInstant(record.stayEndsAt) !== null;
}

/** Prefer the card being saved. Fall back to the stored card so a revoke still has a payload Tisonik accepts. */
export function tisonikSyncRecord(merged: StayCodeRecord, previous?: StayCodeRecord | null): StayCodeRecord | null {
  if (tisonikCodeFieldsReady(merged)) return merged;
  if (previous && tisonikCodeFieldsReady(previous)) return { ...previous, code: merged.code ?? previous.code };
  return null;
}

export type HotelCardSyncPlan =
  | { action: 'active' | 'revoked' }
  | { action: 'skip'; reason: 'incomplete' | 'not_applicable' };

export function planHotelCardTisonikSync(input: {
  requestedActive: boolean | undefined;
  savedActive: boolean;
  existed: boolean;
  previouslyActive: boolean;
  fieldsReady: boolean;
}): HotelCardSyncPlan {
  if (input.savedActive) return input.fieldsReady ? { action: 'active' } : { action: 'skip', reason: 'incomplete' };
  const deactivating = input.requestedActive === false || (input.previouslyActive && !input.savedActive);
  if (!deactivating) return { action: 'skip', reason: 'not_applicable' };
  if (input.fieldsReady) return { action: 'revoked' };
  if (input.existed || input.previouslyActive) return { action: 'skip', reason: 'incomplete' };
  return { action: 'skip', reason: 'not_applicable' };
}

export function tisonikCodeRequestBody(input: TisonikCodeSyncInput): Record<string, string> | null {
  const stayEndsAt = parseStayInstant(input.stayEndsAt)?.toISOString() ?? null;
  const hotelId = input.hotelId.trim();
  const cardCode = input.cardCode.trim();
  const guestReference = input.guestReference.trim();
  if (!stayEndsAt || !hotelIdPattern.test(hotelId) || cardCode.length < 1 || cardCode.length > 64) return null;
  if (guestReference.length < 1 || guestReference.length > GUEST_REFERENCE_MAX) return null;
  if (input.status !== 'active' && input.status !== 'revoked') return null;
  const body: Record<string, string> = { hotelId, cardCode, guestReference, stayEndsAt, status: input.status };
  if (input.stayStartsAt) {
    const stayStartsAt = parseStayInstant(input.stayStartsAt)?.toISOString();
    if (stayStartsAt) body.stayStartsAt = stayStartsAt;
  }
  return body;
}

function configuredCodesEndpoint(): { endpoint: string; secret: string } | null {
  const endpoint = process.env.TISONIK_CODES_API_URL;
  const secret = process.env.TISONIK_API_SECRET;
  if (!endpoint || !secret || !httpsUrl(endpoint)) return null;
  return { endpoint, secret };
}

async function tisonikErrorMessage(response: Response): Promise<string> {
  const fallback = `Tisonik rejected the code (${response.status})`;
  try {
    const text = (await response.text()).trim();
    if (!text) return fallback;
    try {
      const data = JSON.parse(text) as { error?: unknown };
      if (typeof data?.error === 'string' && data.error.trim()) return data.error.trim().slice(0, 300);
    } catch {
      /* plain-text error body */
    }
    const clean = text.replace(/\s+/g, ' ');
    if (clean && !clean.startsWith('<')) return clean.slice(0, 300);
  } catch {
    /* ignore a body that cannot be read */
  }
  return fallback;
}

/** Register or revoke a card code UNIKMO created. Tisonik never creates codes. */
export async function syncTisonikCode(input: TisonikCodeSyncInput): Promise<TisonikSyncResult> {
  const config = configuredCodesEndpoint();
  if (!config) return { synced: false, skipped: true, reason: 'not_configured' };
  const body = tisonikCodeRequestBody(input);
  if (!body) return { synced: false, status: 400, error: 'Invalid code data' };
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.secret}`,
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { synced: false, status: response.status, error: await tisonikErrorMessage(response) };
    return { synced: true, status: response.status };
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return { synced: false, status: 502, error: timedOut ? 'Tisonik code sync timed out' : 'Tisonik code sync failed' };
  }
}

export function tisonikFailureStatus(status: number | undefined): number {
  if (status && status >= 400 && status < 500) return status;
  return 502;
}
