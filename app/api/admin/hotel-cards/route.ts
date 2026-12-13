import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import HotelCard from '@/models/HotelCard';
import { verifyToken } from '@/lib/auth';
import { hotelCode, missingHotelFields, httpsUrl, newHotelToken } from '@/lib/hotel-card';
import {
  parseStayInstant,
  planHotelCardTisonikSync,
  syncTisonikCode,
  tisonikFailureStatus,
  tisonikSyncRecord,
  validateGuestReference,
  validateHotelId,
  validateStayEndsAt,
  validateStayStartsAt,
  type StayCodeRecord,
  type TisonikSyncResult,
} from '@/lib/tisonik-codes';

export const dynamic = 'force-dynamic';

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function auth(request: NextRequest) {
  const token = request.cookies.get('admin-token')?.value;
  const admin = token ? await verifyToken(token) : null;
  return Boolean(admin?.roles?.includes('admin'));
}

export async function GET(request: NextRequest) {
  if (!(await auth(request))) return json({ error: 'Unauthorized' }, 401);
  await connectDB();
  const cards = await HotelCard.find().select('+accessToken').sort({ updatedAt: -1 }).limit(100).lean();
  return json({
    cards: cards.map((card) => ({
      ...card,
      guestUrl: card.accessToken ? '/hotel/' + card.accessToken : null,
      accessToken: undefined,
      missing: missingHotelFields(card),
    })),
  });
}

const textFields = ['hotelName', 'logoUrl', 'welcomeVideoUrl', 'welcomeMessage'] as const;

function syncInput(source: StayCodeRecord, status: 'active' | 'revoked') {
  return {
    hotelId: String(source.hotelId || ''),
    cardCode: String(source.cardCode || source.code || ''),
    guestReference: String(source.guestReference || ''),
    stayEndsAt: source.stayEndsAt as string | Date | number,
    stayStartsAt: (source.stayStartsAt as string | Date | number | null | undefined) || undefined,
    status,
  };
}

export async function POST(request: NextRequest) {
  if (!(await auth(request))) return json({ error: 'Unauthorized' }, 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const code = String(body?.code || '').trim().toUpperCase();
  if (!hotelCode.test(code)) return json({ error: 'Invalid card code' }, 400);

  const update: Record<string, unknown> = {};
  if (typeof body?.hotelId === 'string') {
    const hotelId = body.hotelId.trim();
    const hotelError = validateHotelId(hotelId);
    if (hotelError) return json({ error: hotelError }, 400);
    update.hotelId = hotelId;
  }
  if (typeof body?.guestReference === 'string') {
    const guestReference = body.guestReference.trim();
    const guestError = validateGuestReference(guestReference);
    if (guestError) return json({ error: guestError }, 400);
    update.guestReference = guestReference;
  }
  for (const field of textFields) {
    const value = body?.[field];
    if (typeof value === 'string') update[field] = value.trim().slice(0, 1000);
  }
  if (body?.stayStartsAt) {
    const startError = validateStayStartsAt(body.stayStartsAt);
    if (startError) return json({ error: startError }, 400);
    const stayStartsAt = parseStayInstant(body.stayStartsAt);
    if (!stayStartsAt) return json({ error: 'Invalid start date' }, 400);
    update.stayStartsAt = stayStartsAt;
  }
  if (body?.stayEndsAt) {
    const endError = validateStayEndsAt(body.stayEndsAt);
    if (endError) return json({ error: endError }, 400);
    const stayEndsAt = parseStayInstant(body.stayEndsAt);
    if (!stayEndsAt) return json({ error: 'Invalid date' }, 400);
    update.stayEndsAt = stayEndsAt;
  }
  for (const field of ['logoUrl', 'welcomeVideoUrl'] as const) {
    if (update[field] && !httpsUrl(update[field] as string)) return json({ error: 'Invalid HTTPS URL: ' + field }, 400);
  }

  await connectDB();
  const old = await HotelCard.findOne({ code }).select('+accessToken');
  if (old && update.hotelId && old.hotelId !== update.hotelId) return json({ error: 'Hotel assignment locked' }, 409);

  const previous = old ? (old.toObject() as StayCodeRecord) : null;
  const merged: StayCodeRecord & Record<string, unknown> = { ...(previous || {}), ...update, code };
  if (!String(merged.hotelId || '').trim() || !String(merged.hotelName || '').trim()) {
    return json({ error: 'Hotel ID and name required' }, 400);
  }

  const missing = missingHotelFields(merged);
  const requestedActive = body?.active === true ? true : body?.active === false ? false : undefined;
  let savedActive = false;
  if (requestedActive === true && missing.length === 0) {
    const hotelError = validateHotelId(merged.hotelId);
    if (!String(merged.hotelId || '').trim() || hotelError) return json({ error: hotelError || 'Hotel ID is required' }, 400);
    const guestError = validateGuestReference(merged.guestReference);
    if (!String(merged.guestReference || '').trim() || guestError) {
      return json({ error: guestError || 'Guest reference must be 1–80 characters' }, 400);
    }
    const endError = validateStayEndsAt(merged.stayEndsAt, { active: true });
    if (endError) return json({ error: endError }, 400);
    savedActive = true;
  }

  const source = tisonikSyncRecord(merged, previous);
  const plan = planHotelCardTisonikSync({
    requestedActive,
    savedActive,
    existed: Boolean(old),
    previouslyActive: Boolean(old?.active),
    fieldsReady: Boolean(source),
  });

  let tisonikSync: TisonikSyncResult =
    plan.action === 'skip' ? { synced: false, skipped: true, reason: plan.reason } : { synced: false, skipped: true, reason: 'not_applicable' };

  if (plan.action === 'active') {
    if (!source) return json({ error: 'Hotel ID, guest reference, and stay end are required' }, 400);
    tisonikSync = await syncTisonikCode(syncInput(source, 'active'));
    if (!tisonikSync.synced && !tisonikSync.skipped) {
      return json({ error: tisonikSync.error || 'Tisonik rejected the code', tisonikSync }, tisonikFailureStatus(tisonikSync.status));
    }
  }

  try {
    const card = await HotelCard.findOneAndUpdate(
      { code },
      { $set: { ...update, active: savedActive }, $setOnInsert: { code, accessToken: newHotelToken() } },
      { upsert: true, new: true, runValidators: true },
    ).select('+accessToken');
    if (!card?.accessToken) return json({ error: 'Unable to save configuration', tisonikSync }, 409);
    if (plan.action === 'revoked' && source) tisonikSync = await syncTisonikCode(syncInput(source, 'revoked'));
    return json({ guestUrl: '/hotel/' + card.accessToken, missing, active: savedActive, tisonikSync });
  } catch {
    return json(plan.action === 'active' ? { error: 'Unable to save configuration', tisonikSync } : { error: 'Unable to save configuration' }, 409);
  }
}
