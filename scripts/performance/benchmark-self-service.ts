import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import { closeSql, db, sql } from '@/db/config';
import { branches, selfServiceBookingDrafts, SelfServiceDraftStatus } from '@/db/schemas';
import { listSelfServiceDraftsSvc } from '@/server/features/self-service/drafts.service';
import { submitSelfServiceDraftSvc } from '@/server/features/self-service/public-draft.service';
import { issueSelfServiceSessionSvc } from '@/server/features/self-service/session.service';
import type { AuthUser } from '@/server/plugins/auth';
import { SELF_SERVICE_TERMS_VERSION } from '@/shared/self-service/terms';
import { createShelfPickupFixture } from '../../tests/utils/shelf-pickup-fixture';

if (
  process.env.NODE_ENV !== 'test' ||
  process.env.DATABASE_URL !== 'postgres:///vipex_performance_local' ||
  process.env.TEST_DATABASE_URL !== process.env.DATABASE_URL ||
  !process.env.PGHOST?.startsWith('/private/tmp/')
) {
  throw new Error(
    'Use the dedicated local vipex_performance_local database and a temporary Unix socket',
  );
}

async function measure(run: () => Promise<unknown>, samples: number) {
  await sql`select pg_stat_statements_reset()`;
  const timings: number[] = [];
  for (let index = 0; index < samples; index += 1) {
    const start = performance.now();
    await run();
    timings.push(performance.now() - start);
  }
  const statements = await sql`
    select lower(split_part(query, ' ', 1)) as operation, sum(calls)::int as calls
    from pg_stat_statements
    where dbid = (select oid from pg_database where datname = current_database())
      and query !~* '^select pg_stat_statements_reset' and query !~* '^show '
    group by 1 order by 1
  `;
  timings.sort((a, b) => a - b);
  const percentile = (p: number) => Number(timings[Math.ceil(samples * p) - 1]!.toFixed(2));
  return { samples, p50Ms: percentile(0.5), p95Ms: percentile(0.95), statements };
}

const fixture = await createShelfPickupFixture();
try {
  const destination = createId();
  await db.insert(branches).values({
    id: destination,
    companyId: fixture.companyId,
    name: 'Benchmark destination',
    createdBy: fixture.actor,
  });
  const activeUntil = new Date(Date.now() + 60_000);
  const expiredAt = new Date(Date.now() - 60_000);
  await db.insert(selfServiceBookingDrafts).values(
    Array.from({ length: 120 }, (_, index) => ({
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      senderFullname: 'Synthetic sender',
      senderPhone: '0200000001',
      receiverFullname: 'Synthetic receiver',
      receiverPhone: '0200000002',
      parcelContent: 'Sample',
      status: SelfServiceDraftStatus.PENDING,
      expiresAt: index < 100 ? activeUntil : expiredAt,
    })),
  );
  const actor = {
    sub: fixture.actor,
    companyId: fixture.companyId,
    branchId: fixture.branchId,
  } as AuthUser;
  const queue = await measure(() => listSelfServiceDraftsSvc(actor), 40);
  const sessions = await Promise.all(
    Array.from({ length: 10 }, () => issueSelfServiceSessionSvc({ branchId: fixture.branchId })),
  );
  const request = (sessionToken: string) =>
    submitSelfServiceDraftSvc({
      branchId: fixture.branchId,
      destinationBranchId: destination,
      sender: { fullname: 'Synthetic sender', phone: '0200000001' },
      receiver: { fullname: 'Synthetic receiver', phone: '0200000002' },
      parcelContent: 'Sample',
      parcelValueCedis: 10,
      termsAccepted: true,
      termsVersion: SELF_SERVICE_TERMS_VERSION,
      sessionToken,
    });
  let index = 0;
  const submit = await measure(() => request(sessions[index++]!.sessionToken), sessions.length);
  const replay = await measure(() => request(sessions[0]!.sessionToken), 10);
  console.log(JSON.stringify({ queue, submit, replay }, null, 2));
} finally {
  await db
    .delete(selfServiceBookingDrafts)
    .where(eq(selfServiceBookingDrafts.companyId, fixture.companyId));
  await fixture.cleanup();
  await closeSql();
}
