import { apiRequest } from '@mobile/lib/api';
import type { ParcelFullDetails, ParcelHistoryEvent, ParcelSearchRow } from '@mobile/types/parcels';

export async function searchParcels(
  accessToken: string,
  input: {
    search?: string;
    parcelCode?: string;
    locationId?: string;
    companyId: string;
    destinationId?: string;
    status?: number;
    senderPaid?: boolean;
    includeDeleted?: boolean;
    pickupQueueTodayOnly?: boolean;
    page?: number;
    pageSize?: number;
  },
): Promise<{ data: ParcelSearchRow[]; meta?: { totalRecords?: number; totalPages?: number } }> {
  return apiRequest<{
    data: ParcelSearchRow[];
    meta?: { totalRecords?: number; totalPages?: number };
  }>({
    path: '/shipments/parcels',
    token: accessToken,
    query: {
      page: input.page ?? 1,
      pageSize: input.pageSize ?? 20,
      search: input.search,
      parcelCode: input.parcelCode,
      locationId: input.locationId,
      companyId: input.companyId,
      destinationId: input.destinationId,
      status: input.status,
      senderPaid: input.senderPaid,
      includeDeleted: input.includeDeleted,
      pickupQueueTodayOnly: input.pickupQueueTodayOnly,
    },
  });
}

export async function getParcelDetails(
  accessToken: string,
  parcelId: string,
  input: { pickupQueueTodayOnly?: boolean } = {},
): Promise<ParcelFullDetails> {
  const payload = await apiRequest<unknown>({
    path: `/shipments/parcels/${parcelId}/details`,
    token: accessToken,
    query: { pickupQueueTodayOnly: input.pickupQueueTodayOnly },
  });
  const candidate =
    typeof payload === 'object' && payload !== null && 'data' in payload
      ? (payload as { data?: unknown }).data
      : payload;

  const details = candidate as Partial<ParcelFullDetails> | null;
  if (!details?.parcel) {
    throw new Error('Parcel details response missing parcel object');
  }

  return {
    ...(details as ParcelFullDetails),
    parcel: details.parcel,
    pickupQueue: details.pickupQueue ?? null,
    delivery: details.delivery ?? null,
    payments: Array.isArray(details.payments) ? details.payments : [],
    consignments: Array.isArray(details.consignments) ? details.consignments : [],
    internalHolder: details.internalHolder ?? null,
    dispositionActions: Array.isArray(details.dispositionActions) ? details.dispositionActions : [],
    storageWaivers: Array.isArray(details.storageWaivers) ? details.storageWaivers : [],
    storageSettlement: details.storageSettlement ?? null,
  };
}

export async function getParcelHistory(
  accessToken: string,
  parcelId: string,
): Promise<ParcelHistoryEvent[]> {
  const payload = await apiRequest<{ events?: ParcelHistoryEvent[] }>({
    path: `/shipments/parcels/${parcelId}/history`,
    token: accessToken,
  });
  return Array.isArray(payload?.events) ? payload.events : [];
}

export async function updateParcelStatus(
  accessToken: string,
  parcelId: string,
  status: number,
): Promise<{ id: string }> {
  return apiRequest<{ id: string }>({
    path: `/shipments/parcels/${parcelId}`,
    method: 'PATCH',
    token: accessToken,
    body: { status },
  });
}

export async function updateParcel(
  accessToken: string,
  input: {
    id: string;
    parcelDetails?: string;
    parcelContent?: string;
    status?: number;
    secondReceiverId?: string | null;
  },
): Promise<{ id: string }> {
  const { id, ...body } = input;
  return apiRequest<{ id: string }>({
    path: `/shipments/parcels/${id}`,
    method: 'PATCH',
    token: accessToken,
    body,
  });
}
