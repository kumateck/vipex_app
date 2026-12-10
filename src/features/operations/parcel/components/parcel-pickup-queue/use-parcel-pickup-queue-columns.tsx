import { ParcelHandoverNoteAction } from '@/features/operations/parcel-handover-note';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { getPaymentBucketLabel } from './parcel-pickup-queue-utils';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import {
  ParcelContentCell,
  ParcelCustomerCell,
  ParcelRouteCell,
} from '../parcel-party-route-cells';

type UseParcelPickupQueueColumnsOptions = {
  onViewQueue: (parcel: ParcelSearchRow) => void;
};

/** Columns: Booking, Customer, Parcel, Route, Pickup (Queue, Payment), Action. */
export function useParcelPickupQueueColumns({ onViewQueue }: UseParcelPickupQueueColumnsOptions) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="space-y-1">
            <span>{row.original.bookingCode}</span>
            <ParcelHandoverNoteAction
              parcelId={row.original.id}
              hasHandoverNote={row.original.hasHandoverNote}
              handoverNoteCritical={row.original.handoverNoteCritical}
            />
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSecondReceiver />,
      },
      {
        id: 'parcel',
        header: 'Parcel',
        accessorFn: (row) => `${row.parcelDetails ?? ''} ${row.parcelContent ?? ''}`,
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'route',
        header: 'Route',
        cell: ({ row }) => <ParcelRouteCell parcel={row.original} />,
      },
      {
        id: 'queue',
        header: 'Pickup',
        accessorFn: (row) => row.pickupQueueCode ?? 'Not queued',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Queue',
                value: row.original.pickupQueueCode ?? 'Not queued',
                strong: true,
              },
              { label: 'Payment', value: getPaymentBucketLabel(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="outline" aria-label="Parcel actions" className="h-8 w-8">
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              <DropdownMenuItem onClick={() => onViewQueue(row.original)}>
                {row.original.pickupQueueCode ? 'View Queue' : 'Create Queue'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onViewQueue],
  );
}
