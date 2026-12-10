import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
import { Checkbox } from '@/components/ui/checkbox';
import type { ProcessedParcel } from '../../api/parcel.api';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../parcel-party-route-cells';
import { ParcelReprintActions } from './parcel-reprint-actions';
import { PaymentStatusBookingCell } from './payment-status-booking-cell';
import { formatProcessedDate } from './processed-consignment-utils';
import type { useConsignmentSelection } from './use-consignment-selection';

type Input = {
  rows: readonly ProcessedParcel[];
  rowNumberOffset: number;
  selection: ReturnType<typeof useConsignmentSelection>;
  branchNameById: Map<string, string>;
  onEdit: (parcel: ProcessedParcel) => void;
  onReprint: (parcel: ProcessedParcel, selection: 'sticker' | 'invoice', copies?: number) => void;
};

/** Select | No. | Booking | Parcel | Customer | Route | Processed At | Action. */
export function useProcessedConsignmentColumns({
  rows,
  rowNumberOffset,
  selection,
  branchNameById,
  onEdit,
  onReprint,
}: Input) {
  const {
    selectedIds,
    lockedDestinationId,
    allEligibleSelected,
    someEligibleSelected,
    toggleRow,
    toggleAllEligible,
  } = selection;
  return useMemo<VxColumnDef<ProcessedParcel>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allEligibleSelected ? true : someEligibleSelected ? 'indeterminate' : false}
            onCheckedChange={(checked) => toggleAllEligible(Boolean(checked))}
            aria-label="Select eligible rows"
            disabled={rows.length === 0}
          />
        ),
        enableSorting: false,
        cell: ({ row }) => {
          const parcel = row.original;
          const isChecked = selectedIds.has(parcel.id);
          const isDifferentDestination =
            lockedDestinationId !== null && lockedDestinationId !== parcel.destinationId;
          return (
            <Checkbox
              checked={isChecked}
              onCheckedChange={(checked) => toggleRow(parcel, Boolean(checked))}
              aria-label={`Select parcel ${parcel.bookingCode}`}
              disabled={!isChecked && isDifferentDestination}
            />
          );
        },
      },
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
    [
      allEligibleSelected,
      someEligibleSelected,
      rows,
      selectedIds,
      lockedDestinationId,
      branchNameById,
      onEdit,
      onReprint,
      rowNumberOffset,
      toggleRow,
      toggleAllEligible,
    ],
  );
}
