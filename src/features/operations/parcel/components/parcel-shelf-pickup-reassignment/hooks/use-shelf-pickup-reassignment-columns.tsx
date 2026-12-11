import { useMemo } from 'react';
import { StackedCell, type VxColumnDef, RowActionsCell } from '@/shared/datatable';
import { Button } from '@/components/ui/button';
import { ParcelPickupOffice } from '@/features/operations/parcel-receiving-office';
import { ViewParcelDetailsMenuItem } from '@/features/operations/parcel-details';
import { ParcelContentCell, ParcelCustomerCell } from '../../parcel-party-route-cells';
import { ParcelStorageFeeBadge } from '../../parcel-storage-fee-badge';
import type { ShelfPickupParcel } from '../types';

/** Booking | Customer (receiver) | Parcel | Shelf picker | Action. */
export function useShelfPickupReassignmentColumns(
  loading: boolean,
  onSelect: (parcel: ShelfPickupParcel) => void,
) {
  return useMemo<VxColumnDef<ShelfPickupParcel>[]>(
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
            footer={
              <>
                <ParcelPickupOffice
                  parcel={row.original}
                  className="text-muted-foreground text-xs"
                />
                <ParcelStorageFeeBadge storageChargePsw={row.original.storageChargePsw} />
              </>
            }
          />
        ),
      },
      {
        id: 'customer',
        header: 'Customer',
        cell: ({ row }) => <ParcelCustomerCell parcel={row.original} showSender={false} />,
      },
      {
        id: 'parcel',
        header: 'Parcel',
        cell: ({ row }) => <ParcelContentCell parcel={row.original} />,
      },
      {
        id: 'picker',
        header: 'Picker',
        cell: ({ row }) => row.original.pickerStaffName ?? 'Assigned staff',
      },
      {
        id: 'actions',
        header: 'Action',
        cell: ({ row }) => (
          <RowActionsCell
            label="Parcel actions"
            primary={
              <Button size="sm" disabled={loading} onClick={() => onSelect(row.original)}>
                Reassign
              </Button>
            }
          >
            <ViewParcelDetailsMenuItem parcelId={row.original.id} />
          </RowActionsCell>
        ),
      },
    ],
    [loading, onSelect],
  );
}
