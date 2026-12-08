import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db/config';
import { consignmentItems, consignments, deliveries, parcels } from '@/db/schemas';
import { ParcelStatus } from '@/db/schemas/enums';
import { createShelfPickupFixture } from './shelf-pickup-fixture';

const STATUSES = [
  ParcelStatus.AWAITING_PICKUP,
  ParcelStatus.DELIVERED_BY_OFFICE,
  ParcelStatus.AWAITING_PICKUP,
  ParcelStatus.CREATED,
  ParcelStatus.RETURNED_TO_OFFICE,
  ParcelStatus.DELIVERED_AT_HOME,
  ParcelStatus.AWAITING_PICKUP,
];
const PARCEL_COUNT = 14;

/**
 * A company whose parcels exercise every join the parcel list reads: pickup queue tickets
 * (open, ended and from an earlier day), deliveries (returned and queued), consignments (active
 * and removed items), call-center assignment, shelf pickers, payment plans, received and
 * not-received parcels, and name snapshots. Creation times are distinct so every list order is
 * deterministic.
 */
export async function createParcelListComparisonFixture() {
  const fixture = await createShelfPickupFixture({ usePickupQueue: true });
  const { companyId, branchId, actor, oldPicker, newPicker, secondPicker } = fixture;
  const consignmentIds: string[] = [];
  for (const serial of [1, 2]) {
    const [row] = await db
      .insert(consignments)
      .values({
        companyId,
        sourceId: branchId,
        destinationId: branchId,
        consignmentDate: new Date(Date.UTC(2026, 1, 2 + serial)),
        serialForDay: serial,
        code: `C-${serial}`,
        createdBy: actor,
        createdAt: new Date(Date.UTC(2026, 1, 2 + serial, 10)),
      })
      .returning({ id: consignments.id });
    consignmentIds.push(row!.id);
  }
  const parcelIds: string[] = [];
  for (let i = 0; i < PARCEL_COUNT; i += 1) {
    const status = STATUSES[i % STATUSES.length]!;
    const parcel = await fixture.parcel(i % 2 === 0 ? oldPicker : null, { status });
    parcelIds.push(parcel.id);
    await db
      .update(parcels)
      .set({
        createdAt: new Date(Date.UTC(2026, 0, i + 1)),
        updatedAt: new Date(Date.UTC(2026, 2, PARCEL_COUNT - i)),
        receivedAt: i % 4 === 0 ? null : new Date(Date.UTC(2026, 0, i + 2)),
        plannedToBePaidPsw: [0, 1000, 500][i % 3],
        callCenterAssignedToUserId: i % 3 === 0 ? newPicker : null,
        ...(i % 5 === 0 ? { senderNameSnapshot: 'Snapshot Ama' } : {}),
      })
      .where(eq(parcels.id, parcel.id));
    if (status === ParcelStatus.AWAITING_PICKUP && i % 3 !== 2) {
      await fixture.ticket(parcel.id, {
        picker: i % 2 === 0 ? oldPicker : secondPicker,
        ended: i === 6,
        day: i === 7 ? 1 : 0,
      });
    }
    if (i % 4 !== 0) {
      await db.insert(deliveries).values({
        parcelId: parcel.id,
        status: i % 4 === 1 ? 'RETURNED_TO_OFFICE' : 'QUEUED',
        returnedAt: i % 4 === 1 ? new Date(Date.UTC(2026, 0, i + 3)) : null,
        dropoffAddress: `Address ${i}`,
        riderUserId: newPicker,
        chargePsw: 300,
        createdBy: actor,
      });
    }
    if (i % 3 !== 2) {
      await db.insert(consignmentItems).values({
        consignmentId: consignmentIds[i % 3]!,
        parcelId: parcel.id,
      });
    } else if (i === 2) {
      await db.insert(consignmentItems).values({
        consignmentId: consignmentIds[0]!,
        parcelId: parcel.id,
        removedAt: new Date(Date.UTC(2026, 1, 5)),
      });
    }
  }
  const cleanup = async () => {
    await db.delete(deliveries).where(inArray(deliveries.parcelId, parcelIds));
    await db.delete(consignmentItems).where(inArray(consignmentItems.parcelId, parcelIds));
    await db.delete(consignments).where(inArray(consignments.id, consignmentIds));
    await fixture.cleanup();
  };
  return { ...fixture, parcelIds, cleanup };
}
