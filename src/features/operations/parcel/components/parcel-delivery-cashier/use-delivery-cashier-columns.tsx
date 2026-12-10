import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { DeliveryFeeEditButton } from '@/features/operations/delivery-fee';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { useMemo } from 'react';
import { EllipsisVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDateTime } from '@/lib/dates';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelCustomerCell } from '../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { formatMoney } from './utils';

const deliveryFee = (row: ParcelSearchRow) =>
  formatMoney(row.outstandingDeliveryFeePsw ?? row.deliveryFeePsw ?? 0);

function toBePaid(row: ParcelSearchRow) {
  const outstandingPsw = row.outstandingPrincipalPsw ?? row.plannedToBePaidPsw;
  return outstandingPsw > 0 ? formatMoney(outstandingPsw) : '-';
}

type Options = {
  onFinalize: (parcel: ParcelSearchRow) => void;
  onReturnToPickup: (parcel: ParcelSearchRow) => void;
  isReturningToPickup: boolean;
};

/**
 * Columns: Booking (code, pickup office, storage fee), Customer (receiver, 2nd receiver),
 * Delivery (rider, address, delivered at), Amounts (delivery fee, to be paid), Action.
 * Grouped columns are not sortable: the parcel list endpoint sorts only by created date, booking
 * and tracking code.
 */
export function useDeliveryCashierColumns({
  onFinalize,
  onReturnToPickup,
  isReturningToPickup,
}: Options) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="space-y-1">
            <span className="font-medium">{row.original.bookingCode}</span>
            <ParcelPickupOffice parcel={row.original} className="text-muted-foreground text-xs" />
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
      {
        id: 'receiver',
        header: 'Customer',
        cell: ({ row }) => (
          <ParcelCustomerCell parcel={row.original} showSender={false} showSecondReceiver />
        ),
      },
      {
        id: 'assignedRider',
        // The parcel list endpoint does not sort on this field.
        enableSorting: false,
        header: 'Delivery',
        accessorFn: (row) => row.riderName ?? 'Unassigned',
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Rider', value: row.original.riderName ?? 'Unassigned', strong: true },
              { label: 'Address', value: row.original.dropoffAddress },
              {
                label: 'Delivered',
                value: row.original.confirmedAt ? formatDateTime(row.original.confirmedAt) : null,
              },
            ]}
          />
        ),
      },
      {
        id: 'deliveryFee',
        // The parcel list endpoint does not sort on this field.
        enableSorting: false,
        header: 'Amounts',
        accessorFn: deliveryFee,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Delivery fee', value: deliveryFee(row.original), strong: true },
              { label: 'To be paid', value: toBePaid(row.original) },
            ]}
          />
        ),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-8 w-8"
                  aria-label="Parcel actions"
                >
                  <EllipsisVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <ViewParcelDetailsMenuItem parcelId={row.original.id} />
                <DropdownMenuItem
                  disabled={isReturningToPickup}
                  onClick={() => onFinalize(row.original)}
                >
                  Finalize
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={isReturningToPickup}
                  onClick={() => onReturnToPickup(row.original)}
                >
                  Return to Pickup
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <DeliveryFeeEditButton
              parcelId={row.original.id}
              bookingCode={row.original.bookingCode}
            />
          </div>
        ),
      },
    ],
    [onFinalize, onReturnToPickup, isReturningToPickup],
  );
}
