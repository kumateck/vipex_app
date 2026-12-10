import { useMemo } from 'react';
import { ParcelStatus } from '@/db/schemas/enums';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { ParcelCustomerCell } from '../../../components/parcel-party-route-cells';
import { ReturnedRiderParcelsActionsCell } from './returned-rider-parcels-actions-cell';

const formatGhs = (amountPsw?: number | null) => `GHS ${((amountPsw ?? 0) / 100).toFixed(2)}`;

interface Options {
  riderUserId: string;
  rowsLocked: boolean;
  onReprocess: (row: ParcelSearchRow, action: 'pickup' | 'redispatch') => void;
}

/**
 * Columns: Parcel (Booking, Details, Content), Customer (Receiver, Telephone), Delivery (Address,
 * Previous rider), Amounts (Delivery fee, To be paid), Status, Action. Not sortable, as before.
 */
export function useReturnedRiderColumns({ riderUserId, rowsLocked, onReprocess }: Options) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'parcel',
        header: 'Parcel',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Booking', value: row.original.bookingCode, strong: true },
              { label: 'Details', value: row.original.parcelDetails },
              { label: 'Content', value: row.original.parcelContent },
            ]}
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSender={false} />,
      },
      {
        id: 'delivery',
        header: 'Delivery',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Address', value: row.original.dropoffAddress },
              { label: 'Previous rider', value: row.original.riderName, strong: true },
            ]}
          />
        ),
      },
      {
        id: 'amounts',
        header: 'Amounts',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Delivery fee', value: formatGhs(row.original.deliveryFeePsw) },
              { label: 'To be paid', value: formatGhs(row.original.plannedToBePaidPsw) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => ParcelStatus[row.original.status] ?? String(row.original.status),
      },
      {
        id: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <ReturnedRiderParcelsActionsCell
            row={row.original}
            riderUserId={riderUserId}
            isBusy={rowsLocked}
            onReprocess={onReprocess}
          />
        ),
      },
    ],
    [riderUserId, rowsLocked, onReprocess],
  );
}
