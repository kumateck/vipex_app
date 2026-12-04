import { createHmac } from 'node:crypto';
import { eq, lte, or, sql } from 'drizzle-orm';
import type { db } from '@/db/config';
import { selfServiceSessions } from '@/db/schemas';
import { getCacheStore } from '@/server/services/cache';
import { env } from '@/server/utils/env';
import { TooManyRequests } from '@/server/utils/http-error';
import { SELF_SERVICE_SUBMISSIONS_PER_WINDOW } from '@/shared/self-service/limits';
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
// Counts submissions: a multiple-receiver submission of up to five drafts counts once.
const MAX_SENDER_BOOKINGS = SELF_SERVICE_SUBMISSIONS_PER_WINDOW;
const SENDER_QUOTA_WINDOW_MS = 15 * 60 * 1000;

export async function applySelfServiceSubmissionQuota(
  tx: Transaction,
  companyId: string,
  senderPhone: string,
  requestIp: string | null,
): Promise<string | undefined> {
  const digest = createHmac('sha256', env.JWT_SECRET)
    .update(`${companyId}:${senderPhone}`)
    .digest('hex');
  const key = `self-service:sender-quota:${digest}`;
  const now = new Date(Date.now());
  const expiresAt = new Date(now.getTime() + SENDER_QUOTA_WINDOW_MS);
  const count = sql<number>`${selfServiceSessions.payload}::integer`;
  const expired = lte(selfServiceSessions.expiresAt, now);
  const [quota] = await tx
    .insert(selfServiceSessions)
    .values({ key, payload: '1', expiresAt })
    .onConflictDoUpdate({
      target: selfServiceSessions.key,
      set: {
        payload: sql`(case when ${expired} then 1 else ${count} + 1 end)::text`,
        expiresAt: sql`case
          when ${expired} or ${count} = ${MAX_SENDER_BOOKINGS - 1}
          then ${expiresAt.toISOString()}::timestamptz else ${selfServiceSessions.expiresAt} end`,
      },
      setWhere: or(expired, sql`${count} < ${MAX_SENDER_BOOKINGS}`),
    })
    .returning({ payload: selfServiceSessions.payload, expiresAt: selfServiceSessions.expiresAt });

  if (!quota) {
    // The upsert holds the quota row lock for this transaction even when the update is rejected.
    const [blocked] = await tx
      .select({ expiresAt: selfServiceSessions.expiresAt })
      .from(selfServiceSessions)
      .where(eq(selfServiceSessions.key, key));
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil(((blocked?.expiresAt ?? expiresAt).getTime() - now.getTime()) / 1000),
    );
    const minutes = Math.ceil(retryAfterSeconds / 60);
    throw TooManyRequests(
      `This phone number has reached the limit of ${MAX_SENDER_BOOKINGS} bookings in 15 minutes. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
      { retryAfterSeconds },
    );
  }

  if (requestIp) {
    const ipCount = await getCacheStore().incr(
      `rl:self-service-draft:ip:${requestIp}`,
      24 * 60 * 60,
    );
    if (ipCount > 200) {
      throw TooManyRequests(
        'Too many self-service submissions from this network today. Please try again later.',
      );
    }
  }

  return Number(quota.payload) === MAX_SENDER_BOOKINGS ? quota.expiresAt.toISOString() : undefined;
}
