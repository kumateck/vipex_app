import { ParcelContentCell, ParcelCustomerCell } from '../parcel-party-route-cells';
import { pickupOfficeLabel } from '@/shared/shipments/receiving-office';
import { useMemo } from 'react';
import { StackedCell, type VxColumnDef } from '@/shared/datatable';
import { EllipsisVertical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ParcelStatus } from '@/db/schemas/enums';
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';

const money = (amountPsw: number | null | undefined) =>
  `GHS ${((amountPsw ?? 0) / 100).toFixed(2)}`;
const toBePaid = (row: ParcelSearchRow) =>
  money(row.outstandingPrincipalPsw ?? row.plannedToBePaidPsw);
const statusLabel = (row: ParcelSearchRow) =>
  row.status === ParcelStatus.ADDRESS_COLLECTED ? 'Address Collected' : 'Returned by Rider';

/**
 * Columns: Booking (code, pickup office, storage fee), Customer, Parcel, Delivery (status,
 * address), Amounts (to be paid, delivery fee), Action. Selection is the shared table's column.
 */
export function useHomeDeliveryDispatchColumns(input: {
  isReturningToPickup: boolean;
  isPrinting: boolean;
  onReturnToPickup: (parcel: ParcelSearchRow) => void;
  onPrint: (parcel: ParcelSearchRow) => void;
  /** Present only when the Digital Receipts module is enabled. */
  onSendReceipt?: (parcel: ParcelSearchRow) => void;
}) {
  const { isReturningToPickup, isPrinting, onReturnToPickup, onPrint, onSendReceipt } = input;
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
        id: 'statusLabel',
        // The parcel list endpoint does not sort on this field.
        enableSorting: false,
        header: 'Delivery',
        accessorFn: statusLabel,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'Status', value: statusLabel(row.original), strong: true },
              {
                label: 'Address',
                value: row.original.dropoffAddress ? (
                  <Badge variant="secondary">Collected</Badge>
                ) : (
                  <Badge variant="outline">Pending</Badge>
                ),
              },
              row.original.dropoffAddress
                ? { label: 'Drop-off', value: row.original.dropoffAddress }
                : null,
            ]}
          />
        ),
      },
      {
        id: 'toBePaid',
        // The parcel list endpoint does not sort on this field.
        enableSorting: false,
        header: 'Amounts',
        accessorFn: toBePaid,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              { label: 'To be paid', value: toBePaid(row.original), strong: true },
              { label: 'Delivery fee', value: money(row.original.deliveryFeePsw) },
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
            <Button
              size="sm"
              variant="outline"
              disabled={isPrinting}
              onClick={() => onPrint(row.original)}
            >
              Print
            </Button>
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
                  onClick={() => onReturnToPickup(row.original)}
                >
                  Return to Pickup
                </DropdownMenuItem>
                {onSendReceipt ? (
                  <DropdownMenuItem onClick={() => onSendReceipt(row.original)}>
                    Send receipt
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [isReturningToPickup, isPrinting, onReturnToPickup, onPrint, onSendReceipt],
  );
}
