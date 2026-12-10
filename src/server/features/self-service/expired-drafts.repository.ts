import { and, desc, eq, gt, inArray, lte, or } from 'drizzle-orm';
import { db } from '@/db/config';
import { selfServiceBookingDrafts as drafts } from '@/db/schemas';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';
import { SELF_SERVICE_EXPIRED_RETENTION_DAYS } from './draft-expiry';

const WAITING = [SelfServiceDraftStatus.PENDING, SelfServiceDraftStatus.CLAIMED];
const DAY_MS = 24 * 60 * 60 * 1000;

/** Expired, or past its expiry but not yet marked by the sweep (it runs every minute). */
function isExpired(now: Date) {
  return or(
    eq(drafts.status, SelfServiceDraftStatus.EXPIRED),
    and(inArray(drafts.status, WAITING), lte(drafts.expiresAt, now)),
  );
}

/** This branch's drafts that expired within the retention period, newest first. */
export async function listExpiredSelfServiceDraftsRepo(input: {
  companyId: string;
  branchId: string;
  limit: number;
}) {
  const now = new Date();
  const since = new Date(now.getTime() - SELF_SERVICE_EXPIRED_RETENTION_DAYS * DAY_MS);
  return db
    .select()
    .from(drafts)
    .where(
      and(
        eq(drafts.companyId, input.companyId),
        eq(drafts.branchId, input.branchId),
        isExpired(now),
        gt(drafts.expiresAt, since),
      ),
    )
    .orderBy(desc(drafts.expiresAt))
    .limit(input.limit);
}

/**
 * Reopens an expired draft straight into the officer's claim with a fresh expiry, so it is
 * completed like any other booking. Only succeeds while the draft is still expired.
 */
export async function reopenExpiredSelfServiceDraftRepo(input: {
  id: string;
  companyId: string;
  branchId: string;
  claimedBy: string;
  expiresAt: Date;
}) {
  const now = new Date();
  const [row] = await db
    .update(drafts)
    .set({
      status: SelfServiceDraftStatus.CLAIMED,
      claimedBy: input.claimedBy,
      claimedAt: now,
      expiresAt: input.expiresAt,
      updatedAt: now,
    })
    .where(
      and(
        eq(drafts.id, input.id),
        eq(drafts.companyId, input.companyId),
        eq(drafts.branchId, input.branchId),
        isExpired(now),
      ),
    )
    .returning();
  return row ?? null;
}
