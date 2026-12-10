import { and, eq, inArray, gt } from 'drizzle-orm';
import { db } from '@/db/config';
import { selfServiceBookingDrafts } from '@/db/schemas';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';

export async function createSelfServiceDraftRepo(
  values: typeof selfServiceBookingDrafts.$inferInsert,
  executor: typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0] = db,
) {
  const [row] = await executor.insert(selfServiceBookingDrafts).values(values).returning();
  return row ?? null;
}

/** Inserts drafts in one statement and returns them in the order given. */
export async function createSelfServiceDraftsRepo(
  values: Array<typeof selfServiceBookingDrafts.$inferInsert>,
  executor: typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0] = db,
) {
  if (!values.length) return [];
  const rows = await executor.insert(selfServiceBookingDrafts).values(values).returning();
  const order = new Map(values.map((value, index) => [value.id, index]));
  return values.every((value) => value.id)
    ? rows.toSorted((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    : rows;
}

export async function getSelfServiceDraftRepo(id: string, companyId: string) {
  const [row] = await db
    .select()
    .from(selfServiceBookingDrafts)
    .where(
      and(eq(selfServiceBookingDrafts.id, id), eq(selfServiceBookingDrafts.companyId, companyId)),
    )
    .limit(1);
  return row ?? null;
}

export async function listSelfServiceDraftsForBranchRepo(input: {
  companyId: string;
  branchId: string;
  statuses: number[];
}) {
  return db
    .select()
    .from(selfServiceBookingDrafts)
    .where(
      and(
        eq(selfServiceBookingDrafts.companyId, input.companyId),
        eq(selfServiceBookingDrafts.branchId, input.branchId),
        inArray(selfServiceBookingDrafts.status, input.statuses),
        gt(selfServiceBookingDrafts.expiresAt, new Date()),
      ),
    )
    .orderBy(selfServiceBookingDrafts.createdAt);
}

// Atomic conditional claim: only succeeds if the draft is still PENDING, so
// two agents opening the same draft at once can't both claim it. The claim extends the draft's
// expiry to at least the claim hold (`claimedDraftExpiry`) so it does not run out while charging.
export async function claimSelfServiceDraftRepo(input: {
  id: string;
  companyId: string;
  claimedBy: string;
  expiresAt: Date;
}) {
  const [row] = await db
    .update(selfServiceBookingDrafts)
    .set({
      status: SelfServiceDraftStatus.CLAIMED,
      claimedBy: input.claimedBy,
      claimedAt: new Date(),
      expiresAt: input.expiresAt,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(selfServiceBookingDrafts.id, input.id),
        eq(selfServiceBookingDrafts.companyId, input.companyId),
        eq(selfServiceBookingDrafts.status, SelfServiceDraftStatus.PENDING),
        gt(selfServiceBookingDrafts.expiresAt, new Date()),
      ),
    )
    .returning();
  return row ?? null;
}

export async function releaseSelfServiceDraftRepo(input: {
  id: string;
  companyId: string;
  claimedBy: string;
  expectedUpdatedAt: Date;
}) {
  const [row] = await db
    .update(selfServiceBookingDrafts)
    .set({
      status: SelfServiceDraftStatus.PENDING,
      claimedBy: null,
      claimedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(selfServiceBookingDrafts.id, input.id),
        eq(selfServiceBookingDrafts.companyId, input.companyId),
        eq(selfServiceBookingDrafts.status, SelfServiceDraftStatus.CLAIMED),
        eq(selfServiceBookingDrafts.claimedBy, input.claimedBy),
        eq(selfServiceBookingDrafts.updatedAt, input.expectedUpdatedAt),
        gt(selfServiceBookingDrafts.expiresAt, new Date()),
      ),
    )
    .returning();
  return row ?? null;
}

export async function markSelfServiceDraftCompletedRepo(
  input: {
    id: string;
    completedBy: string;
    bookingId: string;
    parcelId: string;
    expectedUpdatedAt: Date;
  },
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
) {
  const [row] = await tx
    .update(selfServiceBookingDrafts)
    .set({
      status: SelfServiceDraftStatus.COMPLETED,
      completedBy: input.completedBy,
      completedAt: new Date(),
      bookingId: input.bookingId,
      parcelId: input.parcelId,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(selfServiceBookingDrafts.id, input.id),
        eq(selfServiceBookingDrafts.status, SelfServiceDraftStatus.CLAIMED),
        eq(selfServiceBookingDrafts.claimedBy, input.completedBy),
        eq(selfServiceBookingDrafts.updatedAt, input.expectedUpdatedAt),
        gt(selfServiceBookingDrafts.expiresAt, new Date()),
      ),
    )
    .returning();
  return row ?? null;
}

export async function cancelSelfServiceDraftRepo(input: {
  id: string;
  companyId: string;
  cancelledBy: string;
  reason: string;
  expectedStatus: number;
  expectedUpdatedAt: Date;
}) {
  const [row] = await db
    .update(selfServiceBookingDrafts)
    .set({
      status: SelfServiceDraftStatus.CANCELLED,
      cancelledBy: input.cancelledBy,
      cancelledAt: new Date(),
      cancelReason: input.reason,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(selfServiceBookingDrafts.id, input.id),
        eq(selfServiceBookingDrafts.companyId, input.companyId),
        eq(selfServiceBookingDrafts.status, input.expectedStatus),
        eq(selfServiceBookingDrafts.updatedAt, input.expectedUpdatedAt),
      ),
    )
    .returning();
  return row ?? null;
}
