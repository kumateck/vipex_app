import { formatDateTime as formatDateTimeShared } from '@/lib/dates';
import type { VxColumnDef } from '@/shared/datatable';
import type { StockLotMovement } from '@/features/inventory/stock/types/inventory-stock.types';

export const LOT_MOVEMENT_COLUMNS: VxColumnDef<StockLotMovement>[] = [
  {
    id: 'createdAt',
    accessorKey: 'createdAt',
    header: 'Date',
    enableHiding: false,
    cell: ({ row }) =>
      row.original.createdAt ? formatDateTimeShared(row.original.createdAt) : 'N/A',
  },
  { id: 'movementType', accessorKey: 'movementType', header: 'Type' },
  { id: 'quantity', accessorKey: 'quantity', header: 'Quantity' },
  {
    id: 'reference',
    header: 'Reference',
    cell: ({ row }) => row.original.referenceId ?? row.original.referenceType ?? '-',
  },
];
