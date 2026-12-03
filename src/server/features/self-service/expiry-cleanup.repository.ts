import { sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { SelfServiceDraftStatus } from '@/db/schemas/enums';

export function sweepExpiredSelfServiceBatch(batchSize: number) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local lock_timeout = '500ms'`);
    await tx.execute(sql`set local statement_timeout = '3s'`);
    const [lock] = await tx.execute<{ acquired: boolean }>(sql`
      select pg_try_advisory_xact_lock(91631, 1) as acquired
    `);
    if (!lock?.acquired) return null;

    let drafts = 0;
    for (const status of [SelfServiceDraftStatus.PENDING, SelfServiceDraftStatus.CLAIMED]) {
      const rows = await tx.execute(sql`
        delete from self_service_booking_drafts as drafts using (
          select id from self_service_booking_drafts
          where status = ${status} and expires_at <= timezone('UTC', now())
          order by expires_at limit ${batchSize} for update skip locked
        ) as expired where drafts.id = expired.id returning drafts.id
      `);
      drafts += rows.length;
    }
    const sessions = await tx.execute(sql`
      delete from self_service_sessions as sessions using (
        select key from self_service_sessions where expires_at <= now()
        order by expires_at limit ${batchSize} for update skip locked
      ) as expired where sessions.key = expired.key returning sessions.key
    `);
    return { drafts, sessions: sessions.length };
  });
}
