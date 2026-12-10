import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { Elysia } from 'elysia';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { parcels, ParcelStatus } from '@/db/schemas';
import { callCenterRoutes } from '@/server/features/shipments/call-center.routes';
import { errorHandler } from '@/server/middlewares/error-handler';
import { createCallCenterScopeFixture } from '../utils/call-center-scope-fixture';

describe('assigned call parcel-status filter', () => {
  const app = new Elysia().use(errorHandler).use(callCenterRoutes);
  let fixture: Awaited<ReturnType<typeof createCallCenterScopeFixture>>;
  let token: string;

  beforeAll(async () => {
    fixture = await createCallCenterScopeFixture();
    token = await fixture.token();
  });

  afterAll(async () => {
    await fixture?.cleanup();
  });

  const get = (query: string) =>
    app.handle(
      new Request(`http://localhost/call-center/assigned?${query}`, {
        headers: { authorization: `Bearer ${token}` },
      }),
    );

  test('narrows the assigned queue before pagination and respects location and saved calls', async () => {
    const awaiting = await fixture.parcel();
    const dispatched = await fixture.parcel();
    const saved = await fixture.parcel();
    const otherLocation = await fixture.parcel(fixture.otherLocationId);
    for (const parcel of [dispatched, saved, otherLocation]) {
      await db
        .update(parcels)
        .set({
          status: ParcelStatus.DISPATCHED,
          callCenterCalledAt: parcel.id === saved.id ? new Date() : null,
        })
        .where(eq(parcels.id, parcel.id));
    }

    const pending = await get(`status=${ParcelStatus.AWAITING_PICKUP}&pageSize=1`);
    expect(pending.status).toBe(200);
    expect(await pending.json()).toMatchObject({
      data: [{ id: awaiting.id }],
      meta: { totalRecords: 1 },
    });

    const dispatchQuery = `status=${ParcelStatus.DISPATCHED}&pageSize=1`;
    const activeDispatch = await get(dispatchQuery);
    expect(activeDispatch.status).toBe(200);
    expect(await activeDispatch.json()).toMatchObject({
      data: [{ id: dispatched.id }],
      meta: { totalRecords: 1 },
    });

    const includingSaved = await get(`${dispatchQuery}&includeSavedOutcomes=true`);
    expect(includingSaved.status).toBe(200);
    expect(await includingSaved.json()).toMatchObject({ meta: { totalRecords: 2, totalPages: 2 } });
  });

  test('rejects statuses outside the call queue', async () => {
    expect((await get(`status=${ParcelStatus.DELIVERED_BY_OFFICE}`)).status).toBe(400);
  });
});
