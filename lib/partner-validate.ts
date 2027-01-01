const HTTP_URL = /^https?:\/\//i;

export function clip(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

export function requireText(value: unknown, field: string, max: number): string {
  const text = clip(value, max);
  if (!text) throw new PartnerInputError(`${field} is required`);
  return text;
}

export class PartnerInputError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'PartnerInputError';
  }
}

export class PartnerConflictError extends Error {
  status = 409;
  constructor(message: string) {
    super(message);
    this.name = 'PartnerConflictError';
  }
}

export class PartnerAuthError extends Error {
  status = 401;
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'PartnerAuthError';
  }
}

export class PartnerRateLimitError extends Error {
  status = 429;
  constructor(message = 'Too many attempts. Please try again later.') {
    super(message);
    this.name = 'PartnerRateLimitError';
  }
}

export function parsePartnerType(value: unknown): 'hotel' | 'airline' {
  if (value === 'hotel' || value === 'airline') return value;
  throw new PartnerInputError('Partner type must be hotel or airline');
}

export function parseOptionalEmail(value: unknown): string {
  const email = clip(value, 200).toLowerCase();
  if (!email) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new PartnerInputError('Invalid contact email');
  }
  return email;
}

/** Allow only http(s) URLs. Reject javascript:, data:, and credentialed URLs. */
export function parseSafeHttpUrl(value: unknown, field = 'Video URL'): string {
  const raw = clip(value, 2000);
  if (!raw) return '';
  if (!HTTP_URL.test(raw)) {
    throw new PartnerInputError(`${field} must start with http:// or https://`);
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new PartnerInputError(`Invalid ${field}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new PartnerInputError(`${field} must use http or https`);
  }
  if (parsed.username || parsed.password) {
    throw new PartnerInputError(`${field} must not include credentials`);
  }
  return parsed.toString();
}

export function parsePrintedLabel(value: unknown): string {
  const label = clip(value, 40).toUpperCase().replace(/\s+/g, '');
  if (!/^UKM-\d{1,8}$/.test(label)) {
    throw new PartnerInputError('Enter the printed card code, for example UKM-1001');
  }
  return label;
}

export function parseBatchRange(start: unknown, end: unknown): { start: number; end: number } {
  const startNumber = Number(start);
  const endNumber = Number(end);
  if (!Number.isInteger(startNumber) || !Number.isInteger(endNumber)) {
    throw new PartnerInputError('Batch start and end must be whole numbers');
  }
  if (startNumber < 1 || endNumber < startNumber) {
    throw new PartnerInputError('Batch range is invalid');
  }
  const count = endNumber - startNumber + 1;
  if (count > 5000) {
    throw new PartnerInputError('A batch may contain at most 5000 cards');
  }
  return { start: startNumber, end: endNumber };
}

export function parseCreditCount(value: unknown): number {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > 100000) {
    throw new PartnerInputError('Credit count must be a whole number between 1 and 100000');
  }
  return count;
}

export function publicOrigin(): string {
  const raw = (process.env.UNIKMO_PUBLIC_ORIGIN || process.env.BASE_URL || 'https://unikmo.com').trim();
  return raw.replace(/\/$/, '') || 'https://unikmo.com';
}

export function revealUrl(token: string): string {
  return `${publicOrigin()}/r/${token}`;
}

const BOT_UA =
  /bot|crawler|spider|crawling|preview|slurp|facebookexternalhit|whatsapp|telegram|linkedinbot|embedly|quora link preview|pinterest|redditbot|applebot|bingpreview|yandex|duckduckbot|baiduspider|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider/i;

export function isObviousBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return BOT_UA.test(userAgent);
}
