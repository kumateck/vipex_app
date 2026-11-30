import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { branches, parcels, ParcelStatus } from '@/db/schemas';
import { markIncomingParcelsArrivedSvc } from '@/server/features/shipments/parcel-bulk-receiving.service';
import { returnParcelToSourceSvc } from '@/server/features/shipments/return-to-source.service';
import { listParcelsSvc } from '@/server/features/shipments/parcel-services/queries';
import { createShelfPickupFixture } from '../utils/shelf-pickup-fixture';
import { buildReturnStickerHtml } from '@/shared/printing/return-sticker-html';

describe('frontline parcel routing', () => {
  let fixture: Awaited<ReturnType<typeof createShelfPickupFixture>>;
  let sourceId: string;
  beforeAll(async () => {
    fixture = await createShelfPickupFixture();
    sourceId = createId();
    await db.insert(branches).values({
      id: sourceId,
      name: 'Origin branch',
      companyId: fixture.companyId,
      createdBy: fixture.actor,
    });
  });
  afterAll(async () => {
    await fixture?.cleanup();
  });

  test('records an arrival and routes only the flagged parcels to home delivery', async () => {
    const [home, office] = await Promise.all([fixture.parcel(), fixture.parcel()]);
    for (const [row, homeDeliveryRequested] of [
      [home, true],
      [office, false],
    ] as const) {
      await db
        .update(parcels)
        .set({
          status: ParcelStatus.IN_TRANSIT,
          receivedAt: null,
          sourceId,
          pickupLocationId: fixture.locationId,
          homeDeliveryRequested,
          callSender: true,
        })
        .where(eq(parcels.id, row.id));
    }
    await markIncomingParcelsArrivedSvc({
      parcelIds: [home.id, office.id],
      companyId: fixture.companyId,
      branchId: fixture.branchId,
      actorUserId: fixture.actor,
    });
    const getParcel = async (id: string) =>
      (await db.select().from(parcels).where(eq(parcels.id, id)))[0];
    expect(await getParcel(home.id)).toMatchObject({
      status: ParcelStatus.HOME_DELIVERY_REQUESTED,
      receivedBy: fixture.actor,
      receivedAt: expect.any(Date),
      senderId: home.senderId,
      receiverId: home.receiverId,
      callSender: true,
    });
    expect(await getParcel(office.id)).toMatchObject({
      status: ParcelStatus.ARRIVED_AT_DESTINATION,
      receivedBy: fixture.actor,
    });
  });

  test('issues stable searchable return tags and keeps the return charge separate', async () => {
    for (const charge of [undefined, '15.25']) {
      const parcel = await fixture.parcel();
      await db.update(parcels).set({ sourceId }).where(eq(parcels.id, parcel.id));
      const scope = {
        companyId: fixture.companyId,
        branchId: fixture.branchId,
        actorUserId: fixture.actor,
      };
      const result = await returnParcelToSourceSvc({
        ...scope,
        parcelId: parcel.id,
        reason: 'Requested by sender',
        returnChargeCedis: charge,
      });
      const expected = charge ? 1525 : 0;
      const rows = await listParcelsSvc({
        companyId: fixture.companyId,
        parcelCode: result.returnTag,
        limit: 5,
        offset: 0,
      });
      expect(rows.data).toMatchObject([
        {
          id: parcel.id,
          returnChargePsw: expected,
          trackingCode: parcel.trackingCode,
          chargePsw: parcel.chargePsw,
        },
      ]);
      const label = buildReturnStickerHtml({
        returnTag: result.returnTag,
        bookingCode: parcel.bookingCode,
        trackingCode: parcel.trackingCode,
        sourceBranch: 'Origin branch',
        currentBranch: 'Receiving branch',
        senderName: 'Sender',
        senderPhone: '0245550100',
        parcelDetails: parcel.parcelDetails,
        returnChargePsw: expected,
      });
      expect(label).toContain(result.returnTag);
      expect(label).toContain(charge ? 'GHS 15.25' : 'No charge');
    }
  });
});
