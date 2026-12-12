import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { useMemo } from 'react';
import type { VxColumnDef } from '@/shared/datatable';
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
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';

const formatCurrency = (amountPsw: number) => `GHS ${(amountPsw / 100).toFixed(2)}`;

/** Columns: Booking (code, pickup office, storage fee), Customer, Parcel, To Be Paid, Action. */
export function useHomeDeliveryAddressColumns({
  isReturningToPickup,
  onReturnToPickup,
  onCollectAddress,
}: {
  isReturningToPickup: boolean;
  onReturnToPickup: (parcel: ParcelSearchRow) => unknown;
  onCollectAddress: (parcel: ParcelSearchRow) => void;
}) {
  return useMemo<VxColumnDef<ParcelSearchRow>[]>(
    () => [
      {
        id: 'booking',
        header: 'Booking',
        cell: ({ row }) => (
          <div className="flex flex-col items-start gap-1">
            <span className="font-medium">{row.original.bookingCode}</span>
            {row.original.receivingOfficeName ? (
              <span className="text-xs text-muted-foreground">
                {pickupOfficeLabel(
                  row.original.pickupLocationName,
                  row.original.receivingOfficeName,
                )}
              </span>
            ) : null}
            <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
          </div>
        ),
      },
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
        id: 'toBePaid',
        header: 'To Be Paid',
        accessorFn: (row) => formatCurrency(row.outstandingPrincipalPsw ?? row.plannedToBePaidPsw),
      },
      {
        id: 'action',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                variant="outline"
                className="h-8 w-8"
                aria-label="Parcel actions"
                disabled={isReturningToPickup}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              <DropdownMenuItem onClick={() => onCollectAddress(row.original)}>
                Collect Address
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => void onReturnToPickup(row.original)}>
                Return to Pickup
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [isReturningToPickup, onReturnToPickup, onCollectAddress],
  );
}
