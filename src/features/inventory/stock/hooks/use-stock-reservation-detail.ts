import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  useGetStockRequestQuery,
  useGetStockReservationQuery,
  useListStockLotsQuery,
} from '@/features/inventory/api';
import { useAuthStore } from '@/stores/auth-store';
import { useInventoryNameLookups } from './use-inventory-name-lookups';

/** Reservation with readable request, line, product and lot names. */
export function useStockReservationDetail() {
  const { id = '' } = useParams();
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const query = useGetStockReservationQuery(id, { skip: !id });
  const data = query.data;
  const { data: request } = useGetStockRequestQuery(data?.requestId ?? '', {
    skip: !data?.requestId,
  });
  const names = useInventoryNameLookups();
  const { data: lotsData } = useListStockLotsQuery(
    {
      page: 1,
      pageSize: 200,
      filters: { companyId: companyId ?? '', productId: data?.productId ?? null },
    },
    { skip: !companyId || !data?.productId },
  );

  const lotBatch = useMemo(() => {
    const byId = new Map((lotsData?.data ?? []).map((lot) => [lot.id, lot.batchNumber] as const));
    return (lotId?: string | null) => (lotId ? (byId.get(lotId) ?? lotId) : 'N/A');
  }, [lotsData?.data]);

  const requestLabel = useMemo(() => {
    if (!data) return null;
    const requester = names.locationName(data.requesterLocationId);
    const destination = request?.requestedToLocationId
      ? names.locationName(request.requestedToLocationId)
      : null;
    // Unknown ids fall back to the request id, as before.
    const knownRequester = requester !== data.requesterLocationId ? requester : null;
    const knownDestination =
      destination && destination !== request?.requestedToLocationId ? destination : null;
    if (knownRequester && knownDestination) return `${knownRequester} -> ${knownDestination}`;
    return knownRequester;
  }, [data, names, request?.requestedToLocationId]);

  const lineLabel = useMemo(() => {
    if (!data || !request?.lines?.length) return null;
    const line = request.lines.find((item) => item.id === data.requestLineId);
    if (!line) return null;
    const note = line.notes?.trim();
    if (note) return note;
    const productName = names.productName(line.productId);
    return productName !== line.productId ? productName : null;
  }, [data, names, request?.lines]);

  return { query, data, names, lotBatch, requestLabel, lineLabel };
}
