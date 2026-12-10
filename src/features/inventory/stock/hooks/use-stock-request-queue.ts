import { useMemo } from 'react';
import { BranchType, StockRequestStatus } from '@/db/schemas/enums';
import { useListStockRequestsQuery } from '@/features/inventory/api';
import { useListInventoryLocationOptionsQuery } from '@/features/inventory/locations/api/inventory-locations.api';
import { useAuthStore } from '@/stores/auth-store';
import type { StockRequest } from '../types/inventory-stock.types';

export type QueueMode = 'issue' | 'acknowledge';

function matchesQueueMode(request: StockRequest, mode: QueueMode, branchLocationIds: Set<string>) {
  const requested = Number(
    request.totalRequestedQuantity ??
      (request.lines ?? []).reduce((sum, line) => sum + Number(line.requestedQuantity ?? 0), 0),
  );
  const fulfilled = Number(
    request.totalFulfilledQuantity ??
      (request.lines ?? []).reduce((sum, line) => sum + Number(line.fulfilledQuantity ?? 0), 0),
  );
  const acknowledged = Number(
    request.totalAcknowledgedQuantity ??
      (request.lines ?? []).reduce((sum, line) => sum + Number(line.acknowledgedQuantity ?? 0), 0),
  );
  const pendingAcknowledgement = Number(
    request.totalPendingAcknowledgementQuantity ?? Math.max(0, fulfilled - acknowledged),
  );

  if (mode === 'issue') {
    const statusMatch =
      request.status === StockRequestStatus.SUBMITTED ||
      request.status === StockRequestStatus.APPROVED ||
      request.status === StockRequestStatus.PARTIALLY_FULFILLED;

    if (!statusMatch || !request.requestedToLocationId) return false;
    return branchLocationIds.has(request.requestedToLocationId);
  }

  const statusMatch =
    request.status === StockRequestStatus.PARTIALLY_FULFILLED ||
    request.status === StockRequestStatus.FULFILLED;

  if (!statusMatch) return false;
  if (!branchLocationIds.has(request.requesterLocationId)) return false;
  if (requested <= 0) return false;
  return pendingAcknowledgement > 0;
}

const sum = (
  lines: StockRequest['lines'],
  key: 'requestedQuantity' | 'fulfilledQuantity' | 'acknowledgedQuantity',
) => (lines ?? []).reduce((total, line) => total + Number(line[key] ?? 0), 0);

/** One queue row with the same totals the queue table computed before. */
export function withQueueTotals(request: StockRequest) {
  const requested = Number(
    request.totalRequestedQuantity ?? sum(request.lines, 'requestedQuantity'),
  );
  const fulfilled = Number(
    request.totalFulfilledQuantity ?? sum(request.lines, 'fulfilledQuantity'),
  );
  const acknowledged = Number(
    request.totalAcknowledgedQuantity ?? sum(request.lines, 'acknowledgedQuantity'),
  );
  return {
    request,
    requested,
    fulfilled,
    acknowledged,
    pendingIssue: Number(request.totalPendingIssueQuantity ?? Math.max(0, requested - fulfilled)),
    pendingAcknowledgement: Number(
      request.totalPendingAcknowledgementQuantity ?? Math.max(0, fulfilled - acknowledged),
    ),
    lineCount: Number(request.lineCount ?? request.lines?.length ?? 0),
  };
}

export type QueueRow = ReturnType<typeof withQueueTotals>;

/**
 * Stock requests for the issue or acknowledge queue at the user's branch (head office sees every
 * location). Same data as before: the first 100 company requests, filtered in the browser.
 */
export function useStockRequestQueue(mode: QueueMode) {
  const user = useAuthStore((state) => state.user);
  const companyId = user?.company?.id ?? null;
  const userBranchId = user?.branch?.id ?? null;
  const isHeadOffice = user?.branch?.type === BranchType.HEADOFFICE;
  const requests = useListStockRequestsQuery(
    { page: 1, pageSize: 100, filters: { companyId } },
    { skip: !companyId },
  );
  const locationsQuery = useListInventoryLocationOptionsQuery({ companyId }, { skip: !companyId });
  const locations = useMemo(() => locationsQuery.data ?? [], [locationsQuery.data]);

  const locationName = useMemo(
    () => new Map(locations.map((l) => [l.id, l.name] as const)),
    [locations],
  );
  const branchLocationIds = useMemo(() => {
    if (isHeadOffice || !userBranchId) return new Set(locations.map((l) => l.id));
    return new Set(locations.filter((l) => l.branchId === userBranchId).map((l) => l.id));
  }, [isHeadOffice, locations, userBranchId]);

  const rows = useMemo(
    () =>
      (requests.data?.data ?? [])
        .filter((request) => matchesQueueMode(request, mode, branchLocationIds))
        .map(withQueueTotals),
    [requests.data?.data, mode, branchLocationIds],
  );

  return {
    rows,
    locationName,
    loading: requests.isLoading || locationsQuery.isLoading,
    refreshing: requests.isFetching && !requests.isLoading,
    error: requests.error ?? locationsQuery.error,
    retry: () => {
      void requests.refetch();
      void locationsQuery.refetch();
    },
  };
}
