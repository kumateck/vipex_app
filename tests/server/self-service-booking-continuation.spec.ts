import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { createHash, createHmac } from 'node:crypto';
import { Elysia } from 'elysia';
import { db } from '@/db/config';
import { branches, locations, selfServiceBookingDrafts } from '@/db/schemas';
import {
  createSelfServiceSessionToken,
  validateSelfServiceSessionSvc,
} from '@/server/features/self-service/session.service';
import { DatabaseSelfServiceSessionStore } from '@/server/features/self-service/session-store';
import { persistPublicDraft } from '@/server/features/self-service/persist-public-draft';
import { createId } from '@paralleldrive/cuid2';
import { submitSelfServiceDraftSvc } from '@/server/features/self-service/public-draft.service';
import { env } from '@/server/utils/env';
import { resetCacheStoreForTests } from '@/server/services/cache';
import { errorHandler } from '@/server/middlewares/error-handler';
import { selfServicePublicRoutes } from '@/server/features/self-service/public.routes';
import { SELF_SERVICE_TERMS_VERSION } from '@/shared/self-service/terms';
import { SELF_SERVICE_SUBMISSIONS_PER_WINDOW } from '@/shared/self-service/limits';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

describe('self-service persisted continuation', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  const tokens: string[] = [];
  const destinationId = createId();
  const destinationLocationId = createId();
  const redisUrl = env.REDIS_URL;
  beforeAll(async () => {
    env.REDIS_URL = undefined;
    resetCacheStoreForTests();
    fixture = await createShelfPickupFixture();
    await db.insert(branches).values({
      id: destinationId,
      companyId: fixture.companyId,
      name: 'Test destination',
      createdBy: fixture.actor,
    });
    await db.insert(locations).values({
      id: destinationLocationId,
      companyId: fixture.companyId,
      branchId: destinationId,
      name: 'Destination receiving desk',
      createdBy: fixture.actor,
    });
  });
  afterAll(async () => {
    const store = new DatabaseSelfServiceSessionStore();
    for (const token of tokens) {
      await store.del(`self-service:session:${createHash('sha256').update(token).digest('hex')}`);
      await store.del(
        `self-service:submission:${createHash('sha256').update(token).digest('hex')}`,
      );
    }
    env.REDIS_URL = redisUrl;
    resetCacheStoreForTests();
    if (fixture) {
      for (const phone of ['0551112222', '0551113333', '0551114444']) {
        const digest = createHmac('sha256', env.JWT_SECRET)
          .update(`${fixture.companyId}:${phone}`)
          .digest('hex');
        await store.del(`self-service:sender-quota:${digest}`);
      }
      await db
        .delete(selfServiceBookingDrafts)
        .where(eq(selfServiceBookingDrafts.companyId, fixture.companyId));
      await fixture.cleanup();
    }
  });
  const start = async () => {
    const session = await createSelfServiceSessionToken({ branchId: fixture.branchId });
    tokens.push(session.sessionToken);
    return session;
  };
  const submit = (
    sessionToken: string,
    companyId = fixture.companyId,
    sourceBranchId = fixture.branchId,
  ) =>
    persistPublicDraft({
      sessionToken,
      fingerprint: 'test-request',
      branchName: 'Test branch',
      drafts: [
        {
          companyId,
          branchId: sourceBranchId,
          senderFullname: 'Sender',
          senderPhone: '0551112222',
          receiverFullname: 'Receiver',
          receiverPhone: '0553334444',
          parcelContent: 'Documents',
          expiresAt: new Date(Date.now() + 3600000),
        },
      ],
    });
  const publicDraft = (phone = '0551112222') => ({
    branchId: fixture.branchId,
    sender: { fullname: 'Sender', phone },
    receiver: { fullname: 'Receiver', phone: '0553334444' },
    destinationBranchId: destinationId,
    parcelContent: 'Documents',
    parcelValueCedis: 0,
    termsAccepted: true,
    termsVersion: SELF_SERVICE_TERMS_VERSION,
  });
  const publicSubmit = (sessionToken: string, phone?: string) =>
    submitSelfServiceDraftSvc({ ...publicDraft(phone), sessionToken });

  test('accepts five drafts, enforces a fresh 15-minute phone cooldown and preserves retries', async () => {
    let session: Awaited<ReturnType<typeof start>> | null = await start();
    let cooldownUntil: string | undefined;
    for (let count = 1; count <= SELF_SERVICE_SUBMISSIONS_PER_WINDOW; count++) {
      const current = session!;
      const result = await publicSubmit(current.sessionToken);
      expect(result.bookingsCompleted).toBe(count);
      expect(await publicSubmit(current.sessionToken)).toEqual(result);
      cooldownUntil = result.bookingCooldownUntil;
      session = result.nextSession;
      if (session) tokens.push(session.sessionToken);
    }
    expect(session).toBeNull();
    if (!cooldownUntil) throw new Error('Expected the fifth booking to start a cooldown');
    const rows = await db
      .select()
      .from(selfServiceBookingDrafts)
      .where(eq(selfServiceBookingDrafts.companyId, fixture.companyId));
    expect(rows).toHaveLength(SELF_SERVICE_SUBMISSIONS_PER_WINDOW);
    for (const row of rows) {
      expect(row).toMatchObject({
        destinationBranchId: destinationId,
        destinationLocationId: null,
      });
    }
    const firstToken = tokens[0]!;
    const original = await publicSubmit(firstToken);
    await expect(
      persistPublicDraft({
        sessionToken: firstToken,
        fingerprint: 'changed-request',
        branchName: 'Test branch',
        drafts: [
          {
            companyId: fixture.companyId,
            branchId: fixture.branchId,
            senderFullname: 'Changed',
            senderPhone: '0551112222',
            receiverFullname: 'Receiver',
            receiverPhone: '0553334444',
            parcelContent: 'Other contents',
            expiresAt: new Date(),
          },
        ],
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await publicSubmit(firstToken)).draftId).toBe(original.draftId);

    const app = new Elysia().use(errorHandler).use(selfServicePublicRoutes);
    const blockedSession = await start();
    const blocked = await app.handle(
      new Request('http://localhost/drafts', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-self-service-session': blockedSession.sessionToken,
        },
        body: JSON.stringify(publicDraft('055-111-2222')),
      }),
    );
    expect(blocked.status).toBe(429);
    const retryAfter = Number(blocked.headers.get('retry-after'));
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(900);
    await expect(
      validateSelfServiceSessionSvc({
        branchId: fixture.branchId,
        sessionToken: blockedSession.sessionToken,
      }),
    ).resolves.toMatchObject({ bookingNumber: 1 });

    const resumesAt = Date.parse(cooldownUntil);
    const clock = spyOn(Date, 'now').mockReturnValue(resumesAt - 1_000);
    try {
      const early = await start();
      await expect(publicSubmit(early.sessionToken)).rejects.toMatchObject({
        status: 429,
        details: { retryAfterSeconds: 1 },
      });
      clock.mockReturnValue(resumesAt);
      const result = await publicSubmit(early.sessionToken);
      expect(result.bookingsCompleted).toBe(1);
      expect(result.bookingCooldownUntil).toBeUndefined();
      if (result.nextSession) tokens.push(result.nextSession.sessionToken);
    } finally {
      clock.mockRestore();
    }
  });
  test('concurrent submissions return the same draft and continuation', async () => {
    const session = await start();
    const results = await Promise.allSettled([
      publicSubmit(session.sessionToken, '0551113333'),
      publicSubmit(session.sessionToken, '0551113333'),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(2);
    if (results[0]?.status === 'fulfilled' && results[1]?.status === 'fulfilled')
      expect(results[0].value).toEqual(results[1].value);
    for (const result of results)
      if (result.status === 'fulfilled' && result.value.nextSession)
        tokens.push(result.value.nextSession.sessionToken);
  });
  test('concurrent scans can only use the final sender booking slot once', async () => {
    const phone = '0551114444';
    let session = await start();
    for (let index = 0; index < SELF_SERVICE_SUBMISSIONS_PER_WINDOW - 1; index++) {
      const saved = await publicSubmit(session.sessionToken, phone);
      if (!saved.nextSession) throw new Error('Expected a continuation');
      session = saved.nextSession;
      tokens.push(session.sessionToken);
    }
    const otherScan = await start();
    const contenders = [session, otherScan];
    const results = await Promise.allSettled(
      contenders.map(({ sessionToken }) => publicSubmit(sessionToken, phone)),
    );
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    for (const [index, result] of results.entries()) {
      const { sessionToken } = contenders[index]!;
      if (result.status === 'fulfilled') {
        expect(result.value.bookingCooldownUntil).toBeDefined();
        expect(result.value.nextSession).toBeNull();
        expect(await publicSubmit(sessionToken, phone)).toEqual(result.value);
      } else {
        expect(result.reason).toMatchObject({ status: 429 });
        await expect(
          validateSelfServiceSessionSvc({ branchId: fixture.branchId, sessionToken }),
        ).resolves.toBeDefined();
      }
    }
  });
  test('rolls back consumption on branch mismatch or draft write failure', async () => {
    const session = await start();
    await expect(
      submit(session.sessionToken, fixture.companyId, destinationId),
    ).rejects.toMatchObject({ status: 410 });
    await expect(submit(session.sessionToken, 'missing-company')).rejects.toThrow();
    await expect(
      validateSelfServiceSessionSvc({
        branchId: fixture.branchId,
        sessionToken: session.sessionToken,
      }),
    ).resolves.toMatchObject({ bookingNumber: 1 });
    const saved = await submit(session.sessionToken);
    expect(saved.bookingsCompleted).toBe(1);
    if (saved.nextSession) tokens.push(saved.nextSession.sessionToken);
  });
});
