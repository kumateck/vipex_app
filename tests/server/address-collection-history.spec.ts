import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { inArray } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { db } from '@/db/config';
import { branches, deliveries, rolePermissions } from '@/db/schemas';
import { DeliveryMode, ParcelStatus } from '@/db/schemas/enums';
import { routes } from '@/server/features/shipments/parcel-routes/queues';
import { errorHandler } from '@/server/middlewares/error-handler';
import { signAccessToken } from '@/server/utils/jwt';
import { PermissionKeys } from '@/shared/permissions/constants';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';

describe('address collection history', () => {
  const app = new Elysia().use(errorHandler).use(routes);
  const deliveryParcels: string[] = [];
  const day = '2026-10-15';
  const firstOnDay = `${day}T00:00:00.000Z`;
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  let token: string;
  let pendingId: string;
  let firstOnDayId: string;
  let lastOnDayId: string;
  let nextDayId: string;
  const searchCode = createId();

  const request = (query: string, authenticated = true) =>
    app.handle(
      new Request(`http://localhost/call-center/address-collection${query}`, {
        headers: authenticated ? { authorization: `Bearer ${token}` } : undefined,
      }),
    );

  beforeAll(async () => {
    fixture = await createShelfPickupFixture();
    const otherBranch = createId();
    await db.insert(branches).values({
      id: otherBranch,
      companyId: fixture.companyId,
      name: otherBranch,
      createdBy: fixture.actor,
    });
    await db.insert(rolePermissions).values({
      roleId: fixture.roleId,
      companyId: fixture.companyId,
      permission: PermissionKeys.CanMarkDoorstepCalled,
    });
    token = await signAccessToken({ sub: fixture.actor });

    const addDelivery = async (
      timestamp: string | null,
      options: {
        branchId?: string;
        isDeleted?: boolean;
        status?: ParcelStatus;
        bookingCode?: string;
      } = {},
    ) => {
      const status = options.status ?? ParcelStatus.ADDRESS_COLLECTED;
      const parcel = await fixture.parcel(null, {
        status,
        destinationId: options.branchId ?? fixture.branchId,
        ...(options.bookingCode ? { bookingCode: options.bookingCode } : {}),
      });
      deliveryParcels.push(parcel.id);
      await db.insert(deliveries).values({
        parcelId: parcel.id,
        mode: DeliveryMode.DOORSTEP,
        status: ParcelStatus[status],
        dropoffAddress: 'Delivery address',
        receiverCalledConfirmedAt: timestamp ? new Date(timestamp) : null,
        isDeleted: options.isDeleted ?? false,
        createdBy: fixture.actor,
      });
      return parcel.id;
    };

    // Booking order differs from collection order.
    nextDayId = await addDelivery('2026-10-16T00:00:00.000Z', { status: ParcelStatus.DISPATCHED });
    firstOnDayId = await addDelivery(firstOnDay);
    lastOnDayId = await addDelivery(`${day}T23:59:59.999Z`, { bookingCode: searchCode });
    await addDelivery(`${day}T12:30:00.000Z`, { branchId: otherBranch });
    await addDelivery(`${day}T12:00:00.000Z`, { isDeleted: true });
    pendingId = await addDelivery(null, { status: ParcelStatus.HOME_DELIVERY_REQUESTED });
  });

  afterAll(async () => {
    if (deliveryParcels.length) {
      await db.delete(deliveries).where(inArray(deliveries.parcelId, deliveryParcels));
    }
    await fixture?.cleanup();
  });

  test('keeps the pending queue as the default response', async () => {
    const response = await request('');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ data: [{ id: pendingId }] });
  });

  test('sorts by saved collection time before pagination and includes dispatched parcels', async () => {
    const page = await request('?view=collected&pageSize=2');
    expect(page.status).toBe(200);
    expect(await page.json()).toMatchObject({
      data: [{ id: nextDayId }, { id: lastOnDayId }],
      meta: { totalRecords: 3, totalPages: 2 },
    });
    const nextPage = await request('?view=collected&pageSize=2&page=2');
    expect(await nextPage.json()).toMatchObject({
      data: [{ id: firstOnDayId, addressCollectedAt: firstOnDay }],
    });
  });

  test('includes the entire Accra day and excludes the next midnight', async () => {
    const response = await request(`?view=collected&collectedDate=${day}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: [{ id: lastOnDayId }, { id: firstOnDayId }],
      meta: { totalRecords: 2 },
    });
  });

  test('rejects invalid calendar dates and requires authentication', async () => {
    expect((await request('?view=collected&collectedDate=2026-02-30')).status).toBe(400);
    expect((await request('?view=collected', false)).status).toBe(401);
  });

  test('combines booking search with a collection date', async () => {
    const response = await request(`?collectedDate=${day}&search=${searchCode}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: [{ id: lastOnDayId }],
      meta: { totalRecords: 1 },
    });
  });
});
