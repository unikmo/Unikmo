import assert from 'node:assert/strict';
import {
  addUtcDays,
  planHotelCardTisonikSync,
  syncTisonikCode,
  tisonikCodeRequestBody,
  tisonikSyncRecord,
  utcDay,
  validateGuestReference,
  validateHotelId,
  validateStayEndsAt,
  validateStayStartsAt,
} from '../lib/tisonik-codes';

const endpoint = 'https://tisonik.com/api/integrations/unikmo/codes';
const secret = 'tisonik-test-secret';
const stayEnd = '2026-12-31T11:00:00.000Z';
const stayStart = '2026-12-01T14:00:00.000Z';

const originalFetch = globalThis.fetch;
const originalEnv = {
  TISONIK_CODES_API_URL: process.env.TISONIK_CODES_API_URL,
  TISONIK_API_SECRET: process.env.TISONIK_API_SECRET,
};

function restoreEnv() {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  globalThis.fetch = originalFetch;
}

function configureTestEnv(values: { url?: string; secret?: string }) {
  if (values.url === undefined) delete process.env.TISONIK_CODES_API_URL;
  else process.env.TISONIK_CODES_API_URL = values.url;
  if (values.secret === undefined) delete process.env.TISONIK_API_SECRET;
  else process.env.TISONIK_API_SECRET = values.secret;
}

type Captured = { url: string; init: RequestInit };

function mockFetch(status: number, payload: unknown, calls: Captured[]) {
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init: init || {} });
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
}

const activeInput = {
  hotelId: 'hotel_1',
  cardCode: 'ABCD-2345',
  guestReference: 'guest-42',
  stayEndsAt: stayEnd,
  status: 'active' as const,
};

async function main() {
  assert.equal(validateHotelId('hotel_1'), null);
  assert.equal(validateHotelId('  Hotel_1-A  '), null);
  assert.equal(validateHotelId(''), null);
  assert.equal(validateHotelId('a'), 'Hotel ID must be 2–64 letters, numbers, underscores, or hyphens');
  assert.equal(validateHotelId('bad id'), 'Hotel ID must be 2–64 letters, numbers, underscores, or hyphens');
  assert.equal(validateHotelId('hotel.id'), 'Hotel ID must be 2–64 letters, numbers, underscores, or hyphens');
  assert.equal(validateHotelId('x'.repeat(65)), 'Hotel ID must be 2–64 letters, numbers, underscores, or hyphens');
  assert.equal(validateHotelId('ab'), null);

  assert.equal(validateGuestReference('guest-42'), null);
  assert.equal(validateGuestReference('  guest 42  '), null);
  assert.equal(validateGuestReference('a'.repeat(80)), null);
  assert.equal(validateGuestReference(''), null);
  assert.equal(validateGuestReference('   '), null);
  assert.equal(validateGuestReference('a'.repeat(81)), 'Guest reference must be 1–80 characters');

  const now = new Date('2026-12-13T00:00:00.000Z');
  assert.equal(validateStayEndsAt(stayEnd, { active: true, now }), null);
  assert.equal(validateStayEndsAt('2026-12-12T23:00:00.000Z', { active: true, now }), 'Stay end must be in the future');
  assert.equal(validateStayEndsAt('not-a-date', { active: true, now }), 'Invalid date');
  assert.equal(validateStayEndsAt('', { active: true, now }), 'Stay end date is required');
  assert.equal(validateStayEndsAt('2020-01-01T00:00:00.000Z', { active: false, now }), null);
  assert.equal(validateStayStartsAt('not-a-date'), 'Invalid start date');
  assert.equal(validateStayStartsAt(stayStart), null);
  const lastAllowed = `${addUtcDays(utcDay(now), 400)}T23:00:00.000Z`;
  const tooFar = `${addUtcDays(utcDay(now), 401)}T00:00:00.000Z`;
  assert.equal(validateStayEndsAt(lastAllowed, { active: true, now }), null);
  assert.equal(validateStayEndsAt(tooFar, { active: true, now }), 'Stay end must be within 400 days');

  const ready = { code: 'ABCD-2345', hotelId: 'hotel_1', guestReference: 'guest-42', stayEndsAt: stayEnd, stayStartsAt: stayStart };
  assert.deepEqual(planHotelCardTisonikSync({ requestedActive: true, savedActive: true, existed: true, previouslyActive: false, fieldsReady: true }), {
    action: 'active',
  });
  assert.deepEqual(planHotelCardTisonikSync({ requestedActive: false, savedActive: false, existed: true, previouslyActive: true, fieldsReady: true }), {
    action: 'revoked',
  });
  assert.deepEqual(planHotelCardTisonikSync({ requestedActive: false, savedActive: false, existed: false, previouslyActive: false, fieldsReady: true }), {
    action: 'revoked',
  });
  assert.deepEqual(planHotelCardTisonikSync({ requestedActive: false, savedActive: false, existed: true, previouslyActive: true, fieldsReady: false }), {
    action: 'skip',
    reason: 'incomplete',
  });
  assert.deepEqual(planHotelCardTisonikSync({ requestedActive: undefined, savedActive: false, existed: false, previouslyActive: false, fieldsReady: false }), {
    action: 'skip',
    reason: 'not_applicable',
  });
  assert.equal(tisonikSyncRecord({ ...ready, guestReference: '' }, ready)?.guestReference, 'guest-42');

  const withoutStart = tisonikCodeRequestBody(activeInput);
  assert.deepEqual(withoutStart, {
    hotelId: 'hotel_1',
    cardCode: 'ABCD-2345',
    guestReference: 'guest-42',
    stayEndsAt: stayEnd,
    status: 'active',
  });
  assert.equal(Object.hasOwn(withoutStart || {}, 'stayStartsAt'), false);
  const withStart = tisonikCodeRequestBody({ ...activeInput, stayStartsAt: new Date(stayStart), guestReference: '  guest-42  ' });
  assert.equal(withStart?.stayStartsAt, stayStart);
  assert.equal(withStart?.guestReference, 'guest-42');
  assert.equal(tisonikCodeRequestBody({ ...activeInput, hotelId: 'bad id' }), null);
  assert.equal(tisonikCodeRequestBody({ ...activeInput, guestReference: 'a'.repeat(81) }), null);

  try {
    configureTestEnv({});
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      throw new Error('fetch should not be called');
    }) as typeof fetch;
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, skipped: true, reason: 'not_configured' });
    configureTestEnv({ url: endpoint });
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, skipped: true, reason: 'not_configured' });
    configureTestEnv({ secret });
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, skipped: true, reason: 'not_configured' });
    configureTestEnv({ url: 'http://tisonik.com/api/integrations/unikmo/codes', secret });
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, skipped: true, reason: 'not_configured' });
    configureTestEnv({ url: 'https://127.0.0.1/api/integrations/unikmo/codes', secret });
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, skipped: true, reason: 'not_configured' });
    assert.equal(called, false);

    configureTestEnv({ url: endpoint, secret });
    assert.deepEqual(await syncTisonikCode({ ...activeInput, hotelId: 'bad id' }), { synced: false, status: 400, error: 'Invalid code data' });
    assert.equal(called, false);

    const registered: Captured[] = [];
    mockFetch(200, { registered: true, revoked: false }, registered);
    const activeResult = await syncTisonikCode({ ...activeInput, stayStartsAt: stayStart });
    assert.deepEqual(activeResult, { synced: true, status: 200 });
    assert.equal(JSON.stringify(activeResult).includes(secret), false);
    assert.equal(registered.length, 1);
    assert.equal(registered[0].url, endpoint);
    assert.equal(registered[0].init.method, 'POST');
    assert.equal(registered[0].init.cache, 'no-store');
    assert.ok(registered[0].init.signal instanceof AbortSignal);
    const headers = registered[0].init.headers as Record<string, string>;
    assert.equal(headers['Content-Type'], 'application/json');
    assert.equal(headers.Authorization, `Bearer ${secret}`);
    assert.deepEqual(JSON.parse(String(registered[0].init.body)), {
      hotelId: 'hotel_1',
      cardCode: 'ABCD-2345',
      guestReference: 'guest-42',
      stayEndsAt: stayEnd,
      stayStartsAt: stayStart,
      status: 'active',
    });

    const revoked: Captured[] = [];
    mockFetch(200, { registered: false, revoked: true }, revoked);
    const revokedResult = await syncTisonikCode({ ...activeInput, status: 'revoked' });
    assert.deepEqual(revokedResult, { synced: true, status: 200 });
    assert.equal(JSON.parse(String(revoked[0].init.body)).status, 'revoked');
    assert.equal(Object.hasOwn(JSON.parse(String(revoked[0].init.body)), 'stayStartsAt'), false);

    const conflict: Captured[] = [];
    mockFetch(409, { error: 'Code already in use' }, conflict);
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, status: 409, error: 'Code already in use' });

    mockFetch(403, { error: 'Unable to register code' }, []);
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, status: 403, error: 'Unable to register code' });

    mockFetch(503, { error: 'stay_service_unavailable' }, []);
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, status: 503, error: 'stay_service_unavailable' });

    globalThis.fetch = (async () => {
      throw new Error('connect ECONNREFUSED');
    }) as typeof fetch;
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, status: 502, error: 'Tisonik code sync failed' });

    globalThis.fetch = (async () => {
      const error = new Error('timed out');
      error.name = 'TimeoutError';
      throw error;
    }) as typeof fetch;
    assert.deepEqual(await syncTisonikCode(activeInput), { synced: false, status: 502, error: 'Tisonik code sync timed out' });
  } finally {
    restoreEnv();
  }

  console.log('Tisonik hotel card code sync checks passed.');
}

main().catch((error) => {
  restoreEnv();
  console.error(error);
  process.exit(1);
});
