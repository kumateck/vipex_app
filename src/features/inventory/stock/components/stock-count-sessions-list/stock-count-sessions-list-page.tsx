import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useListStockCountSessionsQuery } from '@/features/inventory/api';
import {
  ServerDataTable,
  serverListProps,
  tableDateTime,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import { FilterBar, ListPage, StatusBadge } from '@/shared/layout';
import { useAuthStore } from '@/stores/auth-store';
import { STOCK_COUNT_SESSION_STATUS, statusOrUnknown } from '../../utils/inventory-status-labels';

type SessionRow = NonNullable<
  ReturnType<typeof useListStockCountSessionsQuery>['data']
>['data'][number];

const getRowId = (row: SessionRow) => row.id;
const viewUrl = (id: string) => `/inventory/stock-count-sessions/view/${id}`;

const COLUMNS: VxColumnDef<SessionRow>[] = [
  {
    id: 'sessionNo',
    header: 'Session no.',
    cell: ({ row }) => (
      <Link className="underline" to={viewUrl(row.original.id)}>
        {row.original.sessionNo}
      </Link>
    ),
  },
  { id: 'location', accessorFn: (row) => row.locationName ?? '—', header: 'Location' },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOrUnknown(STOCK_COUNT_SESSION_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
  {
    id: 'createdAt',
    header: 'Created',
    cell: ({ row }) => (
      <span className="tabular-nums">{tableDateTime(row.original.createdAt)}</span>
    ),
  },
];

/**
 * Stock count sessions (ERP list template). Server paging as before. Search (session number, notes, location name) waits 300 ms after typing.
 */
export function StockCountSessionsListPage() {
  const companyId = useAuthStore((state) => state.user?.company?.id ?? null);
  const navigate = useNavigate();
  const filters = useMemo(() => ({ companyId: companyId ?? '' }), [companyId]);
  const table = useServerTable({ filters });
  const result = useListStockCountSessionsQuery(table.request, { skip: !companyId });

  return (
    <ListPage
      title="Stock count sessions"
      description="Physical counts of stock at a location, from draft to approval."
      actions={
        <Button asChild>
          <Link to="/inventory/stock-count-sessions/new">Create session</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Stock count sessions"
        tableId="inventory-stock-count-sessions"
        columns={COLUMNS}
        getRowId={getRowId}
        onRowOpen={(row) => navigate(viewUrl(row.id))}
        emptyTitle="No stock count sessions"
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search session no., location or notes',
            }}
            active={table.search.trim() !== ''}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Count sessions could not be loaded.')}
      />
    </ListPage>
  );
}
