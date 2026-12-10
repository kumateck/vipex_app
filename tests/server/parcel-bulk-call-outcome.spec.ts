import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { eq, inArray, sql } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, ParcelStatus, pickupQueues } from '@/db/schemas';
import { errorHandler } from '@/server/middlewares/error-handler';
import { parcelsRoutes } from '@/server/features/shipments/parcels.routes';
import { createCallCenterScopeFixture } from '../utils/call-center-scope-fixture';

const app = new Elysia().use(errorHandler).group('/parcels', (route) => route.use(parcelsRoutes));

describe('bulk call recording and notification choices', () => {
  let fixture: Awaited<ReturnType<typeof createCallCenterScopeFixture>>;
  let token: string;
  beforeAll(async () => {
    fixture = await createCallCenterScopeFixture();
    token = await fixture.token();
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });

  function post(path: string, body: object) {
    return app.handle(
      new Request(`http://localhost/parcels${path}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );
  }

  test('requires confirmation and stays atomic when one selected attempt is stale', async () => {
    const first = await fixture.parcel();
    const second = await fixture.parcel();
    const choices = {
      callResult: 'picked',
      outcome: 'pickup',
      responseNote: 'Will collect at the office',
      parcels: [{ parcelId: first.id }, { parcelId: second.id }],
    };
    expect((await post('/bulk-call-outcome', choices)).status).toBe(400);
    const stale = await post('/bulk-call-outcome', {
      ...choices,
      confirmedSimilar: true,
      parcels: [
        choices.parcels[0],
        { parcelId: second.id, expectedAttemptId: crypto.randomUUID() },
      ],
    });
    expect(stale.status).toBe(409);
    const ids = [first.id, second.id];
    const pending = await db.select().from(parcels).where(inArray(parcels.id, ids));
    expect(pending.every((row) => row.callCenterAttempt === null)).toBe(true);
    const saved = await post('/bulk-call-outcome', { ...choices, confirmedSimilar: true });
    expect(saved.status).toBe(200);
    expect(await saved.json()).toEqual({
      updatedCount: 2,
      notifications: { sentCount: 0, failedCount: 0, skippedCount: 0 },
    });
    const closed = await db.select().from(parcels).where(inArray(parcels.id, ids));
    expect(new Set(closed.map((row) => row.callCenterAttempt?.id)).size).toBe(2);
    for (const row of closed) {
      expect(row.status).toBe(ParcelStatus.AWAITING_PICKUP);
      expect(row.callCenterCalledAt).toBeInstanceOf(Date);
      expect(row.callCenterAttempt).toMatchObject({
        result: 'picked',
        outcome: 'pickup',
        note: choices.responseNote,
        sendSms: false,
      });
    }
  });

  test('persists an explicit picked-up SMS choice and reports dispatch failure without undoing calls', async () => {
    const single = await fixture.parcel();
    const a = await fixture.parcel();
    const b = await fixture.parcel();
    const choice = {
      callResult: 'picked',
      outcome: 'pickup',
      responseNote: 'Pickup confirmed',
      sendSms: true,
    };
    const response = await post(`/${single.id}/call-center/contact`, choice);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      attempt: { sendSms: true },
      notification: { sentCount: 0, failedCount: 1 },
    });
    const bulk = await post('/bulk-call-outcome', {
      ...choice,
      confirmedSimilar: true,
      parcels: [{ parcelId: a.id }, { parcelId: b.id }],
    });
    expect(bulk.status).toBe(200);
    expect(await bulk.json()).toMatchObject({
      updatedCount: 2,
      notifications: { sentCount: 0, failedCount: 2 },
    });
    const saved = await db
      .select()
      .from(parcels)
      .where(inArray(parcels.id, [a.id, b.id]));
    expect(saved.every((row) => row.callCenterCalledAt && row.callCenterAttempt?.sendSms)).toBe(
      true,
    );
  });

  test('protects an in-progress walk-in and closes pickup tickets when a batch moves to delivery', async () => {
    const first = await fixture.parcel();
    const second = await fixture.parcel();
    const ticket = await fixture.ticket(first.id);
    const choices = {
      callResult: 'picked',
      outcome: 'delivery',
      responseNote: 'Requested home delivery',
      confirmedSimilar: true,
      parcels: [{ parcelId: first.id }, { parcelId: second.id }],
    };
    await db
      .update(parcels)
      .set({
        pendingReceiverHandover: sql`jsonb_build_object(
          'id', ${crypto.randomUUID()}::text,
          'companyId', ${parcels.companyId}, 'branchId', ${parcels.destinationId},
          'receiverId', ${parcels.receiverId}, 'collectorId', ${parcels.receiverId},
          'handoverTarget', 'main'
        )`,
      })
      .where(eq(parcels.id, second.id));
    const blocked = await post('/bulk-call-outcome', choices);
    expect(blocked.status).toBe(409);
    expect(await blocked.text()).toContain('receiver handover in progress');
    const [unchanged] = await db.select().from(parcels).where(eq(parcels.id, first.id));
    expect(unchanged).toMatchObject({
      status: ParcelStatus.AWAITING_PICKUP,
      callCenterAttempt: null,
    });
    await db
      .update(parcels)
      .set({ pendingReceiverHandover: null })
      .where(eq(parcels.id, second.id));
    expect((await post('/bulk-call-outcome', choices)).status).toBe(200);
    const [closed] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, ticket.id));
    expect(closed).toMatchObject({ endedAt: expect.any(Date), endedBy: fixture.actor });
  });
});
