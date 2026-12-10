import { useMemo } from 'react';
import { ParcelStatus } from '@/db/schemas/enums';
import { useServerTable, type SortingState } from '@/shared/datatable';
import { useSearchParcelsQuery } from '../../api/parcel.api';
import { getQueueFilterBySearch, type WaitingPickupQuery } from './waiting-pickup-types';

/**
 * Payment filter, matching how the screen has behaved on `main` (owner decision 2026-11-12):
 * - the list without a search shows sender-paid parcels (`senderPaid: true`: nothing planned for
 *   the receiver to pay on the charge);
 * - a search finds parcels with nothing left to collect at the cashier
 *   (`cashierCollectionRequired: false`: no outstanding charge or storage, no pending handover).
 * See docs/PARCEL_OPERATIONS.md.
 */
export function waitingPickupPaymentFilter(search: string) {
  return search.trim()
    ? ({ cashierCollectionRequired: false } as const)
    : ({ senderPaid: true } as const);
}

const QUEUE_SORT = [{ field: 'pickupQueueNumber', direction: 'asc' as const }];

/** The list request: queue mode without a search sorts by queue number and shows queued parcels. */
export function buildWaitingPickupRequest(args: {
  companyId: string | null;
  branchId: string | null;
  isPickupQueueEnabled: boolean;
  page: number;
  pageSize: number;
  search: string;
  sorting: SortingState;
}): WaitingPickupQuery {
  const search = args.search.trim();
  const queueOrder = args.isPickupQueueEnabled && !search;
  return {
    page: args.page,
    pageSize: args.pageSize,
    search: search || undefined,
    sort: queueOrder
      ? QUEUE_SORT
      : args.sorting.map((item) => ({ field: item.id, direction: item.desc ? 'desc' : 'asc' })),
    filters: {
      companyId: args.companyId,
      destinationId: args.branchId,
      status: ParcelStatus.AWAITING_PICKUP,
      ...waitingPickupPaymentFilter(search),
      hasPickupQueue: getQueueFilterBySearch(args.isPickupQueueEnabled, search),
    },
  };
}

/** Paged, searchable waiting-pickup list. Without a pickup queue, nothing loads until a search is submitted. */
export function useWaitingPickupList(context: {
  companyId: string | null;
  branchId: string | null;
  isPickupQueueEnabled: boolean;
}) {
  const { companyId, branchId, isPickupQueueEnabled } = context;
  // Parcel search runs on the heavy-read pool (20 s cap), so it is sent on Enter / Search only,
  // as on development, never on every pause in typing.
  const table = useServerTable({
    resetKey: `${companyId}|${branchId}|${isPickupQueueEnabled}`,
    searchMode: 'submit',
  });
  // Requests use the submitted search; the input shows `table.search`.
  const debounced = table.request.search ?? '';
  const request = useMemo(
    () =>
      buildWaitingPickupRequest({
        companyId,
        branchId,
        isPickupQueueEnabled,
        page: table.page,
        pageSize: table.pageSize,
        search: debounced,
        sorting: table.sorting,
      }),
    [
      branchId,
      companyId,
      debounced,
      isPickupQueueEnabled,
      table.page,
      table.pageSize,
      table.sorting,
    ],
  );
  const awaitingSearch = !isPickupQueueEnabled && !debounced.trim();
  const listQuery = useSearchParcelsQuery(request, {
    skip: !companyId || !branchId || awaitingSearch,
  });
  return {
    table,
    request,
    listQuery,
    awaitingSearch,
    queueOrder: isPickupQueueEnabled && !debounced.trim(),
  };
}
