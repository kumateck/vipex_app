import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { ViewParcelDetailsButton } from '@/features/operations/parcel-details';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { parcelStatusLabel } from '@/shared/shipments/parcel-status-labels';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { formatReceivedAt } from '../parcel-status/utils';

export function daysWaitingLabel(row: Pick<ParcelSearchRow, 'ageingDays'>) {
  return row.ageingDays != null ? `${row.ageingDays} days` : '-';
}

/** Booking | Customer | Parcel | Received (date, days waiting) | Current status | Action. */
export function useReceivedNotDeliveredColumns() {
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
        id: 'parcel',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'received',
        header: 'Received',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'On', value: formatReceivedAt(row.original.receivedAt) },
              { label: 'Waiting', value: daysWaitingLabel(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'status',
        header: 'Current status',
        cell: ({ row }) => (
          <Badge variant="outline">{parcelStatusLabel(row.original.status)}</Badge>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => <ViewParcelDetailsButton parcelId={row.original.id} />,
      },
    ],
    [],
  );
}
