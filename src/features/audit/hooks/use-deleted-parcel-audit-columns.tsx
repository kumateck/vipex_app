import { useMemo } from 'react';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { paymentDeleteStatus, type DeletedParcelAuditRow } from '../utils/deleted-parcel-audit';

function deletedAt(value: string) {
  return Number.isNaN(new Date(value).getTime()) ? '-' : formatDateTime(value);
}

/** Deleted parcels: Parcel (Booking, Tracking), Deletion (Reason, Payments), Deleted at. */
export function useDeletedParcelAuditColumns() {
  return useMemo<VxColumnDef<DeletedParcelAuditRow>[]>(
    () => [
      {
        accessorKey: 'bookingCode',
        header: 'Parcel',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Tracking', value: row.original.trackingCode },
            ]}
          />
        ),
      },
      {
        accessorKey: 'reason',
        header: 'Deletion',
        cell: ({ row }) => (
          <StackedCell
            className="max-w-96"
            lines={[
              { label: 'Reason', value: row.original.reason || '-', strong: true },
              { label: 'Payments', value: paymentDeleteStatus(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'createdAtLabel',
        header: 'Deleted At',
        accessorFn: (row) => deletedAt(row.createdAt),
      },
    ],
    [],
  );
}
