import { and, eq, isNull, sql } from 'drizzle-orm';
import {
  bookingLocationPrefixes,
  bookingReferences,
  bookingReferenceSettings,
  branches,
  locations,
} from '@/db/schemas';
import type { db } from '@/db/config';
import { getBookingBranchCode } from '@/shared/shipments/booking-reference-format';
import { BadRequest, Conflict, ServiceUnavailable } from '@/server/utils/http-error';
import { generateBookingCode } from '@/server/utils/codegen';
import { logger } from '@/server/utils/logger';
import { getBranchBookingPrefix } from '../shipments/booking-services/branch-booking-prefix';
import { generateBookingReference } from './generate';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type IssuanceInput = { companyId: string; sourceId: string; sourceLocationId?: string | null };
type Issuer = (parcelId: string) => Promise<string>;

export async function bookingReferencesEnabled(executor: Pick<Tx, 'select'>) {
  const [row] = await executor
    .select({
      enabled: bookingReferenceSettings.enabled,
      activatedAt: bookingReferenceSettings.activatedAt,
    })
    .from(bookingReferenceSettings)
    .where(eq(bookingReferenceSettings.id, 1));
  if (!row) throw ServiceUnavailable('Booking reference configuration is unavailable');
  return row.enabled;
}

export async function createBookingReferenceIssuer(
  tx: Tx,
  input: IssuanceInput,
  at: Date,
  requestMissing = false,
): Promise<Issuer> {
  const [mode] = await tx
    .select({
      enabled: bookingReferenceSettings.enabled,
      activatedAt: bookingReferenceSettings.activatedAt,
    })
    .from(bookingReferenceSettings)
    .where(eq(bookingReferenceSettings.id, 1))
    .for('share');
  if (!mode) throw ServiceUnavailable('Booking reference configuration is unavailable');
  if (!mode.enabled) {
    if (mode.activatedAt) throw ServiceUnavailable('Booking reference issuance is paused');
    const prefix = await getBranchBookingPrefix(tx, input.companyId, input.sourceId);
    return async () => generateBookingCode(prefix, at);
  }

  if (requestMissing)
    throw BadRequest('A booking request ID is required. Update the app and try again.');
  const locationId = input.sourceLocationId;
  if (!locationId) throw Conflict('Select a sending location before booking a parcel');
  const [source] = await tx
    .select({ name: branches.name, prefix: bookingLocationPrefixes.prefix })
    .from(locations)
    .innerJoin(branches, eq(branches.id, locations.branchId))
    .innerJoin(bookingLocationPrefixes, eq(bookingLocationPrefixes.locationId, locations.id))
    .where(
      and(
        eq(bookingLocationPrefixes.locationId, locationId),
        eq(bookingLocationPrefixes.companyId, input.companyId),
        eq(bookingLocationPrefixes.branchId, input.sourceId),
        isNull(bookingLocationPrefixes.retiredAt),
        eq(locations.companyId, input.companyId),
        eq(locations.branchId, input.sourceId),
        eq(locations.canSend, true),
        eq(locations.isDeleted, false),
        eq(branches.companyId, input.companyId),
        eq(branches.isDeleted, false),
      ),
    )
    .for('share');
  if (!source) throw Conflict('The sending location needs an approved booking prefix');
  if (source.prefix[0] !== getBookingBranchCode(source.name)) {
    throw Conflict('The branch name changed. Approve a new booking prefix for this location.');
  }

  return (parcelId) =>
    reserveReference(tx, { ...input, sourceLocationId: locationId }, source.prefix, parcelId, at);
}

async function reserveReference(
  tx: Tx,
  input: IssuanceInput & { sourceLocationId: string },
  prefix: string,
  parcelId: string,
  at: Date,
) {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    const code = generateBookingReference(prefix, at);
    const [lock] = await tx.execute<{ acquired: boolean }>(
      sql`select pg_try_advisory_xact_lock(hashtextextended(${'booking-reference:' + code}, 0)) as acquired`,
    );
    if (!lock?.acquired) continue;
    const [reserved] = await tx
      .insert(bookingReferences)
      .values({
        code,
        formatVersion: 2,
        parcelId,
        companyId: input.companyId,
        originBranchId: input.sourceId,
        originLocationId: input.sourceLocationId,
        prefix,
        issuedAt: at,
      })
      .onConflictDoNothing({ target: bookingReferences.code })
      .returning({ code: bookingReferences.code });
    if (reserved) {
      if (attempt) logger.warn('booking-reference-collisions', { prefix, attempts: attempt });
      return reserved.code;
    }
  }
  logger.warn('booking-reference-allocation-exhausted', { prefix });
  throw ServiceUnavailable('Could not allocate a booking reference. Retry the same booking.');
}
