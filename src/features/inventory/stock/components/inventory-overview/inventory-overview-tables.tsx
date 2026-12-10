import { Link } from 'react-router-dom';
import { ClientDataTable, StackedCell, type VxColumnDef } from '@/shared/datatable';
import { formatBaseQuantityWithBestUnits } from '@/shared/inventory/quantity-display';
import { stockMaintenanceIssueTypeLabelByValue } from '../../constants/stock-options';
import type { useGetInventoryDashboardSummaryQuery } from '@/features/inventory/api';

type Summary = NonNullable<ReturnType<typeof useGetInventoryDashboardSummaryQuery>['data']>;
type LowStockRow = Summary['lowStockItems'][number];
type MaintenanceRow = Summary['openMaintenanceItems'][number];

const qty = (value: string) => formatBaseQuantityWithBestUnits(value, undefined);
// Same calculations as before.
const reorderGap = (row: LowStockRow) =>
  Math.max(0, Number(row.minStockLevel) - Number(row.quantity));
const openQty = (row: MaintenanceRow) =>
  Math.max(0, Number(row.quantity) - Number(row.quantityReturned) - Number(row.quantityDisposed));

const LOW_STOCK_COLUMNS: VxColumnDef<LowStockRow>[] = [
  {
    // Product group: sorts by name, as the old Product column did.
    accessorKey: 'productName',
    header: 'Product',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Name', value: row.original.productName, strong: true },
          { label: 'SKU', value: row.original.productSku },
        ]}
      />
    ),
  },
  {
    // Quantity group: sorts by the current quantity; the reorder gap stays its own column.
    id: 'current',
    accessorFn: (row) => Number(row.quantity),
    header: 'Quantity',
    cell: ({ row }) => (
      <StackedCell
        className="min-w-32"
        lines={[
          { label: 'Current', value: qty(row.original.quantity), strong: true },
          { label: 'Min level', value: qty(row.original.minStockLevel) },
        ]}
      />
    ),
  },
  {
    id: 'gap',
    accessorFn: reorderGap,
    header: 'Reorder gap',
    cell: ({ row }) => qty(String(reorderGap(row.original))),
  },
];

const MAINTENANCE_COLUMNS: VxColumnDef<MaintenanceRow>[] = [
  {
    // Item group: sorts by product, as the old Product column did.
    accessorKey: 'productName',
    header: 'Item',
    cell: ({ row }) => (
      <StackedCell
        lines={[
          { label: 'Product', value: row.original.productName, strong: true },
          { label: 'Location', value: row.original.locationName },
        ]}
      />
    ),
  },
  {
    id: 'issue',
    header: 'Issue',
    cell: ({ row }) =>
      stockMaintenanceIssueTypeLabelByValue.get(row.original.issueType) ?? row.original.issueType,
  },
  { id: 'openQty', accessorFn: openQty, header: 'Open qty' },
  {
    id: 'record',
    header: 'Record',
    enableSorting: false,
    cell: ({ row }) => (
      <Link className="underline" to={`/inventory/stock-maintenance/view/${row.original.id}`}>
        View
      </Link>
    ),
  },
];

interface TablesProps {
  data: Summary | undefined;
  loading: boolean;
}

export function LowStockTable({ data, loading }: TablesProps) {
  return (
    <section aria-labelledby="inventory-low-stock" className="space-y-2">
      <h2 id="inventory-low-stock" className="text-sm font-semibold">
        Low stock signals
      </h2>
      <ClientDataTable
        label="Low stock signals"
        tableId="inventory-dashboard-low-stock"
        columns={LOW_STOCK_COLUMNS}
        getRowId={(row) => row.productId}
        rows={data?.lowStockItems}
        loading={loading}
        initialPageSize={10}
        emptyTitle="No low stock products in the selected scope"
      />
    </section>
  );
}

export function OpenMaintenanceTable({ data, loading }: TablesProps) {
  return (
    <section aria-labelledby="inventory-open-maintenance" className="space-y-2">
      <h2 id="inventory-open-maintenance" className="text-sm font-semibold">
        Open maintenance / missing
      </h2>
      <ClientDataTable
        label="Open maintenance or missing"
        tableId="inventory-dashboard-maintenance"
        columns={MAINTENANCE_COLUMNS}
        getRowId={(row) => row.id}
        rows={data?.openMaintenanceItems}
        loading={loading}
        initialPageSize={10}
        emptyTitle="No open maintenance or missing records"
      />
    </section>
  );
}
