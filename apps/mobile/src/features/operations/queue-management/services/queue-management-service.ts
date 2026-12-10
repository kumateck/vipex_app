import { OFFICE_PICKUP_STATUSES } from '@/shared/shipments/office-pickup';
import { mobileApiGet } from '@mobile/lib/api';
import {
  createPickupQueue,
  listPickupQueueCards,
} from '@mobile/features/operations/queue-management/services/pickup-queue-api';
import { getParcelDetails } from '@mobile/features/parcels/services/parcels-api';
import type { ParcelSearchRow } from '@mobile/types/parcels';
import { buildQueueParcelLookup } from './queue-management-queries';

export function loadPickupQueueLocations(token: string, branchId: string) {
  return mobileApiGet<Array<{ id: string; name: string }>>({
    path: `/pickup-queues/branch/${branchId}/locations`,
    token,
  });
}

export function loadQueueBoard(
  token: string,
  branchId: string,
  paymentBucket: 'TP' | 'SP',
  locationId?: string,
) {
  return listPickupQueueCards(token, { branchId, paymentBucket, todayOnly: true, locationId });
}

export function searchQueueParcels(
  token: string,
  input: { search: string; companyId: string; branchId: string; locationId?: string; page: number },
) {
  return mobileApiGet<{
    data: ParcelSearchRow[];
    meta?: { totalRecords?: number; totalPages?: number };
  }>({
    path: '/shipments/parcels',
    token,
    query: {
      ...buildQueueParcelLookup(input.search),
      companyId: input.companyId,
      destinationId: input.branchId,
      locationId: input.locationId,
      statuses: OFFICE_PICKUP_STATUSES.join(','),
      pickupQueueTodayOnly: true,
      page: input.page,
      pageSize: 20,
    },
  });
}

export function loadQueueParcelDetails(token: string, parcelId: string) {
  return getParcelDetails(token, parcelId, { pickupQueueTodayOnly: true });
}

export function issueQueueTicket(token: string, parcelId: string) {
  return createPickupQueue(token, { parcelId });
}
