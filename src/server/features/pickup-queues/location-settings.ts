import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { locations } from '@/db/schemas';
import type { DbExecutor } from '../shipments/parcel-repositories/parcel-repository.types';

export async function isPickupQueueEnabledAtLocation(
  parcel: { companyId: string; destinationId: string; pickupLocationId: string | null },
  executor: DbExecutor = db,
) {
  if (!parcel.pickupLocationId) return false;
  const [location] = await executor
    .select({ id: locations.id })
    .from(locations)
    .where(
      and(
        eq(locations.id, parcel.pickupLocationId),
        eq(locations.companyId, parcel.companyId),
        eq(locations.branchId, parcel.destinationId),
        eq(locations.isDeleted, false),
        eq(locations.canReceive, true),
        eq(locations.usePickupQueue, true),
      ),
    )
    .limit(1);
  return Boolean(location);
}

export async function hasPickupQueueLocations(companyId: string, branchId: string) {
  const [location] = await db
    .select({ id: locations.id })
    .from(locations)
    .where(
      and(
        eq(locations.companyId, companyId),
        eq(locations.branchId, branchId),
        eq(locations.isDeleted, false),
        eq(locations.canReceive, true),
        eq(locations.usePickupQueue, true),
      ),
    )
    .limit(1);
  return Boolean(location);
}
