import { createId } from '@paralleldrive/cuid2';
import { describe, expect, test } from 'bun:test';
import { eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import {
  selfServiceBookingDrafts,
  SelfServiceDraftStatus,
  selfServiceSessions,
} from '@/db/schemas';
import {
  claimSelfServiceDraftSvc,
  listSelfServiceDraftsSvc,
} from '@/server/features/self-service/drafts.service';
import { sweepExpiredSelfServiceBatch } from '@/server/features/self-service/expiry-cleanup.repository';
import {
  listExpiredSelfServiceDraftsSvc,
  reopenExpiredSelfServiceDraftSvc,
} from '@/server/features/self-service/expired-drafts.service';
import { SELF_SERVICE_CLAIM_HOLD_MS } from '@/server/features/self-service/draft-expiry';
import type { AuthUser } from '@/server/plugins/auth';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

describe.skipIf(process.env.SELF_SERVICE_PERFORMANCE_TEST !== '1')(
  'bounded self-service expiry',
  () => {
    test('filters before cleanup, skips locked rows, keeps expired drafts for reopening and purges them later', async () => {
      if (process.env.TEST_DATABASE_URL !== 'postgres:///vipex_performance_local') {
        throw new Error('Use the disposable vipex_performance_local database');
      }
      const fixture = await createShelfPickupFixture();
      const { companyId, branchId, actor: sub } = fixture;
      const actor = { companyId, branchId, sub } as AuthUser;
      const drafts = selfServiceBookingDrafts;
      const expired = new Date(Date.now() - 30_000);
      const active = new Date(Date.now() + 60_000);
      const ids = [createId(), createId(), createId(), createId(), createId()] as const;
      const expiredSession = `self-service:session:${createId()}`;
      const activeReceipt = `self-service:submission:${createId()}`;
      try {
        await db.insert(drafts).values(
          ids.map((id, index) => ({
            id,
            companyId,
            branchId,
            senderFullname: 'Sender',
            senderPhone: '0200000010',
            receiverFullname: 'Receiver',
            receiverPhone: '0200000011',
            parcelContent: 'Test parcel',
            expiresAt: index === 4 ? active : expired,
            status: index === 3 ? SelfServiceDraftStatus.COMPLETED : SelfServiceDraftStatus.PENDING,
          })),
        );
        await db.insert(selfServiceSessions).values([
          { key: expiredSession, payload: '{}', expiresAt: expired },
          { key: activeReceipt, payload: '{}', expiresAt: active },
        ]);
        expect((await listSelfServiceDraftsSvc(actor)).map((draft) => draft.id)).toEqual([ids[4]]);
        await expect(claimSelfServiceDraftSvc(ids[0]!, actor)).rejects.toMatchObject({
          status: 404,
        });
        const listIds = async () =>
          (
            await db.select({ id: drafts.id }).from(drafts).where(eq(drafts.companyId, companyId))
          ).map((row) => row.id);
        expect(await listIds()).toHaveLength(5);

        await db.transaction(async (tx) => {
          await tx.execute(sql`select pg_advisory_xact_lock(91631, 1)`);
          expect(await sweepExpiredSelfServiceBatch(1)).toBeNull();
        });
        await db.transaction(async (tx) => {
          await tx
            .select({ id: drafts.id })
            .from(drafts)
            .where(eq(drafts.id, ids[0]!))
            .for('update');
          expect(await sweepExpiredSelfServiceBatch(1)).toMatchObject({ drafts: 1, sessions: 1 });
          expect(await listIds()).toContain(ids[0]);
        });
        await sweepExpiredSelfServiceBatch(10);
        // Expired drafts are kept (status EXPIRED), not deleted.
        const statuses = new Map(
          (
            await db
              .select({ id: drafts.id, status: drafts.status })
              .from(drafts)
              .where(eq(drafts.companyId, companyId))
          ).map((row) => [row.id, row.status]),
        );
        expect(statuses.size).toBe(5);
        for (const id of ids.slice(0, 3)) {
          expect(statuses.get(id)).toBe(SelfServiceDraftStatus.EXPIRED);
        }
        expect(statuses.get(ids[3])).toBe(SelfServiceDraftStatus.COMPLETED);
        expect(statuses.get(ids[4])).toBe(SelfServiceDraftStatus.PENDING);

        // The Expired tab lists them; Reopen puts one into the officer's claim with a fresh hold.
        expect(new Set((await listExpiredSelfServiceDraftsSvc(actor)).map((d) => d.id))).toEqual(
          new Set(ids.slice(0, 3)),
        );
        const reopened = await reopenExpiredSelfServiceDraftSvc(ids[0]!, actor);
        expect(reopened.status).toBe(SelfServiceDraftStatus.CLAIMED);
        expect(reopened.claimedBy).toBe(sub);
        expect(new Date(reopened.expiresAt).getTime()).toBeGreaterThan(
          Date.now() + SELF_SERVICE_CLAIM_HOLD_MS - 60_000,
        );
        await expect(reopenExpiredSelfServiceDraftSvc(ids[0]!, actor)).rejects.toMatchObject({
          status: 409,
        });

        // Claiming extends a waiting draft's expiry to at least the claim hold.
        const claimed = await claimSelfServiceDraftSvc(ids[4]!, actor);
        expect(new Date(claimed.expiresAt).getTime()).toBeGreaterThan(
          Date.now() + SELF_SERVICE_CLAIM_HOLD_MS - 60_000,
        );

        // Expired drafts older than the retention period are deleted.
        await db
          .update(drafts)
          .set({ expiresAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) })
          .where(eq(drafts.id, ids[1]!));
        expect(await sweepExpiredSelfServiceBatch(10)).toMatchObject({ purged: 1 });
        expect(await listIds()).not.toContain(ids[1]);
        const receipts = await db
          .select({ key: selfServiceSessions.key })
          .from(selfServiceSessions)
          .where(inArray(selfServiceSessions.key, [expiredSession, activeReceipt]));
        expect(receipts).toEqual([{ key: activeReceipt }]);
      } finally {
        await db
          .delete(selfServiceSessions)
          .where(inArray(selfServiceSessions.key, [expiredSession, activeReceipt]));
        await db.delete(drafts).where(eq(drafts.companyId, companyId));
        await fixture.cleanup();
      }
    });
  },
);
