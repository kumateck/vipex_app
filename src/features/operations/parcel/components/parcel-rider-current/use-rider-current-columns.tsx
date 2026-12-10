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
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import type { RiderDoorstepRecord } from '../../api/parcel.api';
import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';

type Input = {
  isReturning: boolean;
  pendingParcelIds: Set<string>;
  onOpenDeliveryDetails: (row: RiderDoorstepRecord) => void;
  onRequestChange: (row: RiderDoorstepRecord) => void;
  onReturn: (row: RiderDoorstepRecord) => Promise<void>;
};

/** Booking | Customer (receiver only) | Parcel | Delivery (Address, Fee) | Change | Action. */
export function useRiderCurrentColumns({
  isReturning,
  pendingParcelIds,
  onOpenDeliveryDetails,
  onRequestChange,
  onReturn,
}: Input) {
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
        id: 'delivery',
        header: 'Delivery',
        accessorFn: (row) => row.dropoffAddress ?? '',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Address', value: row.original.dropoffAddress },
              {
                label: 'Fee',
                value: `GHS ${(row.original.deliveryFeePsw / 100).toFixed(2)}`,
                strong: true,
              },
            ]}
          />
        ),
      },
      {
        id: 'changeRequest',
        header: 'Change',
        accessorFn: (row) => (pendingParcelIds.has(row.parcelId) ? 'Pending review' : '-'),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Delivery actions"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                disabled={isReturning}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.parcelId} />
              <DropdownMenuItem
                disabled={pendingParcelIds.has(row.original.parcelId)}
                onClick={() => onOpenDeliveryDetails(row.original)}
              >
                {pendingParcelIds.has(row.original.parcelId)
                  ? 'Awaiting change review'
                  : 'Delivery Details'}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={pendingParcelIds.has(row.original.parcelId)}
                onClick={() => onRequestChange(row.original)}
              >
                Request Address/Fee Change
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void onReturn(row.original)}>
                Return
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [isReturning, onOpenDeliveryDetails, onRequestChange, onReturn, pendingParcelIds],
  );
}
