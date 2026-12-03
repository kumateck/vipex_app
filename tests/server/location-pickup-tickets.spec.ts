import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { db } from '@/db/config';
import { locations, parcels, pickupQueues, rolePermissions } from '@/db/schemas';
import { pickupQueuesRoutes } from '@/server/features/pickup-queues/routes';
import { createPickupQueueSvc } from '@/server/features/pickup-queues/service';
import { setPickupQueueHold } from '@/server/features/pickup-queues/hold';
import { errorHandler } from '@/server/middlewares/error-handler';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createTestAccessToken } from '../utils/auth-session';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

const app = new Elysia().use(errorHandler).use(pickupQueuesRoutes);

describe('location pickup tickets', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  beforeAll(async () => {
    fixture = await createShelfPickupFixture();
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });

  test('honors location settings, renews stale tickets, and holds and resumes a current ticket', async () => {
    const parcel = await fixture.parcel();
    await db
      .update(parcels)
      .set({ pickupLocationId: fixture.locationId })
      .where(eq(parcels.id, parcel.id));
    const stale = await fixture.ticket(parcel.id, { day: 1 });
    const scope = { companyId: fixture.companyId, branchId: fixture.branchId };
    const request = { parcelId: parcel.id, queuedBy: fixture.actor, scope, sendSms: false };
    await expect(createPickupQueueSvc(request)).rejects.toThrow(
      'location is not using pickup queues',
    );
    await db
      .update(locations)
      .set({ usePickupQueue: true })
      .where(eq(locations.id, fixture.locationId));

    const ticket = await createPickupQueueSvc(request);
    const today = new Date().toISOString().slice(5, 10);
    expect(ticket.queueCode).toBe(`T-${today}-001`);
    expect((await createPickupQueueSvc(request)).id).toBe(ticket.id);
    const [previous] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, stale.id));
    expect(previous?.endedAt).toBeInstanceOf(Date);

    const paid = await fixture.parcel();
    await db
      .update(parcels)
      .set({ pickupLocationId: fixture.locationId, plannedToBePaidPsw: 0 })
      .where(eq(parcels.id, paid.id));
    expect((await createPickupQueueSvc({ ...request, parcelId: paid.id })).queueCode).toBe(
      `P-${today}-002`,
    );

    const hold = { ...scope, queueId: ticket.id, actorId: fixture.actor };
    await expect(
      setPickupQueueHold({ ...hold, queueId: stale.id, comment: 'Customer left' }),
    ).rejects.toThrow('today');
    expect(await setPickupQueueHold({ ...hold, comment: 'Customer left' })).toMatchObject({
      holdComment: 'Customer left',
    });
    expect(await setPickupQueueHold({ ...hold, comment: null })).toMatchObject({
      holdComment: null,
    });
  });

  test('issues tickets for multiple parcels simultaneously while earlier tickets remain open', async () => {
    const parcelsToQueue = await Promise.all([
      fixture.parcel(),
      fixture.parcel(),
      fixture.parcel(),
    ]);
    await Promise.all(
      parcelsToQueue.map((parcel) =>
        db
          .update(parcels)
          .set({ pickupLocationId: fixture.locationId })
          .where(eq(parcels.id, parcel.id)),
      ),
    );
    await db
      .update(locations)
      .set({ usePickupQueue: true })
      .where(eq(locations.id, fixture.locationId));
    const scope = { companyId: fixture.companyId, branchId: fixture.branchId };
    const create = (parcelId: string) =>
      createPickupQueueSvc({ parcelId, queuedBy: fixture.actor, scope, sendSms: false });
    const [first, second, third, retry] = await Promise.all([
      create(parcelsToQueue[0].id),
      create(parcelsToQueue[1].id),
      create(parcelsToQueue[2].id),
      create(parcelsToQueue[0].id),
    ]);
    expect(new Set([first.queueCode, second.queueCode, third.queueCode]).size).toBe(3);
    expect(retry.id).toBe(first.id);
    for (const ticket of [first, second, third]) {
      expect(ticket.endedAt).toBeNull();
      const [saved] = await db.select().from(pickupQueues).where(eq(pickupQueues.id, ticket.id));
      expect(saved?.endedAt).toBeNull();
    }
  });

  test('only reads ticket and hold details within the authenticated company', async () => {
    const outsider = await createShelfPickupFixture();
    try {
      await db.insert(rolePermissions).values(
        [fixture, outsider].map(({ companyId, roleId }) => ({
          companyId,
          roleId,
          permission: PermissionKeys.CanReadParcels,
        })),
      );
      const sign = (id: string) =>
        createTestAccessToken({ userId: id, email: `${id}@example.test`, permissions: [] });
      const [ownerToken, outsiderToken] = await Promise.all([
        sign(fixture.actor),
        sign(outsider.actor),
      ]);
      const parcel = await fixture.parcel();
      await db
        .update(locations)
        .set({ usePickupQueue: true })
        .where(eq(locations.id, fixture.locationId));
      await db
        .update(parcels)
        .set({ pickupLocationId: fixture.locationId })
        .where(eq(parcels.id, parcel.id));
      const ticket = await createPickupQueueSvc({
        parcelId: parcel.id,
        queuedBy: fixture.actor,
        sendSms: false,
      });
      await db
        .update(pickupQueues)
        .set({ holdComment: 'Waiting at the receiving counter' })
        .where(eq(pickupQueues.id, ticket.id));
      const get = (path: string, token: string) =>
        app.handle(
          new Request(`http://localhost${path}`, {
            headers: { authorization: `Bearer ${token}` },
          }),
        );

      for (const path of [
        `/parcel/${parcel.id}`,
        `/branch/${fixture.branchId}/active`,
        `/branch/${fixture.branchId}/cards`,
      ]) {
        expect((await get(path, ownerToken)).status).toBe(200);
        expect((await get(path, outsiderToken)).status).toBe(404);
      }
    } finally {
      await outsider.cleanup();
    }
  });
});
