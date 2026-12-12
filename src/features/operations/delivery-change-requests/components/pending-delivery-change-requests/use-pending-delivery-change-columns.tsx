import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import type { DeliveryChangeRequest } from '../../types';
import { formatDeliveryChangeMoney } from '../../utils';

/** Columns: Booking, Rider, Request (Address, Fee, Reason), Action. */
export function usePendingDeliveryChangeColumns(
  onReview: (request: DeliveryChangeRequest) => void,
) {
  return useMemo<VxColumnDef<DeliveryChangeRequest>[]>(
    () => [
      { accessorKey: 'bookingCode', header: 'Booking' },
      { id: 'rider', header: 'Rider', cell: ({ row }) => row.original.riderName ?? '-' },
      {
        id: 'request',
        header: 'Request',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Address', value: row.original.requestedDropoffAddress, strong: true },
              { label: 'Fee', value: formatDeliveryChangeMoney(row.original.requestedChargePsw) },
              { label: 'Reason', value: row.original.reason },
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
            label="Change request actions"
            primary={
              <Button size="sm" onClick={() => onReview(row.original)}>
                Review
              </Button>
            }
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.parcelId} />
          </RowActionsCell>
        ),
      },
    ],
    [onReview],
  );
}
