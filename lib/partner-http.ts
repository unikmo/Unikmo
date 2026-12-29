import { NextRequest, NextResponse } from 'next/server';
import {
  PartnerAuthError,
  PartnerConflictError,
  PartnerInputError,
  PartnerRateLimitError,
} from './partner-validate';

export const NOINDEX_ROBOTS = 'noindex, nofollow, noarchive';

export function applyNoIndex(response: NextResponse): NextResponse {
  response.headers.set('X-Robots-Tag', NOINDEX_ROBOTS);
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export function json(body: unknown, status = 200): NextResponse {
  return applyNoIndex(
    NextResponse.json(body, {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': NOINDEX_ROBOTS },
    }),
  );
}

export function errorResponse(error: unknown): NextResponse {
  if (
    error instanceof PartnerInputError ||
    error instanceof PartnerConflictError ||
    error instanceof PartnerAuthError ||
    error instanceof PartnerRateLimitError
  ) {
    return json({ error: error.message }, error.status);
  }
  console.error('[partner-portal]', error);
  return json({ error: 'Internal server error' }, 500);
}

export function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  if (record.count >= max) return false;
  record.count += 1;
  return true;
}

export function resetRateLimits(): void {
  rateLimitMap.clear();
}

function requestHost(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwarded || request.headers.get('host');
  return host ? host.toLowerCase() : null;
}

/** Reject cross-site mutations. Same-origin browser calls send Origin or Referer. */
export function assertSameOrigin(request: NextRequest): void {
  const host = requestHost(request);
  if (!host) throw new PartnerAuthError('Missing host');

  const origin = request.headers.get('origin');
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      throw new PartnerAuthError('Invalid origin');
    }
    if (originHost !== host) throw new PartnerAuthError('Cross-origin request blocked');
    return;
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      if (new URL(referer).host.toLowerCase() !== host) {
        throw new PartnerAuthError('Cross-origin request blocked');
      }
      return;
    } catch (error) {
      if (error instanceof PartnerAuthError) throw error;
      throw new PartnerAuthError('Invalid referer');
    }
  }

  throw new PartnerAuthError('Missing origin');
}

export function isNoIndexPath(pathname: string): boolean {
  return (
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/partner' ||
    pathname.startsWith('/partner/') ||
    pathname === '/r' ||
    pathname.startsWith('/r/') ||
    pathname.startsWith('/api/admin') ||
    pathname.startsWith('/api/partner')
  );
}
