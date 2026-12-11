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
import { FilterBar, ListPage } from '@/shared/layout';
import { useListProcurementGoodsReceiptsQuery } from '../../api/procurement.api';

type GoodsReceiptRow = NonNullable<
  ReturnType<typeof useListProcurementGoodsReceiptsQuery>['data']
>['data'][number];

const getRowId = (row: GoodsReceiptRow) => row.id;

const COLUMNS: VxColumnDef<GoodsReceiptRow>[] = [
  { accessorKey: 'receiptNo', header: 'Receipt no.' },
  { id: 'purchaseOrder', accessorFn: (row) => row.poNo ?? '—', header: 'Purchase order' },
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
          { label: 'Received by', value: row.original.receivedBy },
        ]}
      />
    ),
  },
];

/**
 * Goods receipts (ERP list template). Server paging as before. Search (receipt number, note, PO number, supplier name) waits 300 ms after typing; there is no status filter yet.
 */
export function ProcurementGoodsReceiptsListPage() {
  const table = useServerTable();
  const result = useListProcurementGoodsReceiptsQuery(table.request);

  return (
    <ListPage
      title="Goods receipts"
      description="Deliveries received against purchase orders."
      actions={
        <Button asChild>
          <Link to="/procurement/goods-receipts/new">Create goods receipt</Link>
        </Button>
      }
    >
      <ServerDataTable
        label="Goods receipts"
        tableId="procurement-goods-receipts"
        columns={COLUMNS}
        getRowId={getRowId}
        columnToggle
        emptyTitle="No goods receipts yet"
        toolbar={
          <FilterBar
            search={{
              value: table.search,
              onChange: table.setSearch,
              placeholder: 'Search receipt, PO or supplier',
            }}
            active={table.search.trim() !== ''}
            onReset={() => table.setSearch('')}
          />
        }
        {...serverListProps(table, result, 'Goods receipts could not be loaded.')}
      />
    </ListPage>
  );
}
