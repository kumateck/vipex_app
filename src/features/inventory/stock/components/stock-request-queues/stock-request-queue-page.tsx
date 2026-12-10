import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StockRequestStatus } from '@/db/schemas/enums';
import {
  ClientDataTable,
  StackedCell,
  tableDateTime,
  useClientSearch,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge, type StatusTone } from '@/shared/layout';
import { stockRequestStatusLabelByValue } from '../../constants/stock-options';
import {
  useStockRequestQueue,
  type QueueMode,
  type QueueRow,
} from '../../hooks/use-stock-request-queue';

const TONE: Partial<Record<number, StatusTone>> = {
  [StockRequestStatus.SUBMITTED]: 'info',
  [StockRequestStatus.APPROVED]: 'info',
  [StockRequestStatus.PARTIALLY_FULFILLED]: 'warning',
  [StockRequestStatus.FULFILLED]: 'success',
};

const COPY: Record<
  QueueMode,
  { title: string; description: string; action: string; path: string }
> = {
  issue: {
    title: 'Issue stock requests',
    description: 'Submitted requests routed to your location for dispatch.',
    action: 'Issue request',
    path: '/inventory/stock-requests/issue',
  },
  acknowledge: {
    title: 'Acknowledge issued requests',
    description:
      'Requests initiated by your location that were dispatched and need receipt confirmation.',
    action: 'Acknowledge issue',
    path: '/inventory/stock-requests/receive',
  },
};

const getRowId = (row: QueueRow) => row.request.id;

/** Issue or acknowledge queue (ERP list template). Same queue rules and links as before. */
export function StockRequestQueuePage({ mode }: { mode: QueueMode }) {
  const queue = useStockRequestQueue(mode);
  const navigate = useNavigate();
  const copy = COPY[mode];
  const { locationName } = queue;
  const toText = useMemo(
    () => (row: QueueRow) =>
      [
        locationName.get(row.request.requesterLocationId) ?? row.request.requesterLocationId,
        row.request.requestedToLocationId
          ? (locationName.get(row.request.requestedToLocationId) ??
            row.request.requestedToLocationId)
          : '',
        stockRequestStatusLabelByValue.get(row.request.status) ?? '',
      ].join(' '),
    [locationName],
  );
  const search = useClientSearch(queue.rows, toText);

  const columns = useMemo<VxColumnDef<QueueRow>[]>(
    () => [
      {
        id: 'movement',
        header: 'Movement',
        enableHiding: false,
        cell: ({ row }) => {
          const { requesterLocationId, requestedToLocationId } = row.original.request;
          return (
            <StackedCell
              lines={[
                {
                  label: 'Requester',
                  value: locationName.get(requesterLocationId) ?? requesterLocationId,
                  strong: true,
                },
                {
                  label: 'Requested to',
                  value: requestedToLocationId
                    ? (locationName.get(requestedToLocationId) ?? requestedToLocationId)
                    : null,
                },
              ]}
            />
          );
        },
      },
      { id: 'lines', accessorFn: (row) => row.lineCount, header: 'Lines' },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.request.status;
          return (
            <StatusBadge tone={TONE[status] ?? 'neutral'}>
              {stockRequestStatusLabelByValue.get(status) ?? String(status)}
            </StatusBadge>
          );
        },
      },
      {
        id: 'created',
        accessorFn: (row) => row.request.createdAt ?? '',
        header: 'Created',
        cell: ({ row }) => (
          <span className="tabular-nums">{tableDateTime(row.original.request.createdAt)}</span>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Button asChild size="sm" variant="outline">
            <Link to={`${copy.path}/${row.original.request.id}`}>{copy.action}</Link>
          </Button>
        ),
      },
    ],
    [copy, locationName],
  );

  return (
    <ListPage title={copy.title} description={copy.description}>
      <ClientDataTable
        label={copy.title}
        tableId={`inventory-stock-request-${mode}-queue`}
        columns={columns}
        getRowId={getRowId}
        rows={search.rows}
        loading={queue.loading}
        refreshing={queue.refreshing}
        error={queue.error ? 'The queue could not be loaded.' : null}
        onRetry={queue.retry}
        onRowOpen={(row) => navigate(`${copy.path}/${row.request.id}`)}
        emptyTitle={
          search.searching ? 'No requests match this search' : 'No requests in this queue'
        }
        toolbar={
          <FilterBar
            search={{
              value: search.search,
              onChange: search.setSearch,
              placeholder: 'Search location or status',
            }}
            active={search.searching}
            onReset={() => search.setSearch('')}
          />
        }
      />
    </ListPage>
  );
}
