import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import {
  useAllocateStockReservationMutation,
  useIssueStockReservationMutation,
  useListStockRequestsQuery,
  useListStockReservationsQuery,
} from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useListInventoryProductOptionsQuery } from '@/features/inventory/products/api/inventory-products.api';
import { getErrorMessage } from '@/lib/TheAduseiErrorResponse';
import { useServerTable } from '@/shared/datatable';
import { useAuthStore } from '@/stores/auth-store';

/** Stock reservations with names for products, locations and requests, plus Allocate and Issue. */
export function useStockReservationsList() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const filters = useMemo(() => ({ companyId: companyId ?? '' }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListStockReservationsQuery(table.request, { skip: !companyId });
  const { data: products = [] } = useListInventoryProductOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: locations = [] } = useListInventoryLocationOptionsQuery(
    { companyId },
    { skip: !companyId },
  );
  const { data: requestsData } = useListStockRequestsQuery(
    { page: 1, pageSize: 200, filters: { companyId } },
    { skip: !companyId },
  );
  const [allocateReservation, { isLoading: allocating }] = useAllocateStockReservationMutation();
  const [issueReservation, { isLoading: issuing }] = useIssueStockReservationMutation();

  const productName = useMemo(
    () => new Map(products.map((p) => [p.id, p.name] as const)),
    [products],
  );
  const locationName = useMemo(
    () => new Map(locations.map((l) => [l.id, l.name] as const)),
    [locations],
  );
  // Same request label as before: "Requester -> Destination".
  const requestLabel = useMemo(
    () =>
      new Map(
        (requestsData?.data ?? []).map((request) => {
          const requester = locationName.get(request.requesterLocationId) ?? 'Unknown requester';
          const requestedTo = request.requestedToLocationId
            ? (locationName.get(request.requestedToLocationId) ?? 'Unknown destination')
            : null;
          return [request.id, requestedTo ? `${requester} -> ${requestedTo}` : requester] as const;
        }),
      ),
    [locationName, requestsData?.data],
  );

  const allocate = useCallback(
    async (reservationId: string) => {
      try {
        const res = await allocateReservation({ reservationId }).unwrap();
        toast.success(`Allocated ${res.allocatedQuantity} with short ${res.shortQuantity}`);
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Allocation failed');
      }
    },
    [allocateReservation],
  );
  const issue = useCallback(
    async (reservationId: string) => {
      try {
        const res = await issueReservation({ reservationId }).unwrap();
        toast.success(`Issued ${res.issuedQuantity}, remaining ${res.remainingQuantity}`);
      } catch (error) {
        toast.error(getErrorMessage(error, '') || 'Issue failed');
      }
    },
    [issueReservation],
  );

  return {
    table,
    result,
    productName,
    locationName,
    requestLabel,
    allocate,
    issue,
    busy: allocating || issuing,
  };
}
