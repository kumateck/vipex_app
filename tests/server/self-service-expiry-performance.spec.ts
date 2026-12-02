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
import type { AuthUser } from '@/server/plugins/auth';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

describe.skipIf(process.env.SELF_SERVICE_PERFORMANCE_TEST !== '1')(
  'bounded self-service expiry',
  () => {
    test('filters before cleanup, skips locked rows and retains completed drafts and active receipts', async () => {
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
        expect(await listIds()).toHaveLength(4);
        await sweepExpiredSelfServiceBatch(10);
        expect(new Set(await listIds())).toEqual(new Set([ids[3], ids[4]]));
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
