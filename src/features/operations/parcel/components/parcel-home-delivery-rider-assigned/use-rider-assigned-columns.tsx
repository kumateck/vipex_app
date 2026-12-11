import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { Button } from '@/components/ui/button';
import type { RiderDoorstepRecord } from '../../api/parcel.api';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';

const formatCurrency = (amountPsw: number | null | undefined) =>
  `GHS ${((amountPsw ?? 0) / 100).toFixed(2)}`;
const toBePaid = (row: RiderDoorstepRecord) =>
  formatCurrency(row.outstandingPrincipalPsw ?? row.plannedToBePaidPsw);

/** Columns: Booking, Customer, Parcel, Delivery (status, address), Amounts (to be paid, fee), Action. */
export function useRiderAssignedColumns(
  onPrint: (parcelId: string) => Promise<void>,
  isPrinting: boolean,
) {
  return useMemo<VxColumnDef<RiderDoorstepRecord>[]>(
    () => [
      { accessorKey: 'bookingCode', header: 'Booking' },
      {
        id: 'receiver',
        header: 'Customer',
        accessorFn: (row) => row.receiverName ?? '',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSender={false} />,
      },
      {
        accessorKey: 'parcelDetails',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'status',
        header: 'Delivery',
        accessorFn: (row) => row.deliveryStatus,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Status', value: row.original.deliveryStatus, strong: true },
              { label: 'Address', value: row.original.dropoffAddress },
            ]}
          />
        ),
      },
      {
        id: 'toBePaid',
        header: 'Amounts',
        accessorFn: toBePaid,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'To be paid', value: toBePaid(row.original), strong: true },
              { label: 'Delivery fee', value: formatCurrency(row.original.deliveryFeePsw) },
            ]}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <RowActionsCell
            label="Parcel actions"
            primary={
              <Button
                size="sm"
                variant="outline"
                disabled={isPrinting}
                onClick={() => void onPrint(row.original.parcelId)}
              >
                Print
              </Button>
            }
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.parcelId} />
          </RowActionsCell>
        ),
      },
    ],
    [isPrinting, onPrint],
  );
}
