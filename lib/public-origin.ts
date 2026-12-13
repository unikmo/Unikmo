/**
 * Public origin for redirects when Next.js standalone sits behind a reverse proxy.
 *
 * `request.url` is the upstream bind address (`localhost` / `127.0.0.1`), not the
 * host the browser used. Prefer `x-forwarded-host` / `host` and `x-forwarded-proto`.
 * Loopback hosts are ignored when a public forwarded host or `BASE_URL` exists.
 * Otherwise the origin falls back to `request.url`.
 */

type HeaderSource = {
  get(name: string): string | null;
};

export type OriginRequest = {
  url: string;
  headers: HeaderSource;
};

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

function headerList(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((part) => unquote(part.trim()))
    .filter((part) => part.length > 0);
}

function unquote(value: string): string {
  if (value.length >= 2) {
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      return value.slice(1, -1).trim();
    }
  }
  return value;
}

type ParsedHost = {
  host: string;
  hostname: string;
};

/** Accept only a host[:port]. Rejects userinfo, paths, and header injection. */
function parseHost(value: string): ParsedHost | null {
  const raw = value.trim();
  if (!raw || raw.length > 255 || /[\s/@\\?#]/.test(raw)) return null;

  let parsed: URL;
  try {
    parsed = new URL(`http://${raw}`);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    return null;
  }
  if (!parsed.hostname) return null;

  const host = parsed.host.toLowerCase();
  const rawLower = raw.toLowerCase();
  // Parsing via http:// strips the default port 80.
  const matches = host === rawLower || `${host}:80` === rawLower;
  if (!matches) return null;

  return { host, hostname: parsed.hostname.toLowerCase() };
}

function isLoopbackHostname(hostname: string): boolean {
  const bare = hostname.replace(/\.+$/, '').replace(/^\[|\]$/g, '');
  return LOOPBACK_HOSTS.has(bare);
}

function firstPublicHost(values: string[]): string | null {
  for (const value of values) {
    const parsed = parseHost(value);
    if (!parsed || isLoopbackHostname(parsed.hostname)) continue;
    return parsed.host;
  }
  return null;
}

function firstForwardedProto(value: string | null): 'http' | 'https' | null {
  for (const part of headerList(value)) {
    const proto = part.toLowerCase().replace(/:$/, '');
    if (proto === 'http' || proto === 'https') return proto;
  }
  return null;
}

function parseHttpUrl(value: string | null | undefined): URL | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function publicBaseUrl(baseUrl: string | null | undefined): URL | null {
  const url = parseHttpUrl(baseUrl);
  if (!url || isLoopbackHostname(url.hostname)) return null;
  return url;
}

function schemeFor(publicHost: string, request: OriginRequest, baseUrl: string | null | undefined): 'http' | 'https' {
  const forwarded = firstForwardedProto(request.headers.get('x-forwarded-proto'));
  if (forwarded) return forwarded;

  const requestUrl = parseHttpUrl(request.url);
  if (requestUrl && requestUrl.host.toLowerCase() === publicHost) {
    return requestUrl.protocol === 'http:' ? 'http' : 'https';
  }

  const base = publicBaseUrl(baseUrl);
  if (base && base.hostname === hostnameFromHost(publicHost)) {
    return base.protocol === 'http:' ? 'http' : 'https';
  }

  return 'https';
}

function hostnameFromHost(host: string): string {
  return parseHost(host)?.hostname ?? host;
}

function resolvePublicOrigin(
  request: OriginRequest,
  baseUrl: string | null | undefined = process.env.BASE_URL,
): string {
  const publicHost =
    firstPublicHost(headerList(request.headers.get('x-forwarded-host'))) ??
    firstPublicHost(headerList(request.headers.get('host')));

  if (publicHost) {
    return `${schemeFor(publicHost, request, baseUrl)}://${publicHost}`;
  }

  const requestUrl = parseHttpUrl(request.url);
  if (requestUrl && !isLoopbackHostname(requestUrl.hostname)) {
    return requestUrl.origin;
  }

  const base = publicBaseUrl(baseUrl);
  if (base && (!requestUrl || isLoopbackHostname(requestUrl.hostname))) {
    return base.origin;
  }

  if (requestUrl) return requestUrl.origin;
  if (base) return base.origin;
  return 'http://localhost';
}

export function publicRedirectUrl(
  request: OriginRequest,
  pathname: string,
  baseUrl?: string | null,
): URL {
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\') || pathname.includes('://')) {
    throw new Error('Redirect path must be an absolute application path');
  }
  return new URL(pathname, resolvePublicOrigin(request, baseUrl));
}
