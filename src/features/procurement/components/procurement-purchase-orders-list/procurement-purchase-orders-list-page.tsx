import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  ServerDataTable,
  serverListProps,
  StackedCell,
  tableDateTime,
  useServerTable,
  type VxColumnDef,
} from '@/shared/datatable';
import {
  ALL,
  FilterBar,
  FilterSelect,
  ListPage,
  StatusBadge,
  statusOptions,
} from '@/shared/layout';
import { useListProcurementPurchaseOrdersQuery } from '../../api/procurement.api';
import { PURCHASE_ORDER_STATUS, statusOf } from '../../utils/procurement-status-labels';

type PurchaseOrderRow = NonNullable<
  ReturnType<typeof useListProcurementPurchaseOrdersQuery>['data']
>['data'][number];

const getRowId = (row: PurchaseOrderRow) => row.id;

const COLUMNS: VxColumnDef<PurchaseOrderRow>[] = [
  { accessorKey: 'poNo', header: 'PO no.' },
  { id: 'supplier', accessorFn: (row) => row.supplierName ?? '—', header: 'Supplier' },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = statusOf(PURCHASE_ORDER_STATUS, row.original.status);
      return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
    },
  },
  {
    // Recorded group (at, by).
    id: 'createdAt',
    header: 'Recorded',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-36"
        lines={[
          {
            label: 'At',
            value: <span className="tabular-nums">{tableDateTime(row.original.createdAt)}</span>,
            strong: true,
          },
          { label: 'By', value: row.original.createdBy },
        ]}
      />
    ),
  },
];

/** Purchase orders (ERP list template). Server paging as before, plus the server status filter. */
export function ProcurementPurchaseOrdersListPage() {
  const [status, setStatus] = useState(ALL);
  const filters = useMemo(
    () => (status === ALL ? undefined : { status: Number(status) }),
    [status],
  );
  const table = useServerTable({ filters });
  const result = useListProcurementPurchaseOrdersQuery(table.request);

  return (
    <ListPage
      title="Purchase orders"
      description="Orders raised with suppliers and how much of each has been received."
      actions={
        <Button asChild>
          <Link to="/procurement/purchase-orders/new">Create purchase order</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Purchase orders"
        tableId="procurement-purchase-orders"
        columns={COLUMNS}
        getRowId={getRowId}
        columnToggle
        emptyTitle={
          status === ALL ? 'No purchase orders yet' : 'No purchase orders with this status'
        }
        toolbar={
          <FilterBar active={status !== ALL} onReset={() => setStatus(ALL)}>
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={status}
              onChange={setStatus}
              options={statusOptions(PURCHASE_ORDER_STATUS)}
            />
          </FilterBar>
        }
        {...serverListProps(table, result, 'Purchase orders could not be loaded.')}
      />
    </ListPage>
  );
}
