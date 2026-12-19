import { ClientDataTable, TwoLineCell, type VxColumnDef } from '@/shared/datatable';
import { StatusBadge } from '@/shared/layout';
import type { SaleRow } from '../../types';

const columns: VxColumnDef<SaleRow>[] = [
  { accessorKey: 'time', header: 'Time' },
  {
    accessorKey: 'bookingCode',
    header: 'Booking / Tracking',
    cell: ({ row }) => (
      <TwoLineCell primary={row.original.bookingCode} secondary={row.original.trackingCode} />
    ),
  },
  { accessorKey: 'reference', header: 'Receipt / ID' },
  { accessorKey: 'route', header: 'Route' },
  {
    accessorKey: 'charge',
    header: 'Charge',
    cell: ({ row }) => (
      <TwoLineCell primary={row.original.charge} secondary={row.original.module} />
    ),
  },
  { accessorKey: 'paidBy', header: 'Paid by' },
  { accessorKey: 'methodLabel', header: 'Method' },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <StatusBadge
        tone={
          row.original.voidedAt ? 'danger' : row.original.kind === 'credit' ? 'info' : 'success'
        }
      >
        {row.original.status}
      </StatusBadge>
    ),
  },
  {
    accessorKey: 'grossAmountPsw',
    header: 'Amount',
    cell: ({ row }) => (
      <span
        className={
          row.original.voidedAt
            ? 'text-muted-foreground line-through'
            : 'font-semibold tabular-nums'
        }
      >
        {row.original.amount}
      </span>
    ),
  },
];

const getRowId = (row: SaleRow) => row.kind + row.id;

export function Transactions({ rows, fetching }: { rows?: SaleRow[]; fetching: boolean }) {
  return (
    <ClientDataTable
      label="Daily transactions"
      tableId="my-daily-sales"
      columns={columns}
      getRowId={getRowId}
      rows={rows}
      loading={fetching && !rows}
      refreshing={fetching && Boolean(rows)}
      emptyTitle="No sales recorded for this date."
      columnToggle
    />
  );
}
