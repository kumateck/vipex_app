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
import type { ParcelSearchRow } from '../../api/parcel.api';
import { ParcelStorageFeeBadge } from '../parcel-storage-fee-badge';
import { ParcelInternalHolderBadge } from '../parcel-internal-holder-badge';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';

type UseParcelInternalTransfersSearchColumnsOptions = {
  selectedParcelIds: Set<string>;
  onAddParcel: (parcel: ParcelSearchRow) => void;
};

/** Columns: Booking, Customer, Parcel, Storage (age, fee), Holder, Action. */
export function useParcelInternalTransfersSearchColumns({
  selectedParcelIds,
  onAddParcel,
}: UseParcelInternalTransfersSearchColumnsOptions) {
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
        accessorKey: 'receiverName',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} />,
      },
      {
        accessorKey: 'parcelDetails',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'storage',
        header: 'Storage',
        enableSorting: false,
        cell: ({ row }) => (
          <StackedCell
            lines={[
              {
                label: 'Age',
                value: row.original.ageingDays != null ? `${row.original.ageingDays} days` : null,
                strong: true,
                adornment: row.original.isParcelAged ? (
                  <Badge variant="destructive" className="px-1 py-0 text-[10px]">
                    Aged
                  </Badge>
                ) : null,
              },
              {
                label: 'Fee',
                value: `GHS ${(((row.original.storageChargePsw ?? 0) as number) / 100).toFixed(2)}`,
              },
            ]}
          />
        ),
      },
      {
        id: 'holder',
        header: 'Holder',
        enableSorting: false,
        cell: ({ row }) => <ParcelInternalHolderBadge holder={row.original} />,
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
                disabled={selectedParcelIds.has(row.original.id)}
              >
                <EllipsisVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <ViewParcelDetailsMenuItem parcelId={row.original.id} />
              <DropdownMenuItem onClick={() => onAddParcel(row.original)}>
                {selectedParcelIds.has(row.original.id) ? 'Selected' : 'Add'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [onAddParcel, selectedParcelIds],
  );
}
