import { and, eq, gte, isNull, lte, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { auditLogs, bookingLocationPrefixes, bookingReferences, branches } from '@/db/schemas';
import {
  BOOKING_LOCATION_CODE_PATTERN,
  getBookingBranchCode,
  getBookingLocationCodeCandidates,
} from '@/shared/shipments/booking-reference-format';
import { BadRequest, Conflict, Forbidden, NotFound } from '@/server/utils/http-error';
import { getBookingMonthCode } from './generate';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type PrefixActor = { companyId: string; actorId: string; canMigrateBranchPrefix?: boolean };
type LocationIdentity = { id: string; companyId: string; branchId: string; name: string };

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

async function getBranchCode(companyId: string, branchId: string, executor: Pick<Tx, 'select'>) {
  const [branch] = await executor
    .select({ name: branches.name })
    .from(branches)
    .where(
      and(
        eq(branches.id, branchId),
        eq(branches.companyId, companyId),
        eq(branches.isDeleted, false),
      ),
    )
    .for('share');
  if (!branch) throw NotFound('Branch not found');
  const code = getBookingBranchCode(branch.name);
  if (!code) throw Conflict('The branch name needs an alphabetical first character');
  return code;
}

export async function suggestLocationPrefix(input: {
  companyId: string;
  branchId: string;
  name: string;
  code?: string;
}) {
  const branchCode = await getBranchCode(input.companyId, input.branchId, db);
  const [candidates, reservations] = await Promise.all([
    getBookingLocationCodeCandidates(input.name),
    db
      .select({ prefix: bookingLocationPrefixes.prefix })
      .from(bookingLocationPrefixes)
      .where(
        and(
          gte(bookingLocationPrefixes.prefix, branchCode + 'AA'),
          lte(bookingLocationPrefixes.prefix, branchCode + 'ZZ'),
        ),
      ),
  ]);
  const taken = new Set(reservations.map(({ prefix }) => prefix));
  const available = (code: string) => !taken.has(branchCode + code);
  const natural = candidates.find(available);
  let fallback: string | undefined;
  if (!natural) {
    outer: for (const first of alphabet) {
      for (const second of alphabet) {
        if (available(first + second)) {
          fallback = first + second;
          break outer;
        }
      }
    }
  }
  const requested = input.code?.trim().toUpperCase();
  const suggestedCode = natural ?? fallback ?? null;
  const exampleCode =
    requested && BOOKING_LOCATION_CODE_PATTERN.test(requested) ? requested : suggestedCode;
  return {
    branchCode,
    initialCode: candidates[0] ?? null,
    suggestedCode,
    initialAvailable: candidates[0] ? available(candidates[0]) : false,
    requiresApproval: !natural,
    requestedAvailable: requested
      ? BOOKING_LOCATION_CODE_PATTERN.test(requested) && available(requested)
      : null,
    example: exampleCode
      ? branchCode + exampleCode + getBookingMonthCode(new Date()) + '58327R'
      : null,
  };
}

function activePrefix(locationId: string) {
  return and(
    eq(bookingLocationPrefixes.locationId, locationId),
    isNull(bookingLocationPrefixes.retiredAt),
  );
}

export const locationPrefixIssued = sql<boolean>`exists (
  select 1 from ${bookingReferences}
  where ${bookingReferences.prefix} = ${bookingLocationPrefixes.prefix}
    and ${bookingReferences.formatVersion} = 2
)`;

export async function configureLocationPrefix(
  tx: Tx,
  location: LocationIdentity,
  actor: PrefixActor,
  options: { code?: string; migrate?: boolean } = {},
) {
  const branchCode = await getBranchCode(location.companyId, location.branchId, tx);
  const requested = options.code?.trim().toUpperCase() || undefined;
  if (requested && !BOOKING_LOCATION_CODE_PATTERN.test(requested))
    throw BadRequest('Location code must contain exactly two letters');

  const [current] = await tx
    .select({ prefix: bookingLocationPrefixes.prefix, issued: locationPrefixIssued })
    .from(bookingLocationPrefixes)
    .where(activePrefix(location.id))
    .for('update');

  if (current) {
    const branchChanged = current.prefix[0] !== branchCode;
    if (!branchChanged && (!requested || branchCode + requested === current.prefix))
      return current.prefix;
    if (branchChanged && (!options.migrate || !actor.canMigrateBranchPrefix))
      throw Forbidden(
        'A branch administrator must approve a new prefix after the branch initial changes',
      );
    if (!branchChanged && current.issued)
      throw Conflict('An issued location code cannot be changed');
    await retireLocationPrefix(tx, location, actor);
  }

  const candidates = requested ? [requested] : getBookingLocationCodeCandidates(location.name);
  for (const code of candidates) {
    const prefix = branchCode + code;
    const [saved] = await tx
      .insert(bookingLocationPrefixes)
      .values({
        prefix,
        companyId: location.companyId,
        branchId: location.branchId,
        locationId: location.id,
        approvedBy: actor.actorId,
      })
      .onConflictDoNothing({ target: bookingLocationPrefixes.prefix })
      .returning({ prefix: bookingLocationPrefixes.prefix });
    if (!saved) continue;
    await auditPrefix(tx, location, actor, 'BOOKING_PREFIX_APPROVED', saved.prefix);
    return saved.prefix;
  }
  throw Conflict(
    requested
      ? 'This booking prefix is already assigned or permanently reserved'
      : 'Approve an available location code to reserve the booking prefix',
  );
}

export async function retireLocationPrefix(tx: Tx, location: LocationIdentity, actor: PrefixActor) {
  const [previous] = await tx
    .update(bookingLocationPrefixes)
    .set({ retiredAt: new Date(), retiredBy: actor.actorId })
    .where(activePrefix(location.id))
    .returning({ prefix: bookingLocationPrefixes.prefix });
  if (previous) await auditPrefix(tx, location, actor, 'BOOKING_PREFIX_RETIRED', previous.prefix);
}

async function auditPrefix(
  tx: Tx,
  location: LocationIdentity,
  actor: PrefixActor,
  action: string,
  prefix: string,
) {
  await tx.insert(auditLogs).values({
    companyId: location.companyId,
    actorUserId: actor.actorId,
    entityType: 'location',
    entityId: location.id,
    action,
    message: 'Location booking prefix configuration',
    metadata: { prefix, branchId: location.branchId },
  });
}

export function activeLocationPrefixJoin(locationId: typeof import('@/db/schemas').locations.id) {
  return and(
    eq(bookingLocationPrefixes.locationId, locationId),
    isNull(bookingLocationPrefixes.retiredAt),
  );
}
