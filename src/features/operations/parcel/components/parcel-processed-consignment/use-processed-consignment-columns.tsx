import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
import type { ProcessedParcel } from '../../api/parcel.api';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../parcel-party-route-cells';
import { ParcelReprintActions } from './parcel-reprint-actions';
import { PaymentStatusBookingCell } from './payment-status-booking-cell';
import { formatProcessedDate } from './processed-consignment-utils';

type Input = {
  rowNumberOffset: number;
  branchNameById: Map<string, string>;
  onEdit: (parcel: ProcessedParcel) => void;
  onReprint: (parcel: ProcessedParcel, selection: 'sticker' | 'invoice', copies?: number) => void;
};

/** No. | Booking | Parcel | Customer | Route | Processed At | Action. Rows are ticked with the table's own selection column. */
export function useProcessedConsignmentColumns({
  rowNumberOffset,
  branchNameById,
  onEdit,
  onReprint,
}: Input) {
  return useMemo<VxColumnDef<ProcessedParcel>[]>(
    () => [
      {
        id: 'rowNumber',
        header: 'No.',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground tabular-nums">
            {rowNumberOffset + row.index + 1}
          </span>
        ),
      },
      {
        accessorKey: 'bookingCode',
        header: 'Booking',
        cell: ({ row }) => <PaymentStatusBookingCell parcel={row.original} />,
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => `${row.parcelDetails ?? ''} ${row.parcelContent ?? ''}`,
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => (
          <ParcelRouteCell
            parcel={{
              ...row.original,
              destinationName:
                row.original.destinationName ?? branchNameById.get(row.original.destinationId),
            }}
          />
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'Processed At',
        cell: ({ row }) => formatProcessedDate(row.original.createdAt),
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <ParcelReprintActions
            parcel={row.original}
            onEdit={onEdit}
            onReprintReceipt={(parcel) => onReprint(parcel, 'invoice')}
            onReprintSticker={(parcel, copies) => onReprint(parcel, 'sticker', copies)}
          />
        ),
      },
    ],
    [branchNameById, onEdit, onReprint, rowNumberOffset],
  );
}
