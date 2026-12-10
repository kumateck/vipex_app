import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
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
          <div className="flex flex-wrap gap-2">
            <ViewParcelDetailsButton parcelId={row.original.parcelId} />
            <Button size="sm" onClick={() => onReview(row.original)}>
              Review
            </Button>
          </div>
        ),
      },
    ],
    [onReview],
  );
}
