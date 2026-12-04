import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { createHash, createHmac } from 'node:crypto';
import { Elysia } from 'elysia';
import { createId } from '@paralleldrive/cuid2';
import { db } from '@/db/config';
import { branches, selfServiceBookingDrafts, selfServiceSessions } from '@/db/schemas';
import {
  createSelfServiceSessionToken,
  validateSelfServiceSessionSvc,
} from '@/server/features/self-service/session.service';
import { DatabaseSelfServiceSessionStore } from '@/server/features/self-service/session-store';
import { submitSelfServiceGroupDraftSvc } from '@/server/features/self-service/public-group-draft.service';
import { env } from '@/server/utils/env';
import { resetCacheStoreForTests } from '@/server/services/cache';
import { errorHandler } from '@/server/middlewares/error-handler';
import { selfServicePublicRoutes } from '@/server/features/self-service/public.routes';
import { SELF_SERVICE_TERMS_VERSION } from '@/shared/self-service/terms';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

const SENDER_PHONE = '0557770001';

describe('self-service multiple-receiver submission', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  const tokens: string[] = [];
  const kumasi = createId();
  const takoradi = createId();
  const redisUrl = env.REDIS_URL;
  const quotaKey = () =>
    `self-service:sender-quota:${createHmac('sha256', env.JWT_SECRET)
      .update(`${fixture.companyId}:${SENDER_PHONE}`)
      .digest('hex')}`;

  beforeAll(async () => {
    env.REDIS_URL = undefined;
    resetCacheStoreForTests();
    fixture = await createShelfPickupFixture();
    await db.insert(branches).values([
      { id: kumasi, companyId: fixture.companyId, name: 'Kumasi', createdBy: fixture.actor },
      { id: takoradi, companyId: fixture.companyId, name: 'Takoradi', createdBy: fixture.actor },
    ]);
  });
  afterAll(async () => {
    const store = new DatabaseSelfServiceSessionStore();
    for (const token of tokens) {
      const digest = createHash('sha256').update(token).digest('hex');
      await store.del(`self-service:session:${digest}`);
      await store.del(`self-service:submission:${digest}`);
    }
    env.REDIS_URL = redisUrl;
    resetCacheStoreForTests();
    if (fixture) {
      await store.del(quotaKey());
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
  const receiver = (name: string, phone: string, destinationBranchId: string) => ({
    receiver: { fullname: name, phone },
    destinationBranchId,
    parcelContent: `${name} parcel`,
    parcelValueCedis: 1200.5,
  });
  const payload = (receivers = [
    receiver('Kofi Asante', '0205550101', kumasi),
    receiver('Esi Boateng', '0245550202', takoradi),
    receiver('Yaw Owusu', '0555550303', kumasi),
  ]) => ({
    branchId: fixture.branchId,
    sender: { fullname: 'Ama Mensah', phone: SENDER_PHONE },
    receivers,
    termsAccepted: true as const,
    termsVersion: SELF_SERVICE_TERMS_VERSION,
  });

  test('saves one draft per receiver in one submission and counts the quota once', async () => {
    const session = await start();
    const result = await submitSelfServiceGroupDraftSvc({
      ...payload(),
      sessionToken: session.sessionToken,
    });
    if (result.nextSession) tokens.push(result.nextSession.sessionToken);
    expect(result.bookingsCompleted).toBe(1);
    expect(result.drafts?.map((draft) => draft.position)).toEqual([1, 2, 3]);
    expect(result.draftId).toBe(result.drafts![0]!.draftId);

    const rows = await db
      .select()
      .from(selfServiceBookingDrafts)
      .where(eq(selfServiceBookingDrafts.groupId, result.groupId!));
    const byPosition = rows.toSorted((a, b) => a.groupPosition! - b.groupPosition!);
    expect(byPosition.map((row) => row.id)).toEqual(result.drafts!.map((d) => d.draftId));
    expect(byPosition.map((row) => [row.receiverFullname, row.destinationBranchId])).toEqual([
      ['Kofi Asante', kumasi],
      ['Esi Boateng', takoradi],
      ['Yaw Owusu', kumasi],
    ]);
    for (const row of byPosition) {
      expect(row).toMatchObject({
        senderPhone: SENDER_PHONE,
        groupSize: 3,
        parcelValuePsw: 120050,
        destinationLocationId: null,
        callSender: false,
      });
    }
    const [quota] = await db
      .select({ payload: selfServiceSessions.payload })
      .from(selfServiceSessions)
      .where(eq(selfServiceSessions.key, quotaKey()));
    expect(quota?.payload).toBe('1');

    // A retry with the same token returns the same result; changed details are rejected.
    const retry = await submitSelfServiceGroupDraftSvc({
      ...payload(),
      sessionToken: session.sessionToken,
    });
    expect(retry).toEqual(result);
    await expect(
      submitSelfServiceGroupDraftSvc({
        ...payload([
          receiver('Kofi Asante', '0205550101', kumasi),
          receiver('Akua Darko', '0275550404', takoradi),
        ]),
        sessionToken: session.sessionToken,
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  test('saves nothing when one receiver is invalid and leaves the session usable', async () => {
    const session = await start();
    await expect(
      submitSelfServiceGroupDraftSvc({
        ...payload([
          receiver('Kofi Asante', '0205550101', kumasi),
          receiver('Wrong Branch', '0245550202', fixture.branchId),
        ]),
        sessionToken: session.sessionToken,
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      validateSelfServiceSessionSvc({
        branchId: fixture.branchId,
        sessionToken: session.sessionToken,
      }),
    ).resolves.toMatchObject({ bookingNumber: 1 });
    const rows = await db
      .select({ id: selfServiceBookingDrafts.id })
      .from(selfServiceBookingDrafts)
      .where(eq(selfServiceBookingDrafts.receiverFullname, 'Wrong Branch'));
    expect(rows).toHaveLength(0);
  });

  test('the route accepts 2 to 5 receivers only', async () => {
    const app = new Elysia().use(errorHandler).use(selfServicePublicRoutes);
    const post = async (count: number) => {
      const session = await start();
      const receivers = Array.from({ length: count }, (_, index) =>
        receiver(`Receiver ${index + 1}`, `020555090${index}`, kumasi),
      );
      return app.handle(
        new Request('http://localhost/drafts/group', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-self-service-session': session.sessionToken,
          },
          body: JSON.stringify(payload(receivers)),
        }),
      );
    };
    expect((await post(1)).status).toBe(400);
    expect((await post(6)).status).toBe(400);
    const saved = await post(2);
    expect(saved.status).toBe(200);
    const body = (await saved.json()) as { drafts: unknown[]; nextSession?: { sessionToken: string } };
    expect(body.drafts).toHaveLength(2);
    if (body.nextSession) tokens.push(body.nextSession.sessionToken);
  });
});
