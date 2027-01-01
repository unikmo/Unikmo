import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { verifyToken } from './auth';
import { assertPartnerVerified, destroySession, getPartnerBySession, type PartnerRecord } from './partner-store';
import { PartnerAuthError } from './partner-validate';

export const PARTNER_SESSION_COOKIE = 'partner-session';

export function partnerCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

export async function requireAdmin(request: NextRequest): Promise<void> {
  const token = request.cookies.get('admin-token')?.value;
  const admin = token ? await verifyToken(token) : null;
  if (!admin?.roles?.includes('admin')) {
    throw new PartnerAuthError('Unauthorized');
  }
}

export function partnerFromRequest(request: NextRequest): PartnerRecord {
  const session = request.cookies.get(PARTNER_SESSION_COOKIE)?.value;
  const partner = getPartnerBySession(session);
  if (!partner) throw new PartnerAuthError('Unauthorized');
  return partner;
}

export function verifiedPartnerFromRequest(request: NextRequest): PartnerRecord {
  const partner = partnerFromRequest(request);
  assertPartnerVerified(partner);
  return partner;
}

export async function partnerFromCookies(): Promise<PartnerRecord | null> {
  const store = await cookies();
  return getPartnerBySession(store.get(PARTNER_SESSION_COOKIE)?.value);
}

export function logoutPartner(request: NextRequest): void {
  destroySession(request.cookies.get(PARTNER_SESSION_COOKIE)?.value);
}
