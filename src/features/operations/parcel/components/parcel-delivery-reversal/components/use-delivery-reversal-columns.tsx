import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ParcelStatus } from '@/db/schemas/enums';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../../api/parcel.api';
import { ParcelCustomerCell } from '../../parcel-party-route-cells';

/**
 * Columns: Booking (Booking, Tracking), Customer (Receiver, Sender), Delivery (Status, Confirmed),
 * Action. The candidates endpoint does not sort.
 */
export function useDeliveryReversalColumns(onReverse: (id: string) => void) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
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
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        id: 'delivery',
        header: 'Delivery',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Status',
                strong: true,
                value:
                  row.original.status === ParcelStatus.DELIVERED_BY_OFFICE
                    ? 'Delivered by Office'
                    : 'Delivered at Home',
              },
              {
                label: 'Confirmed',
                value: row.original.confirmedAt
                  ? formatDateTime(new Date(row.original.confirmedAt))
                  : null,
              },
            ]}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <RowActionsCell
            label="Parcel actions"
            primary={
              <Button variant="outline" size="sm" onClick={() => onReverse(row.original.id)}>
                Reverse
              </Button>
            }
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.id} />
          </RowActionsCell>
        ),
      },
    ],
    [onReverse],
  );
}
