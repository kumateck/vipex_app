import { Link } from 'react-router-dom';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import {
  stockMaintenanceIssueTypeLabelByValue,
  stockMaintenanceStatusLabelByValue,
} from '../constants/stock-options';
import type { StockMaintenanceRecord } from '../types/inventory-stock.types';

export function createStockMaintenanceColumns(
  productNameById?: ReadonlyMap<string, string>,
  locationNameById?: ReadonlyMap<string, string>,
): VxColumnDef<StockMaintenanceRecord>[] {
  return [
    {
      // Item group (product, location): sorts by product, as the old Product column did.
      accessorFn: (row) => productNameById?.get(row.productId) ?? row.productId,
      id: 'product',
      header: 'Item',
      enableHiding: false,
      cell: ({ row, getValue }) => (
        <StackedCell
          lines={[
            { label: 'Product', value: String(getValue()), strong: true },
            {
              label: 'Location',
              value: locationNameById?.get(row.original.locationId) ?? row.original.locationId,
            },
          ]}
        />
      ),
    },
    {
      accessorFn: (row) =>
        stockMaintenanceIssueTypeLabelByValue.get(row.issueType) ?? String(row.issueType),
      id: 'issueType',
      header: 'Issue',
    },
    {
      accessorFn: (row) => stockMaintenanceStatusLabelByValue.get(row.status) ?? String(row.status),
      id: 'status',
      header: 'Status',
    },
    {
      // Quantity group: reported, then returned and disposed once resolved.
      accessorKey: 'quantity',
      header: 'Quantity',
      cell: ({ row }) => (
        <StackedCell
          className="min-w-32"
          lines={[
            { label: 'Reported', value: row.original.quantity, strong: true },
            { label: 'Returned', value: row.original.quantityReturned },
            { label: 'Disposed', value: row.original.quantityDisposed },
          ]}
        />
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created',
      cell: ({ row }) => (row.original.createdAt ? formatDateTime(row.original.createdAt) : '-'),
    },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Link to={`/inventory/stock-maintenance/view/${row.original.id}`}>View</Link>
      ),
    },
  ];
}
