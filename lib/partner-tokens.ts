import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** 12 random bytes → 16-character base64url token. Used for public /r/<token> URLs. */
export const REVEAL_TOKEN_BYTES = 12;
export const REVEAL_TOKEN_PATTERN = /^[A-Za-z0-9_-]{16}$/;

/** Longer secrets for magic-link login and partner sessions. */
export const AUTH_TOKEN_BYTES = 32;
export const AUTH_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateRevealToken(): string {
  return randomBytes(REVEAL_TOKEN_BYTES).toString('base64url');
}

export function generateAuthToken(): string {
  return randomBytes(AUTH_TOKEN_BYTES).toString('base64url');
}

export function isRevealToken(value: string): boolean {
  return REVEAL_TOKEN_PATTERN.test(value);
}

export function isAuthToken(value: string): boolean {
  return AUTH_TOKEN_PATTERN.test(value);
}

export function hashSecret(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Constant-time equality for equal-length secrets or hashes. */
export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) {
    timingSafeEqual(a, a);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function newId(): string {
  return randomBytes(16).toString('hex');
}
